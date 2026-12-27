import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

/**
 * Decuparea 3D în aplicația construită (felia 20.2↑a, ADR 0352): un model pus pe planșă primește din Tăierea rolul „Relief 3D
 * decupat” (degroșarea, finisarea și decuparea); în fereastra exportului, rândul decupării are o singură tăietură, pe dinafară,
 * cu nota lui și fără degajări; G-code-ul exportat are decuparea după finisare, prin toată placa (18 mm, foaia implicită), pe
 * trecerile degroșării, cu urechile la 2 mm de fund, și nimic în silueta treptelor (40 × 40 mm, la colțul foii).
 */

test.use({ locale: 'ro-RO' });

async function modelPus(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/trepte.stl');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 800 × 800 celule de 0,05 mm');
  await page.locator('[data-camp="model-celula"]').fill('0,5');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 80 × 80 celule de 0,5 mm');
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
  // Urechile nu se aleg pe desen pe o decupare (silueta nu e un contur desenat): cartonașul „alese” lipsește, celelalte rămân.
  await expect(fisa.locator('[data-camp="urechi-egale"]')).toHaveCount(1);
  await expect(fisa.locator('[data-camp="urechi-alese"]')).toHaveCount(0);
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
