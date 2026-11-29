import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { adauga } from './ajutor-panza.ts';
import { alege, aleasa } from './ajutor-export.ts';

test.use({ locale: 'ro-RO' });

/**
 * Teșirea în fereastra exportului (ADR 0306 §3, felia 16.B↑d-4), în Edge: pe dreptunghiul 100 × 60 (colțul în (20, 20)), cu
 * freza plată Ø6 a operației implicite, la 3 mm, în treceri de 3 mm. În fișa operației, cartonașul „teșire”: grupul „Peretele”
 * (în V la 90°, pasul lateral 0,6, 10 % din freză), fără grupurile profilului; peretele schimbat pe „rotunjit”, raza 3 (cât
 * adâncimea); o rază de 0 oprește Exportă, cu motivul în grupul peretelui. Programul exportat, judecat de oracolul simulării pe
 * o fâșie de sub latura de jos: nimic tăiat în afara dreptunghiului, nimic sub ținta pe hârtie −min(3, 3 − √(9 − d²)), fundul la
 * −3. Redeschisă, fereastra arată teșirea scrisă în document, iar panoul spune peretele rotunjit.
 */
const fisa = (page: Page) => page.locator('[data-fisa="op"]').first();

test('teșirea în fereastra exportului: grupul peretelui, rotunjit cu raza 3, refuzul razei 0, programul pe oracol', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = fisa(page);
  const exporta = page.locator('[data-buton="exporta"]');
  await alege(rand, 'latura', 'tesire');
  await expect(aleasa(rand, 'latura')).toHaveValue('tesire');
  // Grupul peretelui, cu V-ul de 90° și pasul lateral de 10 %; fără urechi, rampă și intrări.
  await expect(rand.locator('[data-grup="perete"]')).toBeVisible();
  await expect(aleasa(rand, 'perete')).toHaveValue('v');
  await expect(rand.locator('[data-camp="unghi-perete"]')).toHaveValue('90');
  await expect(rand.locator('[data-camp="pas-lateral-tesire"]')).toHaveValue('0,6');
  await expect(rand.locator('[data-camp="raza-perete"]')).toHaveCount(0);
  await expect(rand.locator('[data-grup="urechi"]')).toHaveCount(0);
  await expect(rand.locator('[data-grup="rampa"]')).toHaveCount(0);
  // Linia frântă nu se alege: vine doar din document.
  await expect(rand.locator('input[data-camp="perete"][value="puncte"]')).toHaveCount(0);
  await expect(page.locator('[data-nav-op]').first()).toContainText('teșire');

  await alege(rand, 'perete', 'convex');
  await expect(rand.locator('[data-camp="raza-perete"]')).toHaveValue('3');
  await expect(rand.locator('[data-camp="unghi-perete"]')).toHaveCount(0);
  await expect(rand.locator('svg[data-perete="convex"]').first()).toBeVisible();
  // O rază de 0: câmpul greșit, motivul în grupul peretelui, Exportă oprit.
  await rand.locator('[data-camp="raza-perete"]').fill('0');
  await expect(rand.locator('[data-camp="raza-perete"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(rand.locator('[data-grup="perete"]')).toContainText('Raza peretelui: scrie un număr mai mare ca 0');
  await expect(exporta).toBeDisabled();
  await rand.locator('[data-camp="raza-perete"]').fill('3');
  await expect(exporta).toBeEnabled();

  const descarcare = page.waitForEvent('download');
  await exporta.click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  expect(text).toMatch(/teșire, până la 3 mm|tesire, pana la 3 mm/);
  // Fâșia x ∈ [69,75; 70,25], y ∈ [16; 34]: latura de jos e la y = 20, regiunea teșirii deasupra ei.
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

  // Redeschisă, fereastra arată teșirea din document; panoul spune peretele rotunjit.
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-fisa="op"]')).toHaveCount(0);
  await expect(page.getByTestId('prop-taierea').locator('[data-camp="tes-perete"]')).toHaveValue('convex');
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(aleasa(fisa(page), 'latura')).toHaveValue('tesire');
  await expect(aleasa(fisa(page), 'perete')).toHaveValue('convex');
  await expect(fisa(page).locator('[data-camp="raza-perete"]')).toHaveValue('3');
});
