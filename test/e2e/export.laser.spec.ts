/**
 * Laserul în fereastra „Exportă” (ADR 0390, felia 17.D↑b): cartonașul „Laser”, straturile cu culoarea, ce fac și câte forme
 * au, tabelul felurilor cu schimbarea stratului doar pentru export (proiectul nu se schimbă) și fișierul descărcat, SVG pentru
 * LightBurn sau DXF pentru RDWorks; profilurile programelor (ADR 0391, felia 17.D↑f): Personalizat, arhiva pe straturi, PDF-ul
 * driverelor, alegerea ținută în browser. Pe foaia de 18: dreptunghiul 100 × 60 (exterior, 3 mm) și cercul R15 (interior, 8 mm),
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
  // Programul: LightBurn implicit (SVG, linia de 0,1 mm, un fișier, gravarea ca linie).
  await expect(fisa(page).locator('[data-laser-profil]')).toHaveValue('lightburn');
  await expect(fisa(page).locator('[data-laser-rezumat]')).toHaveText('SVG · linia de 0,1 mm · un fișier · gravarea ca linie');
  // Straturile, în ordinea fișierului, cu culoarea lor și câte forme au.
  await expect(fisa(page).locator('[data-laser-strat]')).toHaveCount(3);
  expect(await fisa(page).locator('[data-laser-strat]').evaluateAll((r) => r.map((x) => x.getAttribute('data-laser-strat'))))
    .toEqual(['GRAVARE', 'MARCARE', 'TAIERE']);
  await expect(fisa(page).locator('[data-laser-strat="TAIERE"] th')).toContainText('Tăiere');
  await expect(fisa(page).locator('[data-laser-strat="TAIERE"] th')).toContainText('#ff0000 · TAIERE');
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
  await fisa(page).locator('[data-laser-profil]').selectOption('rdworks');
  await expect(fisa(page).locator('[data-laser-rezumat]')).toHaveText('DXF · fără grosime · un fișier · gravarea ca linie');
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
  // Fontul lat (13.A↑c): Verdana aici, DejaVu Sans pe Linux. Cu el, lista programelor ieșea din ecran (405 px) în CI.
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-format="laser"]').click();
  await expect(fisa(page).locator('[data-laser-fel]')).toHaveCount(1);
  const lata = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(lata).toBe(true);
  for (const sel of ['[data-laser-straturi]', '[data-laser-feluri]', '[data-format="laser"]', '[data-laser-profil]']) {
    const b = await page.locator(sel).boundingBox();
    expect(b, sel).not.toBeNull();
    expect(b!.x + b!.width, sel).toBeLessThanOrEqual(390);
  }
  // Personalizatul (ADR 0391 §3): câmpurile lui și tabelul cu culoarea și numele fiecărui strat încap și ele.
  await fisa(page).locator('[data-laser-profil]').selectOption('personalizat');
  await expect(fisa(page).locator('[data-laser-personalizat]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const sel of ['[data-laser-personalizat]', '[data-laser-straturi]', 'input[data-laser-nume="TAIERE"]', 'input[data-laser-culoare="TAIERE"]']) {
    const b = await page.locator(sel).boundingBox();
    expect(b, sel).not.toBeNull();
    expect(b!.x + b!.width, sel).toBeLessThanOrEqual(390);
  }
});

/** Descarcă fișierul laserului ca octeți (o arhivă sau un PDF). */
async function descarcaOcteti(page: Page): Promise<{ nume: string; octeti: Buffer }> {
  const d = page.waitForEvent('download');
  await page.locator('[data-laser="exporta"]').click();
  const f = await d;
  return { nume: f.suggestedFilename(), octeti: await readFile((await f.path())!) };
}

test('Laser, programele (ADR 0391): Personalizat cu numele și culorile lui, problemele lângă câmp, arhiva LaserGRBL, PDF-ul driverelor, alegerea ținută', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-format="laser"]').click();
  const profil = fisa(page).locator('[data-laser-profil]');
  await expect(profil).toHaveValue('lightburn');
  await expect(profil.locator('option')).toHaveText([
    'LightBurn', 'RDWorks (Ruida)', 'LaserGRBL', 'xTool Creative Space', 'Glowforge', 'Driver de imprimare (Epilog, Trotec, Universal)',
    'SVG general (Inkscape, Illustrator, CorelDraw)', 'Personalizat',
  ]);
  // Driverele de imprimare: un PDF, cu hairline și gravarea umplută.
  await profil.selectOption('imprimanta');
  await expect(fisa(page).locator('[data-laser-rezumat]')).toHaveText('PDF · linia de 0,0254 mm · un fișier · gravarea umplută');
  await expect(fisa(page).locator('[data-laser-despre]')).toContainText('hairline');
  const pdf = await descarcaOcteti(page);
  expect(pdf.nume).toBe('cncvs2-laser-foaia-1.pdf');
  expect(pdf.octeti.subarray(0, 8).toString('latin1')).toBe('%PDF-1.5');
  expect(pdf.octeti.toString('latin1')).toContain('0.0254 w');
  // LaserGRBL: o arhivă, cu câte un fișier pe stratul care are forme.
  await profil.selectOption('lasergrbl');
  await expect(fisa(page).locator('[data-laser-rezumat]')).toHaveText('SVG · linia de 0,1 mm · câte un fișier pe strat (arhivă) · gravarea ca linie');
  const zip = await descarcaOcteti(page);
  expect(zip.nume).toBe('cncvs2-laser-foaia-1.zip');
  expect(zip.octeti.readUInt32LE(0)).toBe(0x04034b50);
  expect(zip.octeti.toString('latin1')).toContain('1-MARCARE.svg');
  await expect(page.getByTestId('stare-laser')).toHaveText('Descărcat cncvs2-laser-foaia-1.zip: câte un fișier pe strat (entități: 2, straturi: 1)');
  // Personalizat: pornește de la profilul ales (LaserGRBL), cu câmpurile lui.
  await profil.selectOption('personalizat');
  const pers = fisa(page).locator('[data-laser-personalizat]');
  await expect(pers).toBeVisible();
  await expect(pers.locator('[data-laser-camp="fisiere"]')).toHaveValue('pe-strat');
  await pers.locator('[data-laser-camp="fisiere"]').selectOption('unul');
  await pers.locator('[data-laser-camp="grosime"]').fill('0.05');
  await fisa(page).locator('input[data-laser-nume="MARCARE"]').fill('Score_1');
  await fisa(page).locator('input[data-laser-culoare="MARCARE"]').fill('#00ff00');
  await expect(fisa(page).locator('[data-laser-strat="MARCARE"] [data-laser-cod]')).toHaveText('#00ff00 · Score_1');
  let f = await descarca(page);
  expect(f.nume).toBe('cncvs2-laser-foaia-1.svg');
  expect(f.text).toContain('<g id="Score_1" inkscape:groupmode="layer" inkscape:label="Score_1" fill="none" stroke="#00ff00" stroke-width="0.05">');
  // Un nume greșit: problema lângă câmp, Exportă oprit.
  await fisa(page).locator('input[data-laser-nume="MARCARE"]').fill('Score 1');
  await expect(fisa(page).locator('[data-laser-problema="nume-MARCARE"]')).toHaveText('Numele: 1–31 de litere, cifre, _ sau -.');
  await expect(page.locator('[data-laser="exporta"]')).toBeDisabled();
  await fisa(page).locator('input[data-laser-nume="MARCARE"]').fill('taiere');
  await expect(fisa(page).locator('[data-laser-problema="nume-TAIERE"]')).toHaveText('Două straturi au același nume.');
  // Numele straturilor feliilor pe Z (ADR 0390 §5) nu se pot lua: ar fi două grupuri cu același id în SVG.
  await fisa(page).locator('input[data-laser-nume="MARCARE"]').fill('FELIA-01');
  await expect(fisa(page).locator('[data-laser-problema="nume-MARCARE"]')).toHaveText('Numele FELIA- cu cifre sunt ale feliilor pe Z.');
  await expect(page.locator('[data-laser="exporta"]')).toBeDisabled();
  await fisa(page).locator('input[data-laser-nume="MARCARE"]').fill('Score_1');
  await expect(page.locator('[data-laser="exporta"]')).toBeEnabled();
  // DXF-ul nu umple: o gravare umplută trece singură pe linie, cu lista oprită, fără nicio problemă.
  await pers.locator('[data-laser-camp="gravare"]').selectOption('umpluta');
  await expect(fisa(page).locator('[data-laser-rezumat]')).toContainText('gravarea umplută');
  await pers.locator('[data-laser-camp="format"]').selectOption('dxf');
  await expect(pers.locator('[data-laser-camp="gravare"]')).toBeDisabled();
  await expect(pers.locator('[data-laser-camp="gravare"]')).toHaveValue('linie');
  await expect(fisa(page).locator('[data-laser-problema]')).toHaveCount(0);
  await expect(page.locator('[data-laser="exporta"]')).toBeEnabled();
  await pers.locator('[data-laser-camp="format"]').selectOption('svg');
  // Alegerea și Personalizatul rămân după reîncărcare (în browser, nu în proiect).
  await page.reload();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-format="laser"]').click();
  await expect(profil).toHaveValue('personalizat');
  await expect(fisa(page).locator('[data-laser-strat="MARCARE"] [data-laser-cod]')).toHaveText('#00ff00 · Score_1');
  await expect(pers.locator('[data-laser-camp="grosime"]')).toHaveValue('0.05');
  f = await descarca(page);
  expect(f.text).toContain('id="Score_1"');
  // Și un program gata rămâne ales după reîncărcare, iar Personalizatul își păstrează valorile cât e ales altul.
  await profil.selectOption('xtool');
  await page.reload();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-format="laser"]').click();
  await expect(profil).toHaveValue('xtool');
  await profil.selectOption('personalizat');
  await expect(fisa(page).locator('[data-laser-strat="MARCARE"] [data-laser-cod]')).toHaveText('#00ff00 · Score_1');
  // Grosimea golită (recenzia 47633004840): problema la câmpul ei, Exportă oprit, iar Personalizatul nu se pierde la reîncărcare.
  await pers.locator('[data-laser-camp="grosime"]').fill('');
  await expect(fisa(page).locator('[data-laser-problema="grosime"]')).toBeVisible();
  await expect(fisa(page).locator('[data-laser-rezumat]')).toHaveText('SVG · linia de — mm · un fișier · gravarea ca linie');
  await expect(page.locator('[data-laser="exporta"]')).toBeDisabled();
  await page.reload();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-format="laser"]').click();
  await expect(profil).toHaveValue('personalizat');
  await expect(fisa(page).locator('[data-laser-strat="MARCARE"] [data-laser-cod]')).toHaveText('#00ff00 · Score_1');
  await expect(fisa(page).locator('[data-laser-problema="grosime"]')).toBeVisible();
});
