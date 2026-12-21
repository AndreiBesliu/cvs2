import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { importaRelief } from './ajutor-relief.ts';

/**
 * Relieful ca STL sau OBJ, în aplicația construită (ADR 0296, felia 24.1↑b): relieful de 64 × 32 mm (stânga la 5 mm, dreapta
 * la 0), exportat din panou. Fișierul descărcat se citește aici, fără codul aplicației:
 *
 * - **STL închis** (implicit): numărul fețelor din antet e cel spus în panou, fiecare muchie e a exact două fețe cu sensuri
 *   opuse, volumul din teorema divergenței e pozitiv (normalele în afară), vârfurile stau în centrele celulelor (0,5 … 63,5 ×
 *   0,5 … 31,5 mm), baza la −2 mm (grosimea implicită sub planul zero), vârful reliefului la ~5 mm;
 * - **OBJ, doar suprafața:** fețele cu indicii lor, nimic sub planul zero; muchiile fără pereche stau toate pe perimetrul
 *   grilei de centre și îl acoperă întreg (o gaură înăuntru ar lăsa muchii libere în afara lui);
 * - **o toleranță greșită** se spune în panou și nu descarcă nimic.
 */

test.use({ locale: 'ro-RO' });

async function exporta(page: Page): Promise<{ readonly nume: string; readonly octeti: Buffer }> {
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('[data-buton="relief-plasa"]').click()]);
  return { nume: d.suggestedFilename(), octeti: readFileSync(await d.path()) };
}

type V = readonly [number, number, number];

/** Muchiile orientate ale fețelor (vârfurile, după poziție): fiecare o dată; cele care n-au pereche inversă. */
function muchiiLibere(fete: ReadonlyArray<readonly [V, V, V]>): Array<readonly [V, V]> {
  const cheie = (a: V, b: V): string => `${a.join(',')}>${b.join(',')}`, m = new Set<string>();
  for (const f of fete) {
    for (let e = 0; e < 3; e++) {
      const c = cheie(f[e]!, f[(e + 1) % 3]!);
      expect(m.has(c), `muchia ${c} e a două fețe în același sens`).toBe(false);
      m.add(c);
    }
  }
  const libere: Array<readonly [V, V]> = [];
  for (const f of fete) for (let e = 0; e < 3; e++) if (!m.has(cheie(f[(e + 1) % 3]!, f[e]!))) libere.push([f[e]!, f[(e + 1) % 3]!]);
  return libere;
}

test('relieful ca STL închis și ca OBJ deschis: fișierele citite înapoi; o toleranță greșită nu descarcă nimic', async ({ page }) => {
  await page.goto('/');
  await importaRelief(page);
  const plasa = page.getByTestId('prop-relief-plasa');
  await expect(plasa.getByTestId('relief-plasa-nota')).toContainText('Z = 0 la planul zero');
  await expect(plasa.locator('[data-camp="relief-plasa-fisier"]')).toHaveValue('stl');
  await expect(plasa.locator('[data-camp="relief-plasa-forma"]')).toHaveValue('inchisa');
  await expect(plasa.locator('[data-camp="relief-plasa-baza"]')).toHaveValue('2');
  await expect(plasa.locator('[data-camp="relief-plasa-toleranta"]')).toHaveValue('0,02');
  await expect(plasa.locator('[data-buton="relief-plasa"]')).toBeEnabled();

  // STL închis.
  const s = await exporta(page);
  expect(s.nume).toBe('jumatati.stl');
  const dv = new DataView(s.octeti.buffer, s.octeti.byteOffset, s.octeti.byteLength);
  expect(new TextDecoder().decode(s.octeti.subarray(0, 17))).toBe('cncvs2 relief, mm');
  const f = dv.getUint32(80, true);
  expect(s.octeti.byteLength).toBe(84 + 50 * f);
  const stare = plasa.getByTestId('relief-plasa-stare');
  await expect(stare).toHaveAttribute('data-stare', 'ok');
  await expect(stare).toContainText(`${new Intl.NumberFormat('ro-RO').format(f)} de triunghiuri`);
  const fete: Array<readonly [V, V, V]> = [];
  let vol = 0, zMin = Infinity, zMax = -Infinity, xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (let t = 0; t < f; t++) {
    const o = 84 + 50 * t, v = [0, 1, 2].map((q) => [0, 1, 2].map((k) => dv.getFloat32(o + 12 + 12 * q + 4 * k, true)) as unknown as V);
    const [a, b, c] = v as [V, V, V];
    fete.push([a, b, c]);
    vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    for (const p of v) {
      zMin = Math.min(zMin, p[2]); zMax = Math.max(zMax, p[2]);
      xMin = Math.min(xMin, p[0]); xMax = Math.max(xMax, p[0]); yMin = Math.min(yMin, p[1]); yMax = Math.max(yMax, p[1]);
    }
  }
  expect(muchiiLibere(fete)).toHaveLength(0);
  expect([xMin, xMax, yMin, yMax, zMin]).toEqual([0.5, 63.5, 0.5, 31.5, -2]);
  expect(Math.abs(zMax - 5)).toBeLessThan(1e-3);
  // Cel puțin baza (63 × 31 × 2), cel mult baza plus tot relieful la 5 mm.
  expect(vol).toBeGreaterThan(63 * 31 * 2);
  expect(vol).toBeLessThan(63 * 31 * 7);

  // OBJ, doar suprafața.
  await plasa.locator('[data-camp="relief-plasa-fisier"]').selectOption('obj');
  await plasa.locator('[data-camp="relief-plasa-forma"]').selectOption('deschisa');
  await expect(plasa.locator('[data-camp="relief-plasa-baza"]')).toHaveCount(0);
  const o = await exporta(page);
  expect(o.nume).toBe('jumatati.obj');
  const linii = new TextDecoder().decode(o.octeti).split('\n').filter((l) => l !== '');
  expect(linii[0]).toBe('# cncvs2 relief, mm');
  const v = linii.filter((l) => l.startsWith('v ')).map((l) => l.slice(2).split(' ').map(Number) as unknown as V);
  const fo = linii.filter((l) => l.startsWith('f ')).map((l) => l.slice(2).split(' ').map((x) => v[Number(x) - 1]!) as unknown as readonly [V, V, V]);
  await expect(stare).toHaveAttribute('data-stare', 'ok');
  await expect(stare).toContainText(`${new Intl.NumberFormat('ro-RO').format(fo.length)} de triunghiuri`);
  expect(Math.min(...v.map((p) => p[2]))).toBeGreaterThanOrEqual(0);
  // Muchiile fără pereche sunt exact perimetrul grilei de centre (0,5 … 63,5 × 0,5 … 31,5): fiecare pe o latură a lui, iar
  // împreună cât el. O gaură înăuntru (sau lângă margine) ar lăsa muchii libere în afara laturilor.
  const libere = muchiiLibere(fo);
  const peLatura = (a: V, b: V): boolean =>
    (a[0] === 0.5 && b[0] === 0.5) || (a[0] === 63.5 && b[0] === 63.5) || (a[1] === 0.5 && b[1] === 0.5) || (a[1] === 31.5 && b[1] === 31.5);
  expect(libere.filter(([a, b]) => !peLatura(a, b))).toEqual([]);
  expect(libere.reduce((l, [a, b]) => l + Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), 0)).toBe(2 * (63 + 31));

  // O toleranță greșită: spusă, fără nicio descărcare.
  let descarcari = 0;
  page.on('download', () => { descarcari++; });
  await plasa.locator('[data-camp="relief-plasa-toleranta"]').fill('-1');
  await plasa.locator('[data-buton="relief-plasa"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'toleranta');
  await expect(stare).toHaveText('Toleranța trebuie să fie un număr, cel puțin 0.');
  expect(descarcari).toBe(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
