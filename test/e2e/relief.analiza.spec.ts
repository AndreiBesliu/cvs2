import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { importaRelief, rolFinisare } from './ajutor-relief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { UNGHI_V_IMPLICIT } from '../../src/model/document.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { CULOARE_PESTE, OPRIRI_INALTIMI, OPRIRI_PANTE, culoarePaleta } from '../../src/relief/analiza.ts';
import { lumina } from '../../src/relief/umbrire.ts';

/**
 * Analiza reliefului, în aplicația construită (ADR 0325 §6, felia 19.1↑i-1), pe relieful de probă al importului (160 × 80 mm,
 * 64 × 32 de celule de 2,5 mm: în stânga Z = 5, în dreapta 0). Pe hârtie: singurele pante sunt cele două coloane ale treptei,
 * (0 − 5) / (2 · 2,5) = −1, deci 45°; aria plină 160 · 80 = 12 800 mm²; cu pragul 40°, cele două coloane trec: 2 · 32 · 2,5² =
 * 400 mm² (3,1 %). Pe planșă: culorile înălțimii (stânga = vârful scării, dreapta = baza, înmulțite cu lumina unui plan), pantele
 * (planul = 0°, treapta roșie peste prag). Pragul după freza finisării: fără finisare, nimic; cu freza V, 90° − α / 2. Vederea
 * rămâne după reîncărcare; un prag scris în afara (0°, 90°) se spune lângă câmp și nu se primește.
 */

test.use({ locale: 'ro-RO' });

/** Culoarea medie a pânzei într-un pătrat de 5 × 5 pixeli fizici în jurul punctului (x, y) al foii (mm). */
async function culoareLa(page: Page, x: number, y: number): Promise<number[]> {
  return page.evaluate(([x, y]) => {
    const p = document.querySelector<HTMLCanvasElement>('[data-testid="panza"]');
    if (!p) throw new Error('fără pânză');
    const scara = Number(p.dataset.scara), tx = Number(p.dataset.tx), ty = Number(p.dataset.ty), dpr = Number(p.dataset.dpr);
    const c = document.createElement('canvas');
    c.width = p.width;
    c.height = p.height;
    const g = c.getContext('2d');
    if (!g) throw new Error('fără context 2d');
    g.drawImage(p, 0, 0);
    const d = g.getImageData(Math.floor((x * scara + tx) * dpr) - 2, Math.floor((ty - y * scara) * dpr) - 2, 5, 5).data;
    const s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] = (s[k] ?? 0) + (d[i + k] ?? 0);
    return s.map((v) => Math.round(v / (d.length / 4)));
  }, [x, y] as const);
}

/** Punctul (u, v) al reliefului (mm, din colțul lui stânga-jos), pe foaie. */
async function peFoaie(page: Page): Promise<(u: number, v: number) => { readonly x: number; readonly y: number }> {
  const d = incarca(JSON.parse(await documentSalvat(page, 1)));
  if (!d.ok) throw new Error(d.motiv);
  const el = elementeFoaie(d.doc, 0).find((e) => e.forma.tip === 'relief');
  if (!el) throw new Error('relieful');
  const M = el.matrice;
  return (u, v) => ({ x: M.a * u + M.c * v + M.e, y: M.b * u + M.d * v + M.f });
}

const rgb = (c: readonly number[], l = 1): number[] => c.map((x) => Math.round(255 * x * l));

test('hărțile pe planșă, scara, numerele, pragul scris și cel al frezei V; vederea rămâne după reîncărcare', async ({ page }) => {
  // Multe hărți calculate în worker, o reîncărcare și finisarea: singură ~8–25 s, pe un runner încărcat mai mult decât limita
  // de 30 s a testului (așteptările ei au deja 30 s).
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page, 160);
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  const an = page.getByTestId('prop-relief-analiza'), harta = an.locator('[data-camp="relief-harta"]');
  await expect(harta).toHaveValue('umbrit');
  await expect(page.getByTestId('relief-analiza-panta')).toHaveText('45,0°', { timeout: 30_000 });
  await expect(page.getByTestId('relief-analiza-aria')).toHaveText('12.800,00 mm²');
  await expect(page.getByTestId('relief-analiza-peste')).toHaveCount(0);
  const p = await peFoaie(page), stanga = p(40, 40), dreapta = p(120, 40), treapta = p(80, 40);
  const plan = lumina(0, 0);

  // Culorile înălțimii: stânga, vârful scării; dreapta, baza; amândouă plane, cu lumina unui plan. Scara: 0,00 – 5,00 mm.
  await harta.selectOption('inaltimi');
  await expect(page.getByTestId('relief-scara')).toHaveAttribute('data-harta', 'inaltimi');
  await expect(page.getByTestId('relief-scara-jos')).toHaveText('0,00 mm');
  await expect(page.getByTestId('relief-scara-sus')).toHaveText('5,00 mm');
  await expect.poll(() => culoareLa(page, stanga.x, stanga.y)).toEqual(rgb(OPRIRI_INALTIMI[OPRIRI_INALTIMI.length - 1]!, plan));
  await expect.poll(() => culoareLa(page, dreapta.x, dreapta.y)).toEqual(rgb(OPRIRI_INALTIMI[0]!, plan));

  // Pantele: fără finisare, pragul „după freza finisării” nu marchează nimic; planul e culoarea de la 0°.
  await harta.selectOption('pante');
  await expect(an.locator('[data-camp="relief-prag-fel"]')).toHaveValue('freza');
  await expect(page.getByTestId('relief-prag-freza')).toContainText('urmează orice pantă');
  await expect.poll(() => culoareLa(page, dreapta.x, dreapta.y)).toEqual(rgb(OPRIRI_PANTE[0]!));
  await expect.poll(() => culoareLa(page, stanga.x, stanga.y)).toEqual(rgb(OPRIRI_PANTE[0]!));
  await expect(page.getByTestId('relief-analiza-peste')).toHaveCount(0);

  // Pragul scris, 40°: treapta (45°) trece, roșie; aria ei, pe hârtie. Unul în afara (0°, 90°) nu se primește.
  await an.locator('[data-camp="relief-prag-fel"]').selectOption('scris');
  const camp = an.locator('[data-camp="relief-prag"]');
  await camp.fill('40');
  await expect(page.getByTestId('relief-scara-peste')).toHaveText('peste 40,0°');
  await expect(page.getByTestId('relief-analiza-peste')).toHaveText('400,00 mm² (3,1 %)', { timeout: 30_000 });
  await expect.poll(() => culoareLa(page, treapta.x, treapta.y)).toEqual(rgb(CULOARE_PESTE));
  await expect.poll(() => culoareLa(page, dreapta.x, dreapta.y)).toEqual(rgb(OPRIRI_PANTE[0]!));
  await camp.fill('95');
  await expect(page.getByTestId('relief-prag-motiv')).toBeVisible();
  await expect(page.getByTestId('relief-scara-peste')).toHaveText('peste 40,0°');
  // Un prag fracționar, cu virgula: după reîncărcare, câmpul îl arată tot cu virgulă (felia 28.1↑v-5).
  await camp.fill('47,5');
  await expect(page.getByTestId('relief-prag-motiv')).toHaveCount(0);
  await expect(page.getByTestId('relief-analiza-peste')).toHaveText('0,00 mm² (0,0 %)', { timeout: 30_000 });
  // 45° sub 47,5°: treapta, culoarea pantei de 45° (la mijlocul paletei: între a doua și a treia oprire).
  await expect.poll(() => culoareLa(page, treapta.x, treapta.y)).toEqual(rgb(culoarePaleta(OPRIRI_PANTE, 0.5)));

  // Vederea e a browserului: după reîncărcare, tot pantele cu 47,5°.
  await page.reload();
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await expect(page.getByTestId('prop-relief-analiza').locator('[data-camp="relief-harta"]')).toHaveValue('pante');
  await expect(page.getByTestId('prop-relief-analiza').locator('[data-camp="relief-prag"]')).toHaveValue('47,5');

  // Pragul după freza finisării: cu o freză V, 90° − α / 2.
  await page.getByTestId('prop-relief-analiza').locator('[data-camp="relief-prag-fel"]').selectOption('freza');
  await rolFinisare(page);
  await page.locator('[data-camp="fin-forma"]').selectOption('v');
  await expect(page.getByTestId('relief-prag-freza')).toHaveText(`Freza V a finisării urmează pantele până la ${(90 - UNGHI_V_IMPLICIT / 2).toFixed(1).replace('.', ',')}°: ce trece de ele e roșu.`);
  await expect(page.getByTestId('relief-analiza-peste')).toHaveText('0,00 mm² (0,0 %)', { timeout: 30_000 });
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

/** Culoarea (RGB) pixelului vederii 3D de sub punctul (x, y, z) al lumii, în mm, după matricea ultimului cadru. */
async function culoare3d(page: Page, x: number, y: number, z: number): Promise<number[]> {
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
    return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0];
  }, [x, y, z] as const);
}

/** Cele trei componente, fiecare la cel mult 4 de cea așteptată (rotunjirea plăcii video, netezirea muchiilor). */
const aproape = (a: readonly number[], b: readonly number[]): boolean => a.every((x, k) => Math.abs(x - b[k]!) <= 4);

test('în vederea 3D, modelul ia aceeași hartă: înălțimile între fund și vârf, pantele cu pragul reliefului', async ({ page }) => {
  // Vederea 3D (bucata ei, modelul din dale): așteptarea ei are deja 30 s, deci limita de 30 s a testului ar tăia-o pe un runner
  // încărcat.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page, 160);
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  const p = await peFoaie(page), sus = p(40, 40), jos = p(120, 40), harta = page.getByTestId('prop-relief-analiza').locator('[data-camp="relief-harta"]');
  await harta.selectOption('inaltimi');
  await page.locator('[data-editare="vedere-3d"]').click();
  const p3 = page.getByTestId('panza-3d');
  await expect(p3).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(p3).toHaveAttribute('data-harta', 'inaltimi');
  // Lumina vederii 3D pe o față plană: 0,4 + 0,6 · (n · l), cu l = (−0,35, −0,55, 0,76) normat.
  const plan = 0.4 + 0.6 * (0.76 / Math.hypot(0.35, 0.55, 0.76)), cu = (c: readonly number[]) => c.map((x) => Math.round(255 * x * plan));
  // Vârful (Z = 0, la fața plăcii) are culoarea de sus a scării; fundul (5 mm mai jos), pe cea de jos.
  await expect.poll(() => culoare3d(page, sus.x, sus.y, 0).then((c) => aproape(c, cu(OPRIRI_INALTIMI[OPRIRI_INALTIMI.length - 1]!)))).toBe(true);
  await expect.poll(() => culoare3d(page, jos.x, jos.y, -5).then((c) => aproape(c, cu(OPRIRI_INALTIMI[0]!)))).toBe(true);
  // Pantele: planurile, culoarea de la 0°; pragul: fără finisare, niciunul; scris, cel scris.
  await harta.selectOption('pante');
  await expect(p3).toHaveAttribute('data-harta', 'pante');
  await expect(p3).toHaveAttribute('data-prag', '[null]');
  await expect.poll(() => culoare3d(page, sus.x, sus.y, 0).then((c) => aproape(c, cu(OPRIRI_PANTE[0]!)))).toBe(true);
  await expect.poll(() => culoare3d(page, jos.x, jos.y, -5).then((c) => aproape(c, cu(OPRIRI_PANTE[0]!)))).toBe(true);
  const an = page.getByTestId('prop-relief-analiza');
  await an.locator('[data-camp="relief-prag-fel"]').selectOption('scris');
  await an.locator('[data-camp="relief-prag"]').fill('40');
  await expect(p3).toHaveAttribute('data-prag', '[40]');
  // Înapoi la umbrire: modelul, cu culorile de dinainte (fără hartă).
  await harta.selectOption('umbrit');
  await expect(p3).toHaveAttribute('data-harta', 'umbrit');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
