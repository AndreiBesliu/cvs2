import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { documentSalvat } from './ajutor-document.ts';
import { importaRelief, rolFinisare } from './ajutor-relief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { abatere, amestec, culoarePlansa } from './ajutor-panza.ts';
import { CULOARE_PESTE } from '../../src/relief/analiza.ts';
import { OPACITATE_INACCESIBIL } from '../../src/app/inaccesibilPlansa.ts';

/**
 * „Unde nu ajunge freza” pe un relief (ADR 0393 §6, răspunsul 5a, felia 21.B↑d), în Edge, cu WebGL2, pe relieful de probă al
 * importului (64 × 32 mm, celula de 1 mm: în stânga Z = 5, în dreapta 0), cu finisarea cu bila Ø6 (R = 3 < treapta de 5 mm).
 *
 * Pe hârtie: un relief n-are ascuns (o hartă de înălțimi), deci doar „prea îngust”, la piciorul treptei, pe partea de jos (din
 * dreapta): restul bilei la distanța x de perete e R − √(R² − (R − x)²), peste 0,05 mm cât x < R − √(R² − 2,95²) ≈ 2,45 mm. Grila
 * de lucru are celula de 1 mm (q = ⌈3 / 12⌉ = 1), deci banda are 2 sau 3 celule, pe 32 mm, mai puțin capetele (în afara grilei
 * freza poate ieși): aria între 2 · (32 − 2 · 3) = 52 și 3 · 32 = 96 mm². Partea de sus și restul podelei, nimic.
 */
test.use({ locale: 'ro-RO' });

const panza3d = (page: Page) => page.getByTestId('panza-3d');

/** Culoarea (RGB) pixelului de sub punctul (x, y, z) al lumii (mm), după matricea ultimului cadru (ca în `model3d.inaccesibil`). */
async function culoareLa(page: Page, x: number, y: number, z: number): Promise<readonly [number, number, number]> {
  return page.evaluate(([x, y, z]) => {
    const c = document.querySelector<HTMLCanvasElement>('[data-testid="panza-3d"]');
    if (!c?.dataset.pv) throw new Error('fără cadru');
    const m = c.dataset.pv.split(',').map(Number);
    const cx = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, cy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
    const cw = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    const px = Math.floor(((cx / cw + 1) / 2) * c.width), py = Math.floor(((1 - cy / cw) / 2) * c.height);
    const d = document.createElement('canvas');
    d.width = c.width;
    d.height = c.height;
    const g = d.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.drawImage(c, 0, 0);
    const p = g.getImageData(px, py, 1, 1).data;
    return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0] as const;
  }, [x, y, z] as const);
}

const rosu = (c: readonly [number, number, number]): boolean => c[0] > 2.5 * c[1] && c[0] > 1.5 * c[2];

/** Punctul (u, v) al reliefului (mm, din colțul lui stânga-jos), pe foaie. */
async function peFoaie(page: Page, rev: number): Promise<(u: number, v: number) => readonly [number, number]> {
  const d = incarca(JSON.parse(await documentSalvat(page, rev)));
  if (!d.ok) throw new Error(d.motiv);
  const el = elementeFoaie(d.doc, 0).find((e) => e.forma.tip === 'relief');
  if (!el) throw new Error('relieful');
  const M = el.matrice;
  return (u, v) => [M.a * u + M.c * v + M.e, M.b * u + M.d * v + M.f];
}

/** Programul foii, exportat (relieful stă în colțul foii, iar bila trece de marginea lui: cu confirmarea ieșirii), ca text. */
async function exporta(page: Page): Promise<string> {
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-buton="exporta"]').click();
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toBeVisible({ timeout: 30_000 });
  await iesire.getByRole('checkbox').check();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-buton="exporta"]')).toHaveCount(0);
  return text;
}

test('pe un relief cu finisare: piciorul treptei e roșu, restul nu; numerele, pe hârtie; programul, același; fără finisare, nimic', async ({ page }) => {
  // Importul, rolul, două exporturi, grila de lucru în workerul reliefului și restul în workerul CAM: ~15 s singură.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  const foaie = await peFoaie(page, 1);

  // Fără finisare: un relief n-are ce arăta, deci comutatorul lipsește.
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(p).toHaveAttribute('data-vedere', 'model');
  await expect(page.locator('[data-3d="inaccesibil"]')).toHaveCount(0);
  await p.focus();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('vedere-3d')).toHaveCount(0);

  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await rolFinisare(page);
  const inainte = await exporta(page);
  expect(inainte).toContain('finisarea reliefului');

  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  // Privit de sus, ca piciorul treptei să nu fie acoperit de partea înaltă.
  await p.focus();
  for (let k = 0; k < 4; k++) await page.keyboard.press('Shift+ArrowDown');
  const buton = page.locator('[data-3d="inaccesibil"]');
  await expect(buton).toHaveAttribute('aria-pressed', 'false');
  const [xp, yp] = foaie(33.5, 16), [xd, yd] = foaie(50, 16), [xs, ys] = foaie(15, 16);
  expect(rosu(await culoareLa(page, xp, yp, -5)), 'oprit, fără roșu').toBe(false);

  await buton.click();
  const cip = page.getByTestId('stare-3d-inacc');
  await expect(cip).toHaveAttribute('data-stare', 'gata', { timeout: 60_000 });
  await expect(cip).toHaveAttribute('data-aria-ascunsa', '0');
  await expect(cip).toHaveAttribute('data-aria-nejudecata', '0');
  await expect(cip).toHaveAttribute('data-freze', '1');
  await expect(cip).toHaveAttribute('data-pas', '1');
  await expect(cip).toHaveAttribute('data-masti-socotite', '1');
  const ingust = Number(await cip.getAttribute('data-aria-ingusta'));
  expect(ingust).toBeGreaterThanOrEqual(52);
  expect(ingust).toBeLessThanOrEqual(96);
  await expect(cip).toContainText(/Prea îngust pentru T\d+ · bilă Ø6: [\d,]+ mm²/);
  // Un relief n-are ascuns (felia 21.B↑e-2): banda nu-l pomenește.
  await expect(cip).not.toContainText('ascuns');
  await expect(p).toHaveAttribute('data-inaccesibil', '1');
  await expect.poll(async () => rosu(await culoareLa(page, xp, yp, -5)), { timeout: 10_000 }).toBe(true);
  expect(rosu(await culoareLa(page, xd, yd, -5)), 'podeaua departe de treaptă').toBe(false);
  expect(rosu(await culoareLa(page, xs, ys, 0)), 'partea înaltă').toBe(false);

  // Cu analiza pornită, programul e cel de dinainte.
  expect(await exporta(page)).toBe(inainte);
  await expect(page.locator('[data-3d="inaccesibil"]')).toHaveAttribute('aria-pressed', 'true');
});

test('pe planșă (felia 21.B↑e): comutatorul în panou doar cu o finisare; piciorul treptei, roșu peste relief; restul, neschimbat', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  const foaie = await peFoaie(page, 1);
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  const sectiune = page.getByTestId('prop-relief');
  await expect(sectiune).toBeVisible();
  // Fără finisare, relieful n-are ce arăta: comutatorul lipsește din panou.
  await expect(sectiune.locator('[data-camp="inaccesibil"]')).toHaveCount(0);
  await rolFinisare(page);
  const bifa = sectiune.locator('[data-camp="inaccesibil"]');
  await expect(bifa).toHaveCount(1);
  // Pe un relief, doar roșul (felia 21.B↑e-2): titlul bifei nu vorbește de violet și gri.
  await expect(bifa.locator('xpath=..')).toHaveAttribute('title',
    'Colorează ce rămâne netăiat pe relief: roșu, prea îngust pentru freza finisării. Același comutator ca pe banda vederii 3D.');
  const [xp, yp] = foaie(33.5, 16), [xd, yd] = foaie(50, 16), [xs, ys] = foaie(15, 16), [xa, ya] = foaie(70, 16);
  // Întâi imaginea umbrită a reliefului (partea înaltă, alta decât foaia de lângă el).
  await expect.poll(async () => abatere(await culoarePlansa(page, xs, ys), await culoarePlansa(page, xa, ya)), { timeout: 30_000 }).toBeGreaterThan(20);
  const subP = await culoarePlansa(page, xp, yp), subD = await culoarePlansa(page, xd, yd), subS = await culoarePlansa(page, xs, ys);

  await bifa.check();
  await expect.poll(async () => abatere(await culoarePlansa(page, xp, yp), amestec(CULOARE_PESTE, subP, OPACITATE_INACCESIBIL)), { timeout: 60_000 })
    .toBeLessThan(8);
  expect(abatere(await culoarePlansa(page, xd, yd), subD), 'podeaua departe de treaptă').toBeLessThan(4);
  expect(abatere(await culoarePlansa(page, xs, ys), subS), 'partea înaltă').toBeLessThan(4);

  await bifa.uncheck();
  await expect.poll(async () => abatere(await culoarePlansa(page, xp, yp), subP), { timeout: 10_000 }).toBeLessThan(4);
});

test('straturile reliefului lipsă (felia 21.B↑e-2): banda spune doar că lipsesc; titlul și grupul, ale reliefului (doar roșul)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await rolFinisare(page);
  await page.evaluate(() => new Promise<void>((ok, eroare) => {
    const r = indexedDB.deleteDatabase('cncvs2-relief');
    r.onsuccess = () => { ok(); };
    r.onerror = () => { eroare(r.error); };
  }));
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'lipsa', { timeout: 30_000 });
  const buton = page.locator('[data-3d="inaccesibil"]');
  // Pe un relief, doar roșul (ADR 0393 §4): titlul nu vorbește de violet și gri, iar grupul nu e al unui model 3D.
  await expect(buton).toHaveAttribute('title', 'Colorează pe relief ce rămâne netăiat: roșu, prea îngust pentru freza finisării');
  await expect(page.getByRole('group', { name: 'Analiza reliefului' })).toHaveCount(1);
  await buton.click();
  const cip = page.getByTestId('stare-3d-inacc');
  await expect(cip).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(cip).toHaveText('Straturile unui relief lipsesc din acest browser');
});
