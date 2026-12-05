import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { adauga } from './ajutor-panza.ts';
import { alege, aleasa } from './ajutor-export.ts';

test.use({ locale: 'ro-RO' });

/**
 * Textura în fereastra exportului (ADR 0307, felia 17.A↑d), în Edge: pe dreptunghiul 100 × 60 (colțul în (20, 20)), cu freza plată
 * Ø6 a operației implicite (pasul 3). În fișa operației, cartonașul „textură”: valorile rolului din Tăierea (rândurile la 0°, la
 * 4 mm; scobiturile între 12 și 24, suprapunerea 3, adâncimea cea mai mică 0,5; în arc; toată tăietura înăuntru; adâncimea 1),
 * grupurile „Rândurile”, „Scobiturile”, „Marginea”, fără grupurile profilului. O lungime de 0 oprește Exportă, cu motivul în grupul
 * scobiturilor. „Altă variantă” schimbă programul. Apoi textura regulată (scobiturile de 10, fără suprapunere, toate adânci de 1),
 * judecată de oracolul simulării: nimic sub −1, nimic tăiat în afara dreptunghiului. Redeschisă, fereastra arată textura scrisă.
 */
const fisa = (page: Page): Locator => page.locator('[data-fisa="op"]').first();
/** Mișcările programului, fără comentarii (antetul poate purta numele sau data). */
const miscari = (text: string): string => text.split('\n').filter((l) => !l.startsWith('(') && !l.startsWith(';')).join('\n');

async function exporta(page: Page): Promise<string> {
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  return text;
}

async function scrie(rand: Locator, camp: string, valoare: string): Promise<void> {
  await rand.locator(`[data-camp="${camp}"]`).fill(valoare);
  await expect(rand.locator(`[data-camp="${camp}"]`)).toHaveValue(valoare);
  await expect(rand.locator(`[data-camp="${camp}"]`)).not.toHaveAttribute('aria-invalid', 'true');
}

test('textura în fereastra exportului: valorile rolului, grupurile, refuzul lungimii 0, „Altă variantă”, textura regulată pe oracol', async ({ page }) => {
  // Trei exporturi și oracolul simulării pe toată piesa (în CI, ~20 s sub încărcare).
  test.setTimeout(90_000);
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = fisa(page);
  const buton = page.locator('[data-buton="exporta"]');
  await alege(rand, 'latura', 'textura');
  await expect(aleasa(rand, 'latura')).toHaveValue('textura');
  // Valorile rolului din Tăierea, din freza Ø6: adâncimea 1 (cel mult pasul), rândurile la 4, scobiturile între 12 și 24.
  await expect(rand.locator('[data-camp="adancime"]')).toHaveValue('1');
  await expect(rand.locator('[data-camp="unghi-textura"]')).toHaveValue('0');
  await expect(rand.locator('[data-camp="pas-lateral-textura"]')).toHaveValue('4');
  await expect(rand.locator('[data-camp="lungime-min-textura"]')).toHaveValue('12');
  await expect(rand.locator('[data-camp="lungime-max-textura"]')).toHaveValue('24');
  await expect(rand.locator('[data-camp="suprapunere-textura"]')).toHaveValue('3');
  await expect(rand.locator('[data-camp="adancime-min-textura"]')).toHaveValue('0,5');
  await expect(aleasa(rand, 'forma-textura')).toHaveValue('arc');
  await expect(aleasa(rand, 'margine-textura')).toHaveValue('inauntru');
  for (const g of ['randuri', 'scobituri', 'margine-textura']) await expect(rand.locator(`[data-grup="${g}"]`)).toBeVisible();
  for (const g of ['sens', 'urechi', 'rampa', 'intrari']) await expect(rand.locator(`[data-grup="${g}"]`)).toHaveCount(0);
  await expect(rand.locator('svg[data-scobituri="arc"]').first()).toBeVisible();
  await expect(rand.locator('svg[data-randuri="5"]').first()).toBeVisible();
  await expect(page.locator('[data-nav-op]').first()).toContainText('textură');

  // O lungime de 0: câmpul greșit, motivul în grupul scobiturilor, Exportă oprit.
  await rand.locator('[data-camp="lungime-min-textura"]').fill('0');
  await expect(rand.locator('[data-camp="lungime-min-textura"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(rand.locator('[data-grup="scobituri"]')).toContainText('Lungimea cea mai mică: scrie un număr mai mare ca 0');
  await expect(buton).toBeDisabled();
  await scrie(rand, 'lungime-min-textura', '12');
  await expect(buton).toBeEnabled();
  // Distanța dintre rânduri peste marginea ușii (50, raza plafonului de freză): greșită aici, nu refuzată după Exportă.
  await rand.locator('[data-camp="pas-lateral-textura"]').fill('60');
  await expect(rand.locator('[data-camp="pas-lateral-textura"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(rand).toContainText('Distanța dintre rânduri: scrie un număr mai mare ca 0, cel mult 50 mm.');
  await expect(buton).toBeDisabled();
  await scrie(rand, 'pas-lateral-textura', '50');
  await expect(buton).toBeEnabled();
  await scrie(rand, 'pas-lateral-textura', '4');

  // „Altă variantă”: alt program.
  const a = miscari(await exporta(page));
  await rand.locator('[data-camp="varianta-textura"]').click();
  const b = miscari(await exporta(page));
  expect(b, 'altă variantă, alt program').not.toBe(a);

  // Textura regulată: scobiturile de 10, fără suprapunere, toate adânci de 1; în V și înapoi în arc.
  await scrie(rand, 'lungime-min-textura', '10');
  await scrie(rand, 'lungime-max-textura', '10');
  await scrie(rand, 'suprapunere-textura', '0');
  await scrie(rand, 'adancime-min-textura', '1');
  await alege(rand, 'forma-textura', 'v');
  await expect(rand.locator('svg[data-scobituri="v"]').first()).toBeVisible();
  await alege(rand, 'forma-textura', 'arc');
  await alege(rand, 'margine-textura', 'centru');
  await expect(aleasa(rand, 'margine-textura')).toHaveValue('centru');
  await alege(rand, 'margine-textura', 'inauntru');
  const text = await exporta(page);
  const n = Number(/textura, (\d+) scobituri, pana la 1 mm/.exec(text)?.[1] ?? 0);
  expect(n, 'scobiturile din etichetă').toBeGreaterThan(50);
  // Toate adânci de 1: mijlocul scobiturii în arc e chiar −1, deci afară de capetele scurtate ale intervalelor, fiecare scobitură
  // are un vârf la Z-1.000.
  const laFund = text.split('\n').filter((l) => /Z-1\.000(?!\d)/.test(l)).length;
  expect(laFund, `${laFund} vârfuri la −1 din ${n} scobituri`).toBeGreaterThanOrEqual(Math.floor(0.8 * n));
  const g = { x0: 16, y0: 16, latime: 108, inaltime: 68, celula: 0.2 };
  const o = judeca(text, g, { tip: 'plata', diametru: 6 });
  expect(o.varf, 'nimic sub −1').toBeGreaterThanOrEqual(-1 - o.marja - 1e-3);
  let taiate = 0, afara = 0;
  for (let k = 0; k < o.z.length; k++) {
    const x = g.x0 + ((k % o.nx) + 0.5) * g.celula, y = g.y0 + (Math.floor(k / o.nx) + 0.5) * g.celula;
    const z = o.z[k]!;
    if (z < -1e-3) taiate++;
    if ((x < 19.9 || x > 120.1 || y < 19.9 || y > 80.1) && z < -o.marja - 1e-3) afara++;
  }
  expect(afara, 'tăiat în afara dreptunghiului').toBe(0);
  expect(taiate, 'textura taie').toBeGreaterThan(50_000);

  // Redeschisă, fereastra arată textura scrisă în document.
  await page.keyboard.press('Escape');
  await expect(buton).toHaveCount(0);
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(aleasa(fisa(page), 'latura')).toHaveValue('textura');
  await expect(fisa(page).locator('[data-camp="lungime-max-textura"]')).toHaveValue('10');
  await expect(fisa(page).locator('[data-camp="adancime-min-textura"]')).toHaveValue('1');
  await expect(fisa(page).locator('[data-camp="pas-lateral-textura"]')).toHaveValue('4');
});

test('trecută pe textură în fereastră, piesa dă programul rolului „textură” din Tăierea (aceleași valori, aceeași sămânță)', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  const rol = page.getByTestId('prop-taierea').locator('[data-camp="rol"]');
  await rol.selectOption('textura');
  await expect(rol).toHaveValue('textura');
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(aleasa(fisa(page), 'latura')).toHaveValue('textura');
  const dinRol = miscari(await exporta(page));
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-buton="exporta"]')).toHaveCount(0);
  // Rolul de dinainte (exteriorul), apoi textura aleasă în fereastră.
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(rol).toHaveValue('exterior');
  await page.locator('[data-actiune="export.gcode"]').click();
  await alege(fisa(page), 'latura', 'textura');
  expect(miscari(await exporta(page)), 'același program').toBe(dinRol);
});
