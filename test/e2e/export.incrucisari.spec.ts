import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { documentSalvat } from './ajutor-document.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * Încrucișările împletite (ADR 0306 §2, felia 16.B↑c), în Edge: două linii dintr-un SVG, care se taie în (70, 100), tăiate pe
 * linie cu freza plată Ø6, la 3 mm. Pe hârtie: w = 6, R = w/2 + joc + w/2 = 6,5 cu jocul 0,5; una dintre linii trece pe
 * deasupra (canelura întreagă), cealaltă se oprește la ±6,5 de ea și urcă la loc pe 10 mm.
 *
 * - grupul „Încrucișările” apare pe linie; desenul spune „da” cu bifa pusă;
 * - oracolul simulării: în inelul dintre w/2 și w/2 + joc din jurul canelurii de deasupra (pe ±w de încrucișare), nimic tăiat;
 *   pe ea, la 4 mm de încrucișare, adâncimea plină;
 * - proiectul salvat ține încrucișările, iar fereastra redeschisă le arată;
 * - un joc de 60 mm oprește exportul, cu motivul;
 * - pe un dreptunghi pe linie (o buclă închisă), grupul apare (un nod e adesea o singură cale închisă); pe exterior, nu;
 * - cu urechile bifate, încrucișările opresc exportul, cu motivul în grup (auditul din 21.12, constatarea 8; felia 3.Bt).
 */
async function importaLiniile(page: Page): Promise<void> {
  await page.goto('/');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="200mm" viewBox="0 0 200 200">'
    + '<path d="M20 100 H120" fill="none" stroke="black"/><path d="M70 50 V150" fill="none" stroke="black"/></svg>';
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'cruce.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

type Op = { incrucisari?: unknown; noduri?: unknown[] };
type Doc = { piese: Array<{ operatii: Op[] }> };

test('încrucișările: una pe deasupra, cealaltă oprită la joc; ținute în proiect, refuzate cu un joc prea mare', async ({ page }) => {
  await importaLiniile(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  const grup = rand.locator('[data-grup="incrucisari"]');
  const exporta = page.locator('[data-buton="exporta"]');
  await expect(rand.locator('input[data-camp="latura"][value="pe-linie"]')).toBeChecked();
  await rand.locator('[data-camp="diametru"]').fill('6');
  await rand.locator('[data-camp="adancime"]').fill('3');
  await rand.locator('[data-camp="pas"]').fill('3');
  await expect(grup).toHaveCount(1);
  // Nebifate, implicit: fără câmpuri, desenul „fără”.
  await expect(grup.locator('input[data-camp="incrucisari"]')).not.toBeChecked();
  await expect(grup.locator('[data-camp="incrucisari-joc"]')).toHaveCount(0);
  await expect(grup.locator('svg[data-incrucisari="fara"]')).toHaveCount(1);
  await grup.locator('input[data-camp="incrucisari"]').check();
  await expect(grup.locator('[data-camp="incrucisari-joc"]')).toHaveValue('0,5');
  await expect(grup.locator('[data-camp="incrucisari-lungime"]')).toHaveValue('10');
  await expect(grup.locator('input[data-camp="incrucisari-forma"][value="liniar"]')).toBeChecked();
  await expect(grup.locator('svg[data-incrucisari="da"]')).toHaveCount(1);
  await expect(exporta).toBeEnabled();
  const descarcare = page.waitForEvent('download');
  await exporta.click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');

  // Simularea în jurul încrucișării (70, 100), pe 0,05 mm.
  const g = { x0: 55, y0: 85, latime: 30, inaltime: 30, celula: 0.05 };
  const o = judeca(text, g, { tip: 'plata', diametru: 6 });
  const z = (x: number, y: number): number => o.z[Math.floor((y - g.y0) / g.celula) * o.nx + Math.floor((x - g.x0) / g.celula)]!;
  // Care trece pe deasupra: canelura ei e plină la 4 mm de încrucișare, pe axa ei.
  const orizontalaSus = z(74, 100) < -2.99, verticalaSus = z(70, 104) < -2.99;
  expect(orizontalaSus !== verticalaSus, `orizontala ${z(74, 100)}, verticala ${z(70, 104)}`).toBe(true);
  // Inelul dintre w/2 = 3 și w/2 + joc = 3,5 din jurul canelurii de deasupra, pe ±6 de încrucișare: nimic tăiat.
  let maxTaiat = 0, unde = '';
  for (let a = -6; a <= 6; a += 0.1) {
    for (const d of [3.05, 3.15, 3.25, 3.35, 3.45, -3.05, -3.15, -3.25, -3.35, -3.45]) {
      const [x, y] = orizontalaSus ? [70 + a, 100 + d] : [70 + d, 100 + a];
      const v = -z(x, y);
      if (v > maxTaiat) { maxTaiat = v; unde = `(${x.toFixed(2)}, ${y.toFixed(2)})`; }
    }
  }
  expect(maxTaiat, `în inel, tăiat ${maxTaiat} la ${unde}`).toBeLessThanOrEqual(0.005);

  // Proiectul ține încrucișările, pe operația celor două linii; redeschisă, fereastra le arată.
  await expect.poll(async () => {
    const op = (JSON.parse(await documentSalvat(page, 1)) as Doc).piese[0]?.operatii.find((x) => x.incrucisari !== undefined);
    return [op?.incrucisari, op?.noduri?.length];
  }).toEqual([{ joc: 0.5, lungimeRampa: 10 }, 2]);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-fisa="op"]')).toHaveCount(0);
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(grup.locator('input[data-camp="incrucisari"]')).toBeChecked();
  await expect(grup.locator('[data-camp="incrucisari-joc"]')).toHaveValue('0,5');

  // Un joc de 60 mm: exportul se oprește, cu motivul în grup.
  await grup.locator('[data-camp="incrucisari-joc"]').fill('60');
  await expect(exporta).toBeDisabled();
  await expect(grup.locator('[data-camp="incrucisari-joc"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(grup.locator('[data-greseala]')).toContainText(['Jocul încrucișărilor e un număr de milimetri, de la 0 până la 50']);
  await grup.locator('[data-camp="incrucisari-joc"]').fill('0');
  await expect(exporta).toBeEnabled();
  // Cu două căi, rândul oferă doar „pe linie”; pe o parte, grupul nu se aplică (proba de mai jos, pe un dreptunghi).
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('pe o buclă închisă (dreptunghi pe linie), grupul încrucișărilor apare', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  await rand.locator('input[data-camp="latura"][value="pe-linie"]').check();
  await expect(rand.locator('[data-grup="incrucisari"]')).toHaveCount(1);
  await expect(rand.locator('[data-grup="capete"]')).toHaveCount(0);
  // Pe exterior, nu.
  await rand.locator('input[data-camp="latura"][value="exterior"]').check();
  await expect(rand.locator('[data-grup="incrucisari"]')).toHaveCount(0);
});

test('cu urechile bifate, încrucișările opresc exportul, cu motivul în grup (felia 3.Bt)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  const exporta = page.locator('[data-buton="exporta"]');
  await rand.locator('input[data-camp="latura"][value="pe-linie"]').check();
  const grup = rand.locator('[data-grup="incrucisari"]');
  await grup.locator('input[data-camp="incrucisari"]').check();
  await expect(exporta).toBeEnabled();
  await rand.locator('input[data-camp="urechi"]').check();
  await expect(exporta).toBeDisabled();
  await expect(grup.locator('[data-greseala]')).toContainText(['Încrucișările împletite nu merg cu urechile']);
  await rand.locator('input[data-camp="urechi"]').uncheck();
  await expect(exporta).toBeEnabled();
});
