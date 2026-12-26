import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { amprentaRetea } from '../../src/model3d/retea.ts';
import { citesteStl } from '../../src/model3d/stl.ts';
import { documentSalvat } from './ajutor-document.ts';
import { rolRelief3d } from './ajutor-relief.ts';

/**
 * Fereastra „Model 3D” în aplicația construită (ADR 0350 §8, felia 20.1↑c): un `.stl` ales în „Importă…” se citește în
 * workerul modelului; fereastra spune triunghiurile, mărimea așezată și câmpul, cu modelul văzut de sus, umbrit; unitatea,
 * fața de sus, „Rotește 90°”, oglindirea, mărimea și precizia schimbă ce se arată; refuzurile au motivul lor; Escape și
 * Renunță nu lasă nimic. Valorile, din corpusul modelelor (`test/fixtures/model3d/asteptat.json`), pe hârtie.
 */

test.use({ locale: 'ro-RO' });

async function deschide(page: Page, fisier: string): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(`test/fixtures/model3d/${fisier}`);
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
}

test('treptele: 48 de triunghiuri, 40 × 40 × 12 mm, câmpul la precizia aleasă singură, modelul umbrit', async ({ page }) => {
  await deschide(page, 'trepte.stl');
  await expect(page.getByTestId('model-triunghiuri')).toHaveText('48 de triunghiuri (STL binar)');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 40 × 40 × 12 mm');
  // 40 / 4000 = 0,01 → cel puțin 0,05 mm: 800 × 800 de celule.
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 800 × 800 celule de 0,05 mm');
  await expect(page.locator('[data-camp="model-celula"]')).toHaveValue('0,05');
  await expect(page.getByTestId('model-previz')).toBeVisible();
  // „Importă” merge din felia 20.1↑c-7, cu documentul v38 (forma `model`).
  await expect(page.locator('[data-buton="importa"]')).toBeEnabled();
  await expect(page.getByTestId('model-scoase')).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('unitatea, fața de sus, rotirea, mărimea și precizia schimbă mărimea și câmpul', async ({ page }) => {
  await deschide(page, 'tetraedru-solid-binar.stl');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 4 × 3 × 2 mm');
  // Față (−Y) sus: Y devine Z.
  await page.locator('[data-camp="model-fata-fata"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 4 × 2 × 3 mm');
  // Un sfert de tură în jurul lui Z: X și Y se schimbă.
  await page.locator('[data-buton="model-roteste"]').click();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 2 × 4 × 3 mm');
  // Inch: de 25,4 ori; precizia se alege din nou: 101,6 / 4000 → 0,05.
  await page.locator('[data-camp="model-unitate-inch"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 50,8 × 101,6 × 76,2 mm');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 1016 × 2032 celule de 0,05 mm');
  // Mărimea 200 %: celula 203,2 / 4000 = 0,0508 → 0,1.
  await page.locator('[data-camp="model-scara"]').fill('200');
  await page.locator('[data-camp="model-scara"]').press('Enter');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 101,6 × 203,2 × 152,4 mm');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 1016 × 2032 celule de 0,1 mm');
  // Precizia scrisă de mână rămâne.
  await page.locator('[data-camp="model-celula"]').fill('1');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 102 × 204 celule de 1 mm');
  // Oglindirea nu schimbă mărimea.
  await page.locator('[data-camp="model-oglX"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 101,6 × 203,2 × 152,4 mm');
  await expect(page.getByTestId('model-surplus')).toContainText('cam 1 mm');
  // O altă unitate alege din nou precizia (cea scrisă era pentru inch): 8 / 4000 → 0,05 mm.
  await page.locator('[data-camp="model-unitate-mm"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 4 × 8 × 6 mm');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 80 × 160 celule de 0,05 mm');
});

test('triunghiurile stricate se numără; refuzurile au motivul lor; Escape și Renunță nu lasă nimic în document', async ({ page }) => {
  await deschide(page, 'stricate.stl');
  await expect(page.getByTestId('model-triunghiuri')).toHaveText('12 triunghiuri (STL text)');
  await expect(page.getByTestId('model-scoase')).toHaveText('3 triunghiuri fără arie sau cu numere stricate au fost scoase.');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  for (const [f, text] of [
    ['refuzat-text.stl', 'nu e un STL'],
    ['refuzat-degenerat.stl', 'niciun triunghi cu arie'],
  ] as const) {
    await page.locator('[data-camp="fisier-svg"]').setInputFiles(`test/fixtures/model3d/${f}`);
    await expect(page.getByTestId('model-refuz')).toContainText(text);
    await page.locator('[data-buton="renunta"]').click();
    await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  }
  await expect(page.getByTestId('lista-vectori').locator('li')).toHaveCount(0);
});

/** Octeții rețelei păstrate în baza modelelor, după amprentă, ori null. */
function inBaza(page: Page, amprenta: string): Promise<number[] | null> {
  return page.evaluate(async (a) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-modele', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const v = await new Promise<{ octeti?: Uint8Array } | undefined>((ok, eroare) => {
      const r = db.transaction('retele').objectStore('retele').get(a);
      r.onsuccess = () => { ok(r.result as { octeti?: Uint8Array } | undefined); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return v?.octeti ? Array.from(v.octeti) : null;
  }, amprenta);
}

/** Culoarea medie a pânzei într-un pătrat de 5 × 5 pixeli fizici în jurul punctului (x, y) al foii (mm). */
function culoareLa(page: Page, x: number, y: number): Promise<number[]> {
  return page.evaluate(([x, y]) => {
    const p = document.querySelector<HTMLCanvasElement>('[data-testid="panza"]');
    if (!p) throw new Error('fără pânză');
    const scara = Number(p.dataset.scara), tx = Number(p.dataset.tx), ty = Number(p.dataset.ty), dpr = Number(p.dataset.dpr);
    const c = document.createElement('canvas');
    c.width = p.width;
    c.height = p.height;
    const g = c.getContext('2d');
    if (!g) throw new Error('fără context 2d');
    g.drawImage(p, 0, 0);
    const d = g.getImageData(Math.floor((x * scara + tx) * dpr) - 2, Math.floor((ty - y * scara) * dpr) - 2, 5, 5).data;
    const s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] = (s[k] ?? 0) + (d[i + k] ?? 0);
    return s.map((v) => Math.round(v / (d.length / 4)));
  }, [x, y] as const);
}

test('„Importă” pune piesa: forma `model` în document, rețeaua în baza modelelor (amprenta ca în Node), desenul umbrit pe planșă, secțiunea Modelul', async ({ page }) => {
  const stl = citesteStl(readFileSync('test/fixtures/model3d/trepte.stl'));
  if (!stl.ok) throw new Error('trepte.stl');
  const amprenta = await amprentaRetea(stl.T);
  await deschide(page, 'trepte.stl');
  await expect(page.getByTestId('model-previz')).toBeVisible();
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  const doc = JSON.parse(await documentSalvat(page, 1)) as {
    schema: number; piese: Array<{ operatii: unknown[]; radacina: { copii: Array<{ forma: Record<string, unknown> }> } }>;
  };
  expect(doc.schema).toBe(VERSIUNE_SCHEMA);
  expect(doc.piese[0]?.operatii).toEqual([]);
  expect(doc.piese[0]?.radacina.copii[0]?.forma).toEqual({
    tip: 'model', retea: amprenta, fisier: 'trepte.stl', triunghiuri: 48, cutie: { min: [0, 0, 0], max: [40, 40, 12] },
    asezare: {}, celula: 0.05, marime: [40, 40, 12],
  });
  // Rețeaua din bază: octeții canonici, cu amprenta din document (aceeași cu cea făcută în Node din același fișier).
  const octeti = await inBaza(page, amprenta);
  expect(octeti).not.toBeNull();
  expect(createHash('sha256').update(Uint8Array.from(octeti ?? [])).digest('hex')).toBe(amprenta);
  // Pe planșă: vârful treptelor e un plan, umbrit gri (0,25 + 0,75 · √2/2 din alb = 199); foaia din afară rămâne deschisă.
  await expect.poll(async () => culoareLa(page, 20, 20)).toEqual([199, 199, 199]);
  expect(Math.min(...await culoareLa(page, 150, 150))).toBeGreaterThan(230);
  // În listă și în panou: piesa aleasă, cu secțiunea Modelul.
  await expect(page.getByTestId('lista-vectori').locator('li')).toContainText('trepte');
  const m = page.getByTestId('prop-model');
  await expect(m).toBeVisible();
  await expect(m).toContainText('trepte.stl');
  await expect(m).toContainText('48');
  await expect(m).toContainText('40,00 × 40,00 × 12,00 mm');
  await expect(m).toContainText('0,05 mm');
  await expect(m).toContainText('rolul „Relief 3D” din Tăierea');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
  // Un pas de anulare: piesa pleacă.
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('lista-vectori').locator('li')).toHaveCount(0);
});

test('desenul de pe planșă e cel al așezării din document: semisfera văzută de sus are panta umbrită (lumina din stânga-sus), nu discul plat de dedesubt', async ({ page }) => {
  await deschide(page, 'semisfera.stl');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 30 × 30 × 15 mm');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  // Piesa de 30 × 30 mm din colțul foii: domul. Spre stânga, panta privește spre lumină (mai deschisă decât un plan, 199);
  // spre dreapta, în umbră. Privit de jos (altă așezare), ar fi un disc plat, 199 peste tot.
  // Întâi umbra din dreapta (foaia goală, deschisă, n-ar trece), apoi lumina din stânga, mai deschisă decât un plan.
  await expect.poll(async () => (await culoareLa(page, 24, 15))[0] ?? 255, { timeout: 15_000 }).toBeLessThan(160);
  expect((await culoareLa(page, 9, 15))[0] ?? 0).toBeGreaterThan(210);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

const hex = (c: string): string => c.repeat(64);

test('curățarea de la pornire: rețelele vechi pe care nu le folosește niciun proiect pleacă; cele folosite și cele noi rămân', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  const M1 = hex('a'), M2 = hex('b'), M3 = hex('c');
  await page.evaluate(async ({ M1, M2, M3 }) => {
    const deschide = (nume: string, creeaza: (db: IDBDatabase) => void): Promise<IDBDatabase> => new Promise((ok, eroare) => {
      const r = indexedDB.open(nume, 1);
      r.onupgradeneeded = () => { creeaza(r.result); };
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const scris = (tx: IDBTransaction): Promise<void> => new Promise((ok, eroare) => {
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    const demult = Date.now() - 2 * 24 * 60 * 60 * 1000;
    // Baza modelelor, cum o face aplicația (`modelStocare.ts`).
    const modele = await deschide('cncvs2-modele', (db) => { db.createObjectStore('retele', { keyPath: 'amprenta' }).createIndex('la', 'la'); });
    let tx = modele.transaction('retele', 'readwrite');
    tx.objectStore('retele').put({ amprenta: M1, octeti: new Uint8Array([1]), la: demult });
    tx.objectStore('retele').put({ amprenta: M2, octeti: new Uint8Array([2]), la: demult });
    tx.objectStore('retele').put({ amprenta: M3, octeti: new Uint8Array([3]), la: Date.now() });
    await scris(tx);
    modele.close();
    // O versiune a altui proiect folosește M1 (curățarea o citește din text, fără ușă).
    const proiecte = await deschide('cncvs2-proiecte', () => undefined);
    tx = proiecte.transaction('versiuni', 'readwrite');
    tx.objectStore('versiuni').put(JSON.stringify({
      schema: 99, rev: 1, foi: [],
      piese: [{ radacina: { tip: 'element', forma: { tip: 'model', retea: M1, nume: 'piesa.stl' } } }],
    }), ['p00000000model', 1]);
    await scris(tx);
    proiecte.close();
  }, { M1, M2, M3 });

  // Fila pornește din nou și scrie: curățarea ei vine la zece secunde după pornire.
  await page.reload();
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  const ramase = (): Promise<string[]> => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-modele', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const k = await new Promise<IDBValidKey[]>((ok, eroare) => {
      const r = db.transaction('retele').objectStore('retele').getAllKeys();
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return (k as string[]).sort();
  });
  // M2: veche și nefolosită, pleacă (dovada că a rulat curățarea). M1: a altui proiect. M3: pusă acum (plasa de o zi).
  await expect.poll(ramase, { timeout: 40_000 }).toEqual([M1, M3]);
});

test('un model pus pe planșă se taie (felia 20.1↑d-2): rolul „Relief 3D” din Tăierea, rândurile exportului, G-code-ul din câmpul rețelei', async ({ page }) => {
  // Importul, rolul, fereastra exportului și calculul câmpului în două workere: ~10 s singură, mai mult pe un runner încărcat.
  test.setTimeout(90_000);
  await deschide(page, 'trepte.stl');
  // O precizie mai grosieră (0,5 mm: 80 × 80 de celule), ca proba să fie scurtă; câmpul e tot cel conservativ.
  // Întâi precizia aleasă singură la citire (altfel ar scrie peste cea de mai jos, dacă citirea vine după).
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 800 × 800 celule de 0,05 mm');
  await page.locator('[data-camp="model-celula"]').fill('0,5');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 80 × 80 celule de 0,5 mm');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  // Pe un model, rolul se numește „Relief 3D”, ca pe un relief (ADR 0350 §4, decizia owner-ului din 12.12).
  const lista = page.locator('select[data-camp="rol"]'), buton = page.locator('button[data-rol="relief3d"]');
  await expect(lista.locator('option[value="relief3d"]').or(buton)).toHaveText(/^Relief 3D \(degroșare și finisare\)$/i);
  await rolRelief3d(page);
  await expect(page.locator('[data-nod="operatie"]')).toHaveCount(2);
  await page.locator('[data-actiune="export.gcode"]').click();
  const deg = page.locator('[data-nav-op][data-fel="degrosare"]'), fin = page.locator('[data-nav-op][data-fel="finisare"]');
  await expect(deg.locator('[data-loc]')).toHaveText('1');
  await expect(fin.locator('[data-loc]')).toHaveText('2');
  await fin.locator('[data-nav]').click();
  // Celula rândului e a modelului: pe 0,5 mm, pasul lateral se rotunjește în jos la celule întregi (ADR 0314).
  await expect(page.locator('[data-fisa="op"][data-fel="finisare"] [data-nota="relief-pas-folosit"]')).toContainText('o celulă de 0,5 mm');
  // Modelul stă în colțul foii, deci freza (cu raza ei) iese din foaie: confirmarea, apoi Exportă.
  await page.locator('[data-buton="exporta"]').click();
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toBeVisible({ timeout: 30_000 });
  await iesire.getByRole('checkbox').check();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  const z = { d: [] as number[], f: [] as number[] };
  let bloc: 'd' | 'f' | null = null;
  for (const l of text.split('\n')) {
    if (/^\(.*degrosarea reliefului/.test(l)) bloc = 'd';
    else if (/^\(.*finisarea reliefului/.test(l)) bloc = 'f';
    const m = /^G1\b.*Z(-?\d+(?:\.\d+)?)/.exec(l);
    if (m && bloc) z[bloc].push(Number(m[1]));
  }
  // Vârful treptelor (12 mm) la fața plăcii: nimic sub baza modelului (−12), degroșarea cu adaosul de 0,5 deasupra ei.
  expect(z.d.length).toBeGreaterThan(20);
  expect(z.f.length).toBeGreaterThan(20);
  expect(Math.min(...z.f)).toBeGreaterThanOrEqual(-12.0001);
  expect(Math.min(...z.d)).toBeGreaterThanOrEqual(-11.5001);
  expect(Math.max(...z.f)).toBeLessThanOrEqual(0.0001);
  expect(text.indexOf('degrosarea reliefului')).toBeLessThan(text.indexOf('finisarea reliefului'));
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
