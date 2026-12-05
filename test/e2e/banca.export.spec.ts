import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judecaProgramBanca } from '../oracles/banca.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/** O bancă cu un singur burghiu Ø30 (cât cercul adăugat de `adauga`, R15 în (70, 50)), cu vârful la 30 mm sub ax. */
const BURGHIU = { numar: 1, dx: 0, dy: 0, dz: -30, diametru: 30, unghi: 118, coboara: 'M64 P1', ridica: 'M65 P1' };
const BANCA = { v: 1, pornita: true, pauza: 0.5, pornire: '', oprire: '', burghie: [BURGHIU] };

/**
 * Banca de burghie la export (ADR 0309 §5, felia 17.C↑d): cu banca pornită în Setări (ținută în browser), fereastra o spune
 * lângă post; pe GRBL 1.1 avertizează că exportul se oprește dacă măcar o gaură ajunge la bancă, iar Exportă dă motivul; pe
 * grblHAL, gaura cercului (în centru, cât burghiul) se face cu banca, întâi: oracolul independent al băncii judecă octeții
 * descărcați.
 */
test('banca de burghie la export: nota lângă post, refuzul pe GRBL 1.1, programul pe grblHAL judecat de oracolul băncii', async ({ page }) => {
  await page.addInitScript((b) => { localStorage.setItem('cncvs2.banca', JSON.stringify(b)); }, BANCA);
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"][data-operatie="e1/e1"]');
  await rand.locator('input[data-camp="latura"][value="gaurire"]').check();
  await rand.locator('[data-camp="diametru"]').fill('30');
  await rand.locator('[data-camp="adancime"]').fill('10');
  await rand.locator('[data-camp="pas"]').fill('3');
  // GRBL 1.1 (implicit) n-are ieșiri: avertismentul lângă post, iar exportul se refuză, cu motivul.
  await expect(page.locator('[data-nota="banca-post"]')).toContainText('n-are ieșiri pentru banca de burghie');
  // Postul refuză doar când măcar o gaură ajunge la bancă (recenzia 47557740877): nota nu spune că refuză oricum.
  await expect(page.locator('[data-nota="banca-post"]')).toContainText('dacă măcar o gaură ajunge la bancă, exportul se oprește');
  await page.locator('[data-buton="exporta"]').click();
  await expect(page.getByTestId('export-stare')).toContainText('n-are ieșiri pentru banca de burghie');
  // grblHAL: nota, apoi programul.
  await page.locator('[data-camp="post"]').selectOption('grblhal');
  await expect(page.locator('[data-nota="banca"]')).toContainText('Banca de burghie e pornită (1 burghie');
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  expect(text).toContain('M64 P1');
  expect(text).toContain('(banca B1 D30.000 unghi 118 dx 0.000 dy 0.000 dz -30.000)');
  expect(judecaProgramBanca(text, [BURGHIU], [{ x: 70, y: 50, diametru: 30, adancime: 10, pas: 3 }], 0.5)).toBeNull();
  // Freza rândului nu mai coboară în material: tot programul e al băncii (capul rămâne deasupra feței).
  expect(text).not.toMatch(/^G1 [^\n]*Z-/m);
});
