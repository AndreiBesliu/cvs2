import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/** Z-urile liniilor G-code care coboară sau urcă (G0 / G1 cu Z), în ordine. */
function zuri(text: string): Array<{ g: number; z: number }> {
  let g = 0;
  const rez: Array<{ g: number; z: number }> = [];
  for (const l of text.split('\n')) {
    const gm = /^G0?([0-3])\b/.exec(l);
    if (gm) g = Number(gm[1]);
    const zm = /Z(-?[\d.]+)/.exec(l);
    if (gm && zm && !/[XY]/.test(l)) rez.push({ g, z: Number(zm[1]) });
  }
  return rez;
}

/** Celulele greșite față de gaura de rază `R` în (70, 50), adâncă `h` (± 0,05 mm în jurul peretelui nu se judecă). */
function gresite(text: string, R: number, D: number, h: number): number {
  const g = { x0: 70 - R - 5, y0: 50 - R - 5, latime: 2 * R + 10, inaltime: 2 * R + 10, celula: 0.25 };
  const o = judeca(text, g, { tip: 'plata', diametru: D });
  let n = 0;
  for (let j = 0; j < o.ny; j++) {
    for (let i = 0; i < o.nx; i++) {
      const x = g.x0 + (i + 0.5) * g.celula, y = g.y0 + (j + 0.5) * g.celula;
      const q = Math.hypot(x - 70, y - 50);
      if (Math.abs(q - R) < 0.05) continue;
      if (Math.abs((o.z[j * o.nx + i] ?? Number.NaN) - (q < R ? -h : 0)) > 1e-6) n++;
    }
  }
  return n;
}

/**
 * Găurirea (ADR 0087) din fereastra exportului: pe un rând numai cu cercuri, „găurire” e încă o tăietură; ce e al profilului
 * se oprește; „Iese la fiecare al … pas” apare sub rând. Cercul de Ø30 cu freza Ø6 e refuzat (peste două diametre, ar rămâne
 * un miez); cu freza Ø30 se găurește în centru, cu ciocănire (la pasul 3 și ieșirea la al doilea pas: 4 pași de 2,5 mm,
 * pe hârtie), iar cu Ø16 în elice (G3 cu Z, la urcare). Oracolul simulării, pe octeții din browser: gaura cât cercul, fundul
 * la −10, nimic în afară. Operația rămâne în proiect și apare în panoul de proprietăți.
 */
test('găurirea din fereastra exportului: refuzul cu motiv, ciocănirea în centru, elicea, și operația rămâne în proiect', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"][data-operatie="e1/e1"]');
  await rand.locator('input[data-camp="latura"][value="gaurire"]').check();
  // Ce e al profilului nu apare pe fișă (ADR 0290), cu nota de ce, sub Tăietura.
  for (const camp of ['urechi', 'rampa', 'intrari', 'colturi']) await expect(rand.locator(`[data-camp="${camp}"]`)).toHaveCount(0);
  await expect(rand.locator('[data-nota="nu-se-aplica"]')).toBeVisible();
  const retragere = page.locator('[data-camp="retragere"]');
  await expect(retragere).toHaveValue('1');
  await retragere.fill('0');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await expect(page.getByTestId('export-invalid')).toContainText('Găurirea');
  await retragere.fill('2');
  await rand.locator('[data-camp="adancime"]').fill('10');
  await rand.locator('[data-camp="pas"]').fill('3');
  // Cu freza Ø6, cercul de Ø30 trece de două diametre: greșeala stă lângă freză, înainte de clic (ADR 0291, felia 28.8↑h).
  await expect(rand.locator('[data-grup="freza"] [data-greseala]')).toContainText('trece de două diametre ale frezei');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  // Cu freza Ø30: în centru, cu ciocănire.
  await rand.locator('[data-camp="diametru"]').fill('30');
  let descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  let text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  expect(text).not.toMatch(/\bG(73|8[1-9])\b/);
  // Pe hârtie: 10 mm cu pasul 3 = 4 pași de 2,5; după pasul 1 și 3, retragerea parțială (+1 mm); după pasul 2, ieșirea.
  const z = zuri(text).filter((p) => p.z < 5 || p.g === 0);
  const jos = z.flatMap((p, k) => (p.g === 1 ? [k] : []));
  expect(jos.map((k) => z[k]!.z)).toEqual([-2.5, -5, -7.5, -10]);
  expect(z[jos[1]! - 1]!.z).toBe(-1.5);
  expect(z.slice(jos[1]!, jos[2]!).map((p) => p.z)).toEqual([-5, 5, -4.5]);
  expect(z[jos[3]! - 1]!.z).toBe(-6.5);
  expect(gresite(text, 15, 30, 10)).toBe(0);
  // Cu freza Ø16: în elice pe perete.
  await rand.locator('[data-camp="diametru"]').fill('16');
  descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  expect(text).toMatch(/^G3 [^\n]*Z-/m);
  expect(text).not.toMatch(/^G2 /m);
  expect(gresite(text, 15, 16, 10)).toBe(0);
  // Operația a intrat în proiect: în panou și la redeschidere.
  await page.getByRole('button', { name: 'Închide' }).click();
  const panou = page.locator('[data-panou="proprietati"]');
  if ((await panou.getAttribute('data-deschis')) !== 'true') await page.locator('[data-actiune="vedere.proprietati"]').first().click();
  await expect(panou).toContainText('găurire');
  await expect(panou).toContainText('Iese la fiecare al … pas');
  // Arborele proiectului numește felul, nu „Profil interior” (pasul scris în dialog: 3).
  const comuta = page.locator('button[data-comuta]').first();
  if ((await comuta.getAttribute('aria-expanded')) !== 'true') await comuta.click();
  await expect(page.locator('[data-nod="operatie"]')).toHaveText(['Găurire pe 1 cerc: 10 mm în pași de 3 mm, T1 Ø16']);
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-fisa="op"][data-operatie="e1/e1"]').locator('input[data-camp="latura"]:checked')).toHaveValue('gaurire');
  // Pe elice (Ø16), ieșirea din gaură nu se aplică: câmpul lipsește; cu freza cât cercul, revine cu valoarea ținută.
  await expect(page.locator('[data-camp="retragere"]')).toHaveCount(0);
  await page.locator('[data-fisa="op"][data-operatie="e1/e1"]').locator('[data-camp="diametru"]').fill('30');
  await expect(page.locator('[data-camp="retragere"]')).toHaveValue('2');
});

test('găurirea se oferă doar pe un rând numai cu cercuri: dreptunghiul n-o are', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const latura = page.locator('[data-fisa="op"][data-operatie="e1/e1"]').locator('[data-alegere="latura"]');
  await expect(latura).toBeVisible();
  // Pe un rând fără cercuri, găurirea stă pe cartonaș, oprită, cu motivul (ADR 0290, 28.8↑b-3).
  const optiuni = await latura.locator('input:enabled').evaluateAll((o) => o.map((x) => (x as HTMLInputElement).value));
  expect(optiuni).toContain('buzunar');
  expect(optiuni).not.toContain('gaurire');
  await expect(latura.locator('[data-card]').filter({ has: page.locator('input[value="gaurire"]') })).toContainText('doar pe cercuri');
});

/**
 * Găurirea cu burghiul (ADR 0309 §1, felia 17.C↑a): pe rândul găuririi, freza în V merge ca burghiu de la 100°; mai ascuțită,
 * exportul se oprește, cu motivul. Cu un burghiu, un cerc mai mare decât el e refuzat lângă freză (un burghiu nu merge în
 * elice). Burghiul Ø30 de 118° pe cercul de Ø30, 10 mm la vârf: ciocănirea în centru (eticheta spune burghiul), iar pe
 * oracolul simulării, conul la fund, z(q) = −10 + q / tan 59°, nimic în afară.
 */
test('găurirea cu burghiul: V-ul de la 100°, cercul mai mare refuzat, conul la fund pe oracolul simulării', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"][data-operatie="e1/e1"]');
  await rand.locator('input[data-camp="latura"][value="gaurire"]').check();
  await rand.locator('[data-camp="adancime"]').fill('10');
  await rand.locator('[data-camp="pas"]').fill('3');
  await rand.locator('[data-camp="diametru"]').fill('30');
  await rand.locator('[data-camp="forma-scula"]').selectOption('v');
  const unghi = rand.locator('[data-camp="unghi-v"]');
  // V90: nu e un burghiu.
  await unghi.fill('90');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await expect(page.getByTestId('export-invalid')).toContainText('La găurire merge doar ca burghiu, cu vârful de cel puțin 100°.');
  // Burghiul de 118°, mai mic decât cercul: refuzat lângă freză, nu în elice.
  await unghi.fill('118');
  await rand.locator('[data-camp="diametru"]').fill('20');
  await expect(rand.locator('[data-grup="freza"] [data-greseala]')).toContainText('Cercul de Ø30 e mai mare decât burghiul (Ø20)');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  // Cât cercul: în centru.
  await rand.locator('[data-camp="diametru"]').fill('30');
  await expect(page.locator('[data-buton="exporta"]')).toBeEnabled();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  expect(text).toMatch(/g.?urire cu burghiul, 10 mm/);
  expect(text).not.toMatch(/\bG[23]\b/);
  const R = 15, tg = Math.tan((59 * Math.PI) / 180);
  const g = { x0: 70 - R - 5, y0: 50 - R - 5, latime: 2 * R + 10, inaltime: 2 * R + 10, celula: 0.25 };
  const o = judeca(text, g, { tip: 'v', diametru: 30, unghi: 118 });
  let rele = 0, prima = '';
  for (let j = 0; j < o.ny; j++) {
    for (let i = 0; i < o.nx; i++) {
      const x = g.x0 + (i + 0.5) * g.celula, y = g.y0 + (j + 0.5) * g.celula, q = Math.hypot(x - 70, y - 50);
      if (Math.abs(q - R) < 0.05) continue;
      const asteptat = q < R ? -10 + q / tg : 0, z = o.z[j * o.nx + i] ?? Number.NaN;
      if (Math.abs(z - asteptat) > 1e-3) { rele++; if (!prima) prima = `(${x}, ${y}): ${z} în loc de ${asteptat}`; }
    }
  }
  expect(rele, prima).toBe(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
