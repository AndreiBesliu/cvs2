import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

/**
 * Decuparea 3D în aplicația construită (felia 20.2↑a, ADR 0352): un model pus pe planșă primește din Tăierea rolul „Relief 3D
 * decupat” (degroșarea, finisarea și decuparea); în fereastra exportului, rândul decupării are o singură tăietură, pe dinafară,
 * cu nota lui și fără degajări; G-code-ul exportat are decuparea după finisare, prin toată placa (18 mm, foaia implicită), pe
 * trecerile degroșării, cu urechile la 2 mm de fund, și nimic în silueta treptelor (40 × 40 mm, la colțul foii). Din felia
 * 20.2↑a-3, urechile decupării se pun singure unde țin (fără cartonașele locurilor), iar „Din frezele mele” nu oferă pe rândul
 * ei freza profilată. Din felia 20.2↑a-4, o decupare rămasă fără nicio ureche (foaia strânsă în jurul piesei: între tăietură
 * și marginea foii rămân 0,5 mm, deci niciun lemn gros cât freza) oprește exportul, iar „Exportă oricum” îl dă fără urechi.
 */

test.use({ locale: 'ro-RO' });

/** „Frezele mele”: o plată Ø6 și o rotunjire R3 (profilată, ADR 0304), scrise în IndexedDB; pagina, reîncărcată. */
const PLATA = { id: 'p6', rev: 1, schimbatLa: 1_000, nume: 'Plată Ø6', fel: 'plata', diametru: 6, numar: 2, turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40 };
const ROTUNJIRE = { id: 'r3', rev: 1, schimbatLa: 1_000, nume: 'Rotunjire R3', fel: 'rotunjire', diametru: 12, raza: 3, numar: 7, turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40 };
async function bibliotecaCuRotunjire(page: Page): Promise<void> {
  await page.evaluate((freze) => new Promise<void>((rezolva, respinge) => {
    const r = indexedDB.open('cncvs2-freze', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('biblioteci'); };
    r.onerror = () => { respinge(r.error ?? new Error('IndexedDB')); };
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction('biblioteci', 'readwrite');
      tx.objectStore('biblioteci').put({ v: 1, freze, standard: true }, 'local');
      tx.oncomplete = () => { db.close(); rezolva(); };
      tx.onerror = () => { respinge(tx.error ?? new Error('IndexedDB')); };
    };
  }), [PLATA, ROTUNJIRE]);
  await page.reload();
}

async function modelPus(page: Page): Promise<void> {
  await page.goto('/');
  await bibliotecaCuRotunjire(page);
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/trepte.stl');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  // Câmpul se socotește în workerul modelului: sub încărcare, mai mult decât așteptarea implicită de 5 s.
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 800 × 800 celule de 0,05 mm', { timeout: 30_000 });
  await page.locator('[data-camp="model-celula"]').fill('0,5');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 80 × 80 celule de 0,5 mm', { timeout: 30_000 });
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
}

test('„Relief 3D decupat” pe un model: rândul decupării în export și G-code-ul ei, după finisare, prin placă, cu urechi', async ({ page }) => {
  // Importul, rolul, fereastra exportului și calculul câmpului în workere: ~10 s singură, mai mult pe un runner încărcat.
  test.setTimeout(90_000);
  await modelPus(page);
  const lista = page.locator('select[data-camp="rol"]'), buton = page.locator('button[data-rol="relief3d-decupat"]');
  await expect(lista.locator('option[value="relief3d-decupat"]').or(buton)).toHaveText(/^Relief 3D decupat \(degroșare, finisare și decupare\)$/i);
  if (await buton.count() > 0) await buton.click();
  else await lista.selectOption('relief3d-decupat');
  await expect(page.locator('[data-nod="operatie"]')).toHaveCount(3);
  await page.locator('[data-actiune="export.gcode"]').click();
  const fisa = page.locator('[data-fisa="op"][data-operatie$="/decupare"]');
  await page.locator('[data-nav-op$="/decupare"] [data-nav]').click();
  await expect(fisa.locator('[data-nota="decupare3d"]')).toContainText('siluetei');
  // O singură tăietură, pe dinafară; fără degajări.
  await expect(fisa.locator('[data-alegere="latura"] [data-camp="latura"]')).toHaveCount(1);
  await expect(fisa.locator('[data-grup="colturi"]')).toHaveCount(0);
  await expect(fisa.locator('[data-grup="urechi"]')).toHaveCount(1);
  // Pe decupare, urechile se pun singure unde țin (felia 20.2↑a-3): fără cartonașele locurilor, cu nota care o spune.
  await expect(fisa.locator('[data-locuri-urechi]')).toHaveCount(0);
  await expect(fisa.locator('[data-nota="urechi-decupare3d"]')).toContainText('unde țin');
  // „Din frezele mele” pe rândul decupării: plata, nu rotunjirea (partea ei de sus ar intra în piesă). Pe un profil 2D pe
  // dinafară, rotunjirea s-ar oferi (marginea profilată).
  await expect(fisa.locator('[data-camp="freza-biblioteca"] option:not([value=""])')).toHaveText(['Plată Ø6']);
  // Modelul stă în colțul foii, deci freza (cu raza ei) iese din foaie: confirmarea, apoi Exportă.
  await page.locator('[data-buton="exporta"]').click();
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toBeVisible({ timeout: 30_000 });
  await iesire.getByRole('checkbox').check();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  const fin = text.indexOf('finisarea reliefului'), dec = text.indexOf('decupare 3D');
  expect(fin).toBeGreaterThan(0);
  expect(dec).toBeGreaterThan(fin);
  // Pozițiile de tăiere ale decupării (G1 / G2 / G3, modale): adâncimile și cât stau de silueta treptelor.
  let x = Number.NaN, y = Number.NaN, z = Number.NaN, aici = false;
  const adancimi = new Set<number>();
  let inPiesa = 0;
  for (const l of text.split('\n')) {
    if (/^\(/.test(l)) { aici = /decupare 3D/.test(l); continue; }
    const v = (c: string): number | undefined => ((m) => (m ? Number(m[1]) : undefined))(new RegExp(`${c}(-?\\d+(?:\\.\\d+)?)`).exec(l));
    x = v('X') ?? x; y = v('Y') ?? y; z = v('Z') ?? z;
    if (!aici || !/^G[123]\b/.test(l) || !(z < 0)) continue;
    adancimi.add(z);
    // Treptele (40 × 40 mm) stau în colțul foii, de la (0, 0); axa frezei Ø6 trebuie să stea la cel puțin 3 mm de ele.
    const dx = Math.max(0 - x, 0, x - 40), dy = Math.max(0 - y, 0, y - 40);
    if (Math.hypot(dx, dy) < 3 - 0.002) inPiesa++;
  }
  expect(inPiesa).toBe(0);
  expect(Math.min(...adancimi)).toBeCloseTo(-18, 3);
  // Urechile: o parte a ultimei treceri se ridică la 2 mm de fund (−16).
  expect([...adancimi].some((a) => Math.abs(a + 16) < 1e-3)).toBe(true);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('decuparea fără nicio ureche (foaia strânsă în jurul piesei): exportul cere confirmarea, apoi iese fără urechi', async ({ page }) => {
  // Importul, rolul, fereastra exportului, calculul câmpului și două confirmări: ~15 s singură, mai mult sub încărcare.
  test.setTimeout(120_000);
  await modelPus(page);
  const rol = page.locator('select[data-camp="rol"]'), buton = page.locator('button[data-rol="relief3d-decupat"]');
  if (await buton.count() > 0) await buton.click();
  else await rol.selectOption('relief3d-decupat');
  await expect(page.locator('[data-nod="operatie"]')).toHaveCount(3);
  // Foaia de 46,5 × 46,5: treptele (40 × 40, în colț) au, la dreapta și sus, 6,5 mm până la margine, deci tăietura (lată cât
  // freza Ø6) lasă 0,5 mm de lemn: nicio ureche n-are lemn gros de care să țină.
  const lista = page.getByTestId('lista-vectori');
  await lista.locator('[data-foaie-meniu="f1"]').click();
  await lista.locator('[data-meniu-foaie="f1"] [data-meniu-foaie-articol="proprietati"]').click();
  for (const c of ['foaie-latime', 'foaie-inaltime']) {
    const l = page.locator(`[data-camp="${c}"]`);
    await l.fill('46,5');
    await l.press('Enter');
    await expect(l).toHaveValue('46,5');
  }
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-buton="exporta"]').click();
  // Întâi confirmarea decupării fără urechi (exportul o cere înaintea ieșirii din foaie), apoi ieșirea din foaie (piesa stă
  // în colț, deci freza iese pe stânga și jos).
  const fara = page.getByTestId('fara-urechi'), iesire = page.getByTestId('iesire-foaie');
  await expect(fara).toBeVisible({ timeout: 30_000 });
  await expect(fara).toContainText('O decupare 3D a rămas fără nicio ureche');
  await expect(fara.locator('[data-fara-urechi]')).toHaveCount(1);
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await fara.locator('[data-camp="confirma-fara-urechi"]').check();
  await page.locator('[data-buton="exporta"]').click();
  await expect(iesire).toBeVisible({ timeout: 30_000 });
  await iesire.getByRole('checkbox').check();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  expect(text.indexOf('decupare 3D')).toBeGreaterThan(0);
  // Fără urechi: nicio poziție a decupării la 2 mm de fund (−16); trecerea de jos, la −18.
  let z = Number.NaN, aici = false;
  const adancimi = new Set<number>();
  for (const l of text.split('\n')) {
    if (/^\(/.test(l)) { aici = /decupare 3D/.test(l); continue; }
    const m = /Z(-?\d+(?:\.\d+)?)/.exec(l);
    if (m) z = Number(m[1]);
    if (aici && /^G[123]\b/.test(l) && z < 0) adancimi.add(z);
  }
  expect(Math.min(...adancimi)).toBeCloseTo(-18, 3);
  expect([...adancimi].some((a) => Math.abs(a + 16) < 1e-3)).toBe(false);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
