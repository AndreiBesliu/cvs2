import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * Rolul „pernă” (ADR 0306 §4, felia 16.B↑e-5), în Edge: pe dreptunghiul 100 × 60 (colțul în (20, 20)), cu freza plată Ø6 a
 * operației implicite, la 3 mm, în treceri de 3 mm. În Tăierea, rolul „pernă”, imediat după teșire: perna ridicată, cu
 * înălțimea scalată pe lățime, marginea benzii 12 (2·D) și peretele teșirii (în V la 90°). Perna adâncită ascunde marginea;
 * înapoi la ridicată, înălțimea din distanța la margine și marginea 8. Arborele spune perna. Programul exportat, judecat de
 * oracolul simulării pe o fâșie de sub latura de jos, departe de colțuri: pe hârtie, cu σ = y − 20, ținta e −3 pe banda
 * σ ∈ [−8, 0], −(3 − σ) pe peretele σ ∈ [0, 3] și 0 dincolo (fața insulei și foaia de după bandă); nimic sub țintă, banda la
 * −3, fața și foaia neatinse.
 */
const taierea = (page: Page): Locator => page.getByTestId('prop-taierea');
const camp = (page: Page, nume: string): Locator => taierea(page).locator(`[data-camp="${nume}"]`);

test('rolul „pernă”: implicitele, sensul și înălțimea, marginea doar la ridicată; programul pe oracol, banda la −3, nimic sub țintă', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(camp(page, 'rol')).toHaveValue('exterior');
  await expect(camp(page, 'rol').locator('option[value="perna"]')).toHaveText('pernă');
  await camp(page, 'rol').selectOption('perna');
  await expect(camp(page, 'rol')).toHaveValue('perna');
  await expect(camp(page, 'perna-sens')).toHaveValue('ridicat');
  await expect(camp(page, 'perna-inaltime')).toHaveValue('latime');
  await expect(camp(page, 'perna-margine')).toHaveValue('12');
  // Peretele e al teșirii, cu aceleași câmpuri.
  await expect(camp(page, 'tes-perete')).toHaveValue('v');
  await expect(camp(page, 'tes-unghi')).toHaveValue('90');
  await expect(page.locator('[data-nod="operatie"]')).toContainText('Pernă ridicată pe 1 contur: până la 3 mm, în treceri de 3 mm, T1 Ø6');

  // Adâncită: marginea nu schimbă nimic, deci nu se arată; arborele o spune.
  await camp(page, 'perna-sens').selectOption('adancit');
  await expect(camp(page, 'perna-sens')).toHaveValue('adancit');
  await expect(camp(page, 'perna-margine')).toHaveCount(0);
  await expect(page.locator('[data-nod="operatie"]')).toContainText('Pernă adâncită pe 1 contur');
  // Înapoi ridicată: marginea scrisă rămâne (12); o margine sub diametrul frezei e refuzată de lucrare, nu de câmp.
  await camp(page, 'perna-sens').selectOption('ridicat');
  await expect(camp(page, 'perna-margine')).toHaveValue('12');
  await camp(page, 'perna-margine').fill('0');
  await camp(page, 'perna-margine').press('Enter');
  await expect(camp(page, 'perna-margine')).toHaveAttribute('aria-invalid', 'true');
  await expect(taierea(page).locator('[data-motiv="perna-margine"]')).toBeVisible();
  await camp(page, 'perna-margine').press('Escape');
  await expect(camp(page, 'perna-margine')).toHaveValue('12');
  await camp(page, 'perna-margine').fill('8');
  await camp(page, 'perna-margine').press('Enter');
  await expect(camp(page, 'perna-margine')).toHaveValue('8');
  await camp(page, 'perna-inaltime').selectOption('distanta');
  await expect(camp(page, 'perna-inaltime')).toHaveValue('distanta');
  await expect(camp(page, 'rol')).toHaveValue('perna');

  await page.locator('[data-actiune="export.gcode"]').click();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  expect(text).toMatch(/pernă ridicată, până la 3 mm|perna ridicata, pana la 3 mm/);
  // Fâșia x ∈ [69,75; 70,25], y ∈ [9; 27]: latura de jos e la y = 20, insula deasupra ei, banda dedesubt până la y = 12.
  const g = { x0: 69.75, y0: 9, latime: 0.5, inaltime: 18, celula: 0.05 };
  const o = judeca(text, g, { tip: 'plata', diametru: 6 });
  const tinta = (y: number): number => {
    const s = y - 20;
    if (s < -8) return 0;
    if (s <= 0) return -3;
    return s >= 3 ? 0 : -(3 - s);
  };
  let sub = 0, bandaMin = Infinity, bandaMax = -Infinity, fata = Infinity, foaie = Infinity;
  for (let k = 0; k < o.z.length; k++) {
    const y = g.y0 + (Math.floor(k / o.nx) + 0.5) * g.celula;
    const z = o.z[k]!;
    sub = Math.max(sub, tinta(y) - z);
    if (y > 12.2 && y < 19.8) { bandaMin = Math.min(bandaMin, z); bandaMax = Math.max(bandaMax, z); }
    if (y > 23.2) fata = Math.min(fata, z);
    if (y < 11.8) foaie = Math.min(foaie, z);
  }
  expect(sub, 'tăiat sub țintă').toBeLessThanOrEqual(o.marja + 1e-3);
  expect(bandaMin, 'banda nu e sub −3').toBeGreaterThanOrEqual(-3 - o.marja - 1e-3);
  expect(bandaMax, 'banda e coborâtă la −3').toBeLessThanOrEqual(-3 + o.marja + 1e-3);
  expect(fata, 'fața insulei neatinsă').toBeGreaterThanOrEqual(-o.marja - 1e-3);
  expect(foaie, 'foaia de după bandă neatinsă').toBeGreaterThanOrEqual(-o.marja - 1e-3);
});
