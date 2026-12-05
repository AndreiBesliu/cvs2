import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * Rolul „textură” (ADR 0307, felia 17.A↑c), în Edge: pe dreptunghiul 100 × 60 (colțul în (20, 20)), cu freza plată Ø6 a
 * operației implicite (pasul 3). În Tăierea, rolul „textură”: valorile implicite (rândurile la 0°, la 4 mm; scobiturile între 12 și
 * 24, suprapunerea 3, adâncimea cea mai mică 0,5; în arc; toată tăietura înăuntru; adâncimea 1). „Altă variantă” schimbă
 * programul, iar anularea îl pune exact înapoi. Apoi textura regulată (scobiturile de 10, fără suprapunere, toate adânci de 1),
 * judecată de oracolul simulării pe toată piesa: nimic sub −1, nimic tăiat în afara dreptunghiului.
 */
const taierea = (page: Page): Locator => page.getByTestId('prop-taierea');
const camp = (page: Page, nume: string): Locator => taierea(page).locator(`[data-camp="${nume}"]`);

/** Programul exportat, cu fereastra exportului închisă la loc. */
async function exporta(page: Page): Promise<string> {
  await page.locator('[data-actiune="export.gcode"]').click();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-buton="exporta"]')).toHaveCount(0);
  return text;
}
/** Mișcările programului, fără comentarii (antetul poate purta numele sau data). */
const miscari = (text: string): string => text.split('\n').filter((l) => !l.startsWith('(') && !l.startsWith(';')).join('\n');

async function scrie(page: Page, nume: string, valoare: string): Promise<void> {
  await camp(page, nume).fill(valoare);
  await camp(page, nume).press('Enter');
  await expect(camp(page, nume)).toHaveValue(valoare);
  // Scrisă în document: fără motiv lângă câmp.
  await expect(camp(page, nume)).not.toHaveAttribute('aria-invalid', 'true');
  await expect(taierea(page).locator(`[data-motiv="${nume}"]`)).toHaveCount(0);
}

test('rolul „textură”: valorile implicite, „Altă variantă” și anularea, textura regulată pe oracol', async ({ page }) => {
  // Trei exporturi și oracolul simulării pe toată piesa (în CI, ~20 s sub încărcare).
  test.setTimeout(90_000);
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(camp(page, 'rol')).toHaveValue('exterior');
  await expect(camp(page, 'rol').locator('option[value="textura"]')).toHaveText('textură');
  await camp(page, 'rol').selectOption('textura');
  await expect(camp(page, 'rol')).toHaveValue('textura');
  await expect(camp(page, 'tx-unghi')).toHaveValue('0');
  await expect(camp(page, 'tx-pas-lateral')).toHaveValue('4');
  await expect(camp(page, 'tx-lungime-min')).toHaveValue('12');
  await expect(camp(page, 'tx-lungime-max')).toHaveValue('24');
  await expect(camp(page, 'tx-suprapunere')).toHaveValue('3');
  await expect(camp(page, 'tx-adancime-min')).toHaveValue('0,5');
  await expect(camp(page, 'tx-forma')).toHaveValue('arc');
  await expect(camp(page, 'tx-margine')).toHaveValue('inauntru');
  await expect(page.locator('[data-nod="operatie"]')).toContainText('Textură pe 1 contur: scobituri adânci de cel mult 1 mm, T1 Ø6');

  // O lungime de 0 nu se scrie: rămâne în câmp, cu motivul; Escape pune la loc valoarea din document.
  await camp(page, 'tx-lungime-min').fill('0');
  await camp(page, 'tx-lungime-min').press('Enter');
  await expect(camp(page, 'tx-lungime-min')).toHaveAttribute('aria-invalid', 'true');
  await expect(taierea(page).locator('[data-motiv="tx-lungime-min"]')).toBeVisible();
  await camp(page, 'tx-lungime-min').press('Escape');
  await expect(camp(page, 'tx-lungime-min')).toHaveValue('12');
  // Distanța dintre rânduri peste marginea ușii (50): greșită în câmp, nescrisă (recenzia 47550282349).
  await camp(page, 'tx-pas-lateral').fill('60');
  await camp(page, 'tx-pas-lateral').press('Enter');
  await expect(camp(page, 'tx-pas-lateral')).toHaveAttribute('aria-invalid', 'true');
  await camp(page, 'tx-pas-lateral').press('Escape');
  await expect(camp(page, 'tx-pas-lateral')).toHaveValue('4');

  // „Altă variantă”: alt program; anularea îl pune exact înapoi.
  const a = miscari(await exporta(page));
  await camp(page, 'tx-varianta').click();
  const b = miscari(await exporta(page));
  expect(b, 'altă variantă, alt program').not.toBe(a);
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  expect(miscari(await exporta(page)), 'anulată, același program').toBe(a);

  // Textura regulată: scobiturile de 10, fără suprapunere, toate adânci de 1; în V și înapoi în arc, lista ține alegerea.
  await scrie(page, 'tx-lungime-min', '10');
  await scrie(page, 'tx-lungime-max', '10');
  await scrie(page, 'tx-suprapunere', '0');
  await scrie(page, 'tx-adancime-min', '1');
  await camp(page, 'tx-forma').selectOption('v');
  await expect(camp(page, 'tx-forma')).toHaveValue('v');
  await camp(page, 'tx-forma').selectOption('arc');
  await expect(camp(page, 'tx-forma')).toHaveValue('arc');
  const text = await exporta(page);
  const n = Number(/textura, (\d+) scobituri, pana la 1 mm/.exec(text)?.[1] ?? 0);
  expect(n, 'scobiturile din etichetă').toBeGreaterThan(50);
  // Toate adânci de 1: mijlocul scobiturii în arc (N par de segmente) e chiar −1, deci afară de capetele scurtate ale
  // intervalelor, fiecare scobitură are un vârf la Z-1.000.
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
});
