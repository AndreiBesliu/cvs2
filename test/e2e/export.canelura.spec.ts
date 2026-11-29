import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { documentSalvat } from './ajutor-document.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * Capetele canelurii (ADR 0306 §1, felia 16.B↑b), în Edge: o linie de 100 mm dintr-un SVG, de la (20, 100) la (120, 100), tăiată
 * pe linie cu freza plată Ø6, la 3 mm, cu pasul 1. Pe hârtie, la „La amândouă” cu rampele de 20 mm, liniare:
 * d(s) = min(3·s / 20, 3·(100 − s) / 20, 3); pe linia canelurii, freza plată de rază 3 lasă în s adâncimea cea mai mare d(s')
 * cu |s − s'| ≤ 3 (s' pe cale).
 *
 * - grupul „Capetele canelurii” apare doar pe linie, pe o cale deschisă; desenul are trei treceri;
 * - oracolul simulării dă adâncimea în lungul liniei, față de hârtie;
 * - proiectul salvat ține capetele, iar fereastra redeschisă le arată;
 * - „Fus” ascunde lungimea; rampele de 60 mm nu încap (două pe 100 mm): exportul se oprește, cu motivul;
 * - pe un dreptunghi (o buclă închisă), grupul nu apare.
 */
async function importaLinia(page: Page): Promise<void> {
  await page.goto('/');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="200mm" viewBox="0 0 200 200"><path d="M20 100 H120" fill="none" stroke="black"/></svg>';
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'linie.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

type Op = { canelura?: unknown };
type Doc = { piese: Array<{ operatii: Op[] }> };

test('capetele canelurii: rampele la amândouă capetele tăiate pe hârtie, ținute în proiect, refuzate când nu încap', async ({ page }) => {
  await importaLinia(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  const grup = rand.locator('[data-grup="capete"]');
  const exporta = page.locator('[data-buton="exporta"]');
  await expect(rand.locator('input[data-camp="latura"][value="pe-linie"]')).toBeChecked();
  await rand.locator('[data-camp="diametru"]').fill('6');
  await rand.locator('[data-camp="adancime"]').fill('3');
  await rand.locator('[data-camp="pas"]').fill('1');
  await expect(grup).toHaveCount(1);
  // Drepte, implicit: fără lungime și fără formă.
  await expect(grup.locator('input[data-camp="canelura-capete"][value="drept"]')).toBeChecked();
  await expect(grup.locator('[data-camp="canelura-lungime"]')).toHaveCount(0);
  await grup.locator('input[data-camp="canelura-capete"][value="amandoua"]').check();
  await grup.locator('[data-camp="canelura-lungime"]').fill('20');
  await expect(grup.locator('input[data-camp="canelura-forma"][value="liniar"]')).toBeChecked();
  await expect(grup.locator('svg[data-capete="amandoua"]')).toHaveAttribute('data-treceri', '3');
  await expect(exporta).toBeEnabled();
  const descarcare = page.waitForEvent('download');
  await exporta.click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');

  // Adâncimea în lungul liniei (rândul de celule de pe ea), față de hârtie.
  const g = { x0: 14, y0: 99.95, latime: 112, inaltime: 0.1, celula: 0.05 };
  const o = judeca(text, g, { tip: 'plata', diametru: 6 });
  const d = (s: number): number => Math.min((3 * s) / 20, (3 * (100 - s)) / 20, 3);
  const taiat = (s: number): number => {
    let m = 0;
    for (let u = Math.max(0, s - 3); u <= Math.min(100, s + 3) + 1e-9; u += 0.01) m = Math.max(m, d(Math.min(u, 100)));
    return s < -3 || s > 103 ? 0 : m;
  };
  const j = Math.floor(o.ny / 2);
  let abatere = 0, unde = '';
  for (let i = 0; i < o.nx; i++) {
    const x = g.x0 + (i + 0.5) * g.celula, z = o.z[j * o.nx + i]!;
    const e = Math.abs(z + taiat(x - 20));
    if (e > abatere) { abatere = e; unde = `x = ${x.toFixed(3)}: ${z} față de ${-taiat(x - 20)}`; }
  }
  expect(abatere, unde).toBeLessThanOrEqual(0.02);

  // Proiectul ține capetele; redeschisă, fereastra le arată.
  await expect.poll(async () => (JSON.parse(await documentSalvat(page, 1)) as Doc).piese[0]?.operatii[0]?.canelura).toEqual({ capete: 'amandoua', lungimeRampa: 20 });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-fisa="op"]')).toHaveCount(0);
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(grup.locator('input[data-camp="canelura-capete"][value="amandoua"]')).toBeChecked();
  await expect(grup.locator('[data-camp="canelura-lungime"]')).toHaveValue('20');

  // Două rampe de 60 mm pe o cale de 100: exportul se oprește, cu motivul în grup.
  await grup.locator('[data-camp="canelura-lungime"]').fill('60');
  await expect(exporta).toBeDisabled();
  await expect(grup.locator('[data-camp="canelura-lungime"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(grup.locator('[data-greseala]')).toContainText(['Cele două rampe, de câte 60 mm, trec de cea mai scurtă cale a rândului (100 mm)']);
  // „Fus”: fără lungime, și exportul merge din nou.
  await grup.locator('input[data-camp="canelura-capete"][value="fus"]').check();
  await expect(grup.locator('[data-camp="canelura-lungime"]')).toHaveCount(0);
  await expect(exporta).toBeEnabled();
  // Pe o parte, grupul nu se aplică.
  await rand.locator('input[data-camp="latura"][value="stanga"]').check();
  await expect(grup).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('pe o buclă închisă (dreptunghi pe linie), grupul capetelor nu apare', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  await rand.locator('input[data-camp="latura"][value="pe-linie"]').check();
  await expect(rand.locator('[data-grup="sens"]')).toHaveCount(1);
  await expect(rand.locator('[data-grup="capete"]')).toHaveCount(0);
});
