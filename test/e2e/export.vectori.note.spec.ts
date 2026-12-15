import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { adauga, deschideMeniulContului } from './ajutor-panza.ts';

/**
 * Notele operațiilor și găurile numărate în exportul vectorilor (ADR 0332, felia 10.4↑z-6), în browser: bifa „Cu notele
 * operațiilor (N)” (doar când foaia are operații sau găuri; o foaie goală n-are export), pornește după Setări › Cotele › Exportul (oprită implicit),
 * iar cu ea fișierul are textele pe stratul cotelor; oprită, fișierul e exact cel de dinainte. Piesele de probă: „Adaugă
 * dreptunghi” (exteriorul la 3 mm) și „Adaugă cerc” (Ø30, interiorul la 8 mm): două note și un grup de găuri.
 */
const bifa = (page: Page) => page.locator('[data-vectori="note"]');

async function deschideVectori(page: Page, format: 'dxf' | 'svg'): Promise<void> {
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator(`[data-format="${format}"]`).click();
  await expect(page.locator('[data-fisa-vectori]')).toBeVisible();
}

const descarca = async (page: Page): Promise<string> => {
  const d = page.waitForEvent('download');
  await page.locator('[data-vectori="exporta"]').click();
  return readFileSync(await (await d).path(), 'utf8');
};

test.describe('în română', () => {
  test.use({ locale: 'ro-RO' });

  test('bifa cu numărul notelor; pornită, notele în DXF și SVG; oprită, fișierul de dinainte', async ({ page }) => {
    const erori: string[] = [];
    page.on('pageerror', (e) => { erori.push(e.message); });
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await adauga(page, 'cerc');
    await deschideVectori(page, 'dxf');
    await expect(page.locator('label', { has: bifa(page) })).toHaveText('Cu notele operațiilor (3)');
    await expect(bifa(page)).not.toBeChecked();
    const fara = await descarca(page);
    expect(fara).not.toContain('MTEXT');

    await bifa(page).check();
    const cu = await descarca(page);
    expect(cu.match(/\nMTEXT\n/g)?.length).toBe(3);
    expect(cu).toContain('\nExterior 3 mm\n');
    expect(cu).toContain('\nInterior 8 mm\n');
    expect(cu).toContain('\n\\U+00D830 ad\\U+00E2nc 8 mm\n');
    expect(cu).toContain('\nCOTE\n');

    await page.locator('[data-format="svg"]').click();
    await expect(bifa(page)).toBeChecked();
    const svg = await descarca(page);
    expect(svg).toContain('>Exterior 3 mm<');
    expect(svg).toContain('>&#216;30 ad&#226;nc 8 mm<');

    await page.locator('[data-format="dxf"]').click();
    await bifa(page).uncheck();
    expect(await descarca(page)).toBe(fara);
    expect(erori).toEqual([]);
  });

  test('pornită din Setări › Cotele › Exportul', async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('cncvs2.cote', JSON.stringify({ v: 1, export: { cuNote: true } })); });
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await deschideVectori(page, 'dxf');
    await expect(bifa(page)).toBeChecked();
    expect(await descarca(page)).toContain('\nExterior 3 mm\n');
  });

  test('bifa din Setări › Cotele › Exportul se ține în browser', async ({ page }) => {
    await page.goto('/');
    await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
    const b = page.getByTestId('dialog-setari').locator('[data-setare="export.cuNote"]');
    await expect(b).not.toBeChecked();
    await expect(page.getByTestId('dialog-setari')).toContainText('Cu notele operațiilor, în „Exportă vectori”');
    await b.check();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cncvs2.cote') ?? '{}')?.export ?? {}))
      .toMatchObject({ cuNote: true, cuCote: false });
  });

  test('Notele: Trăsături (felia 10.4↑z-8): alese în Setări, notele ies din fontul cu o singură linie, fără MTEXT', async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('cncvs2.cote', JSON.stringify({ v: 1, export: { cuNote: true } })); });
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await adauga(page, 'cerc');
    await deschideVectori(page, 'dxf');
    await expect(bifa(page)).toBeChecked();
    const text = await descarca(page);
    expect(text.match(/\nMTEXT\n/g)?.length).toBe(3);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-fisa-vectori]')).toHaveCount(0);

    await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
    const dialog = page.getByTestId('dialog-setari');
    const alegere = dialog.locator('[data-setare="export.note"]');
    await expect(alegere).toHaveValue('text');
    await alegere.selectOption('trasaturi');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cncvs2.cote') ?? '{}')?.export?.note)).toBe('trasaturi');
    await page.locator('[data-buton="setari-inchide"]').click();
    await expect(dialog).toHaveCount(0);

    await deschideVectori(page, 'dxf');
    const linii = await descarca(page);
    expect(linii).not.toContain('MTEXT');
    expect(linii).not.toContain('Exterior 3 mm');
    expect(linii.length).toBeGreaterThan(text.length);
    await expect(page.locator('[data-fisa-vectori]')).not.toContainText('?');
  });
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-US' });

  test('textele englezești', async ({ page }) => {
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await deschideVectori(page, 'svg');
    await expect(page.locator('label', { has: bifa(page) })).toHaveText('With operation notes (1)');
    await bifa(page).check();
    expect(await descarca(page)).toContain('>Outside 3 mm<');
  });
});
