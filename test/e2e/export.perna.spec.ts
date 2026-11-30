import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { adauga } from './ajutor-panza.ts';
import { alege, aleasa } from './ajutor-export.ts';

test.use({ locale: 'ro-RO' });

/**
 * Perna în fereastra exportului (ADR 0306 §4, felia 16.B↑e-6), în Edge: pe dreptunghiul 100 × 60, cu freza plată Ø6, rolul
 * „pernă” ales în Tăierea. În fișa teșirii, grupul „Perna”, înaintea peretelui: ridicată, pe lățime, banda 12 (2·D). Adâncită:
 * banda nu se arată; fără pernă: nici înălțimea. Înapoi ridicată, o bandă de 5 (sub freza Ø6) oprește Exportă, cu motivul în
 * grupul pernei; 8, din distanță, se scrie. Programul spune perna; panoul arată banda 8 și înălțimea din distanță. Apoi „fără”:
 * programul spune teșirea, iar rolul din panou devine „teșire”.
 */
const fisa = (page: Page): Locator => page.locator('[data-fisa="op"]').first();
const camp = (page: Page, nume: string): Locator => page.getByTestId('prop-taierea').locator(`[data-camp="${nume}"]`);

async function exporta(page: Page): Promise<string> {
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  return text;
}

test('perna în fereastra exportului: grupul ei, banda doar la ridicată, refuzul benzii sub freză, scrierea în document', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await camp(page, 'rol').selectOption('perna');
  await expect(camp(page, 'rol')).toHaveValue('perna');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = fisa(page);
  const exportaBtn = page.locator('[data-buton="exporta"]');
  await expect(aleasa(rand, 'latura')).toHaveValue('tesire');
  const grup = rand.locator('[data-grup="perna"]');
  await expect(grup).toBeVisible();
  // Grupul pernei stă înaintea peretelui.
  const ordine = await rand.locator('[data-grup]').evaluateAll((g) => g.map((x) => x.getAttribute('data-grup')));
  expect(ordine.indexOf('perna')).toBeGreaterThan(-1);
  expect(ordine.indexOf('perna')).toBeLessThan(ordine.indexOf('perete'));
  await expect(aleasa(rand, 'perna')).toHaveValue('ridicat');
  await expect(aleasa(rand, 'inaltime-perna')).toHaveValue('latime');
  await expect(rand.locator('[data-camp="margine-perna"]')).toHaveValue('12');

  await alege(rand, 'perna', 'adancit');
  await expect(rand.locator('[data-camp="margine-perna"]')).toHaveCount(0);
  await expect(aleasa(rand, 'inaltime-perna')).toHaveValue('latime');
  await alege(rand, 'perna', 'fara');
  await expect(rand.locator('[data-camp="inaltime-perna"]')).toHaveCount(0);
  await alege(rand, 'perna', 'ridicat');
  await expect(rand.locator('[data-camp="margine-perna"]')).toHaveValue('12');

  // O bandă mai îngustă decât freza: câmpul greșit, motivul în grupul pernei, Exportă oprit.
  await rand.locator('[data-camp="margine-perna"]').fill('5');
  await expect(rand.locator('[data-camp="margine-perna"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(grup).toContainText('Lățimea benzii pernei ridicate');
  await expect(exportaBtn).toBeDisabled();
  await rand.locator('[data-camp="margine-perna"]').fill('8');
  await alege(rand, 'inaltime-perna', 'distanta');
  await expect(exportaBtn).toBeEnabled();

  const text = await exporta(page);
  expect(text).toMatch(/pernă ridicată, până la 3 mm|perna ridicata, pana la 3 mm/);
  await page.keyboard.press('Escape');
  await expect(camp(page, 'perna-margine')).toHaveValue('8');
  await expect(camp(page, 'perna-inaltime')).toHaveValue('distanta');

  // Fără pernă: rămâne teșirea, iar rolul devine „teșire”.
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(aleasa(fisa(page), 'perna')).toHaveValue('ridicat');
  await alege(fisa(page), 'perna', 'fara');
  const tes = await exporta(page);
  expect(tes).toMatch(/teșire, până la 3 mm|tesire, pana la 3 mm/);
  expect(tes).not.toMatch(/perna|pernă/);
  await page.keyboard.press('Escape');
  await expect(camp(page, 'rol')).toHaveValue('tesire');
});
