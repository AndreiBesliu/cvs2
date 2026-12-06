/**
 * Laserul în fereastra „Exportă” (ADR 0390, felia 17.D↑b): cartonașul „Laser”, straturile cu culoarea, ce fac și câte forme
 * au, tabelul felurilor cu schimbarea stratului doar pentru export (proiectul nu se schimbă) și fișierul descărcat, SVG pentru
 * LightBurn sau DXF pentru RDWorks. Pe foaia de 18: dreptunghiul 100 × 60 (exterior, 3 mm) și cercul R15 (interior, 8 mm),
 * amândouă profile mai puțin adânci decât foaia, deci pe Marcare.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { adauga } from './ajutor-panza.ts';
import { aleasa } from './ajutor-export.ts';

test.use({ locale: 'ro-RO' });

const fisa = (page: Page) => page.locator('[data-fisa-laser]');
const numar = (page: Page, s: string) => fisa(page).locator(`[data-laser-strat="${s}"] [data-laser-numar]`);

/** Operațiile din fereastra G-code: cheia, latura aleasă și adâncimea scrisă, pe fiecare fișă (recenzia 47606388826). */
async function operatii(page: Page): Promise<string[]> {
  await page.locator('[data-format="gcode"]').click();
  const fise = page.locator('[data-fisa="op"]');
  await expect(fise).toHaveCount(2);
  const r: string[] = [];
  for (const f of await fise.all()) {
    r.push(`${String(await f.getAttribute('data-operatie'))}: ${await aleasa(f, 'latura').inputValue()}, `
      + `${await f.locator('[data-camp="adancime"]').inputValue()} mm`);
  }
  return r;
}

/** Descarcă fișierul laserului și întoarce numele și textul lui. */
async function descarca(page: Page): Promise<{ nume: string; text: string }> {
  const d = page.waitForEvent('download');
  await page.locator('[data-laser="exporta"]').click();
  const f = await d;
  return { nume: f.suggestedFilename(), text: await readFile((await f.path())!, 'utf8') };
}

test('Laser: cartonașul, straturile cu culoarea și numărul formelor, un fel mutat doar pentru export, SVG-ul și DXF-ul', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const formate = page.locator('[data-formate] [data-format]');
  await expect(formate).toHaveText(['G-code', 'DXF', 'SVG', 'PDF', 'EPS', 'Laser']);
  // Operațiile proiectului, înaintea laserului: dreptunghiul pe exterior, cercul pe interior, fiecare cu adâncimea lui.
  const inainte = await operatii(page);
  expect(inainte.map((x) => x.split(':')[1]!.split(',')[0]!.trim()).sort()).toEqual(['exterior', 'interior']);
  await page.locator('[data-format="laser"]').click();
  await expect(page.locator('#export-titlu')).toHaveText('Exportă vectori (Laser)');
  // Fișierul: SVG implicit.
  await expect(fisa(page).locator('input[data-laser="svg"]')).toBeChecked();
  // Straturile, în ordinea fișierului, cu culoarea lor și câte forme au.
  await expect(fisa(page).locator('[data-laser-strat]')).toHaveCount(3);
  expect(await fisa(page).locator('[data-laser-strat]').evaluateAll((r) => r.map((x) => x.getAttribute('data-laser-strat'))))
    .toEqual(['GRAVARE', 'MARCARE', 'TAIERE']);
  await expect(fisa(page).locator('[data-laser-strat="TAIERE"] th')).toContainText('Tăiere');
  await expect(fisa(page).locator('[data-laser-strat="TAIERE"] th')).toContainText('#ff0000');
  await expect(numar(page, 'MARCARE')).toHaveText('2');
  await expect(numar(page, 'TAIERE')).toHaveText('0');
  // Un singur fel pe foaie: profilul mai puțin adânc, cu 2 forme, pe Marcare.
  const fel = fisa(page).locator('[data-laser-fel]');
  await expect(fel).toHaveCount(1);
  await expect(fel.first()).toHaveAttribute('data-laser-fel', 'profil');
  await expect(fel.first().locator('select')).toHaveValue('MARCARE');
  // SVG-ul: un singur strat, albastru, cu cele două forme.
  let f = await descarca(page);
  expect(f.nume).toBe('cncvs2-laser-foaia-1.svg');
  expect(f.text).toContain('id="MARCARE"');
  expect(f.text).not.toContain('id="TAIERE"');
  expect(f.text.match(/stroke="#0000ff"/g)?.length).toBe(3);
  await expect(page.getByTestId('stare-laser')).toHaveText('Descărcat cncvs2-laser-foaia-1.svg (entități: 2, straturi: 1)');

  // Profilul mai puțin adânc, mutat pe Tăiere: doar pentru export.
  await fel.first().locator('select').selectOption('TAIERE');
  await expect(numar(page, 'TAIERE')).toHaveText('2');
  await expect(numar(page, 'MARCARE')).toHaveText('0');
  await expect(page.getByTestId('nota-laser-schimbat')).toBeVisible();
  await page.locator('input[data-laser="dxf"]').check();
  f = await descarca(page);
  expect(f.nume).toBe('cncvs2-laser-foaia-1.dxf');
  // Pe stratul TAIERE: cercul (dinăuntru) înaintea dreptunghiului, fără nimic pe MARCARE.
  const linii = f.text.split('\n').map((x) => x.trim());
  const ent: string[] = [];
  for (let k = 0; k + 1 < linii.length; k++) if (linii[k] === '0' && (linii[k + 1] === 'CIRCLE' || linii[k + 1] === 'LWPOLYLINE')) {
    ent.push(`${linii[k + 1]}:${linii[linii.indexOf('8', k + 2) + 1]}`);
  }
  expect(ent).toEqual(['CIRCLE:TAIERE', 'LWPOLYLINE:TAIERE']);
  // „Nu iese”: nimic de exportat, cu motivul.
  await fel.first().locator('select').selectOption('nimic');
  await page.locator('[data-laser="exporta"]').click();
  await expect(page.getByTestId('stare-laser')).toHaveText('Pe foaie nu e nimic de tăiat, marcat sau gravat (cu straturile alese).');
  // Înapoi la straturile implicite.
  await page.locator('[data-laser="implicit"]').click();
  await expect(fel.first().locator('select')).toHaveValue('MARCARE');
  await expect(numar(page, 'MARCARE')).toHaveText('2');
  await expect(page.getByTestId('nota-laser-schimbat')).toHaveCount(0);

  // Proiectul nu s-a schimbat: în G-code, aceleași operații, cu aceeași latură și adâncime ca înaintea laserului.
  expect(await operatii(page)).toEqual(inainte);
});

test('Laser pe telefon: cartonașele și tabelele încap în lățime, fără derulare pe orizontală', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-format="laser"]').click();
  await expect(fisa(page).locator('[data-laser-fel]')).toHaveCount(1);
  const lata = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(lata).toBe(true);
  for (const sel of ['[data-laser-straturi]', '[data-laser-feluri]', '[data-format="laser"]']) {
    const b = await page.locator(sel).boundingBox();
    expect(b, sel).not.toBeNull();
    expect(b!.x + b!.width, sel).toBeLessThanOrEqual(390);
  }
});
