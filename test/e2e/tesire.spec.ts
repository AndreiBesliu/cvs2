import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * Rolul „teșire” (ADR 0306 §3, felia 16.B↑d-3), în Edge: pe dreptunghiul 100 × 60 (colțul în (20, 20)), cu freza plată Ø6 a
 * operației implicite, la 3 mm, în treceri de 3 mm. În Tăierea, rolul „teșire”: peretele în V la 90°, pasul lateral 0,6 (10 %
 * din freză); peretele schimbat pe „Rotunjit”, raza 3 (cât adâncimea). Arborele spune teșirea. Programul exportat, judecat de
 * oracolul simulării pe o fâșie de sub latura de jos, departe de colțuri: în afara dreptunghiului nimic tăiat, iar înăuntru
 * nimic sub ținta pe hârtie, −min(3, 3 − √(9 − d²)) cu d = y − 20, și fundul la −3 de la 3 mm de latură încolo.
 */
const taierea = (page: Page): Locator => page.getByTestId('prop-taierea');
const camp = (page: Page, nume: string): Locator => taierea(page).locator(`[data-camp="${nume}"]`);

test('rolul „teșire”: peretele în V la 90°, rotunjit cu raza 3, programul pe oracol, nimic sub țintă, fundul la −3', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(camp(page, 'rol')).toHaveValue('exterior');
  await expect(camp(page, 'rol').locator('option[value="tesire"]')).toHaveText('teșire');
  await camp(page, 'rol').selectOption('tesire');
  await expect(camp(page, 'rol')).toHaveValue('tesire');
  await expect(camp(page, 'tes-perete')).toHaveValue('v');
  await expect(camp(page, 'tes-unghi')).toHaveValue('90');
  await expect(camp(page, 'tes-pas-lateral')).toHaveValue('0,6');
  await expect(camp(page, 'tes-raza')).toHaveCount(0);
  // Linia frântă vine doar din document: nu se alege din listă.
  await expect(camp(page, 'tes-perete').locator('option[value="puncte"]')).toHaveCount(0);
  await expect(page.locator('[data-nod="operatie"]')).toContainText('Teșire pe 1 contur: până la 3 mm, în treceri de 3 mm, T1 Ø6');

  await camp(page, 'tes-perete').selectOption('convex');
  await expect(camp(page, 'tes-perete')).toHaveValue('convex');
  await expect(camp(page, 'tes-raza')).toHaveValue('3');
  await expect(camp(page, 'tes-unghi')).toHaveCount(0);
  // O rază de 0 nu se scrie: rămâne în câmp, cu motivul; Escape pune la loc valoarea din document.
  await camp(page, 'tes-raza').fill('0');
  await camp(page, 'tes-raza').press('Enter');
  await expect(camp(page, 'tes-raza')).toHaveAttribute('aria-invalid', 'true');
  await expect(taierea(page).locator('[data-motiv="tes-raza"]')).toBeVisible();
  await camp(page, 'tes-raza').press('Escape');
  await expect(camp(page, 'tes-raza')).toHaveValue('3');

  await page.locator('[data-actiune="export.gcode"]').click();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  expect(text).toMatch(/teșire, până la 3 mm|tesire, pana la 3 mm/);
  // Fâșia x ∈ [69,75; 70,25], y ∈ [16; 34]: latura de jos e la y = 20, piesa (regiunea teșirii) deasupra ei.
  const g = { x0: 69.75, y0: 16, latime: 0.5, inaltime: 18, celula: 0.05 };
  const o = judeca(text, g, { tip: 'plata', diametru: 6 });
  const tinta = (y: number): number => {
    const d = y - 20;
    if (d <= 0) return 0;
    return d >= 3 ? -3 : -(3 - Math.sqrt(9 - d * d));
  };
  let sub = 0, fundMin = Infinity, fundMax = -Infinity, afara = Infinity;
  for (let k = 0; k < o.z.length; k++) {
    const y = g.y0 + (Math.floor(k / o.nx) + 0.5) * g.celula;
    const z = o.z[k]!;
    sub = Math.max(sub, tinta(y) - z);
    if (y < 19.9) afara = Math.min(afara, z);
    if (y > 23.2) { fundMin = Math.min(fundMin, z); fundMax = Math.max(fundMax, z); }
  }
  expect(sub, 'tăiat sub țintă').toBeLessThanOrEqual(o.marja + 1e-3);
  expect(afara, 'în afara dreptunghiului').toBeGreaterThanOrEqual(-o.marja - 1e-3);
  expect(fundMin).toBeGreaterThanOrEqual(-3 - o.marja - 1e-3);
  expect(fundMax).toBeLessThanOrEqual(-3 + o.marja + 1e-3);
});
