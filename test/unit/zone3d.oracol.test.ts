/**
 * Proba oracolului zonelor 3D (felia 20.1↑f-1, ADR 0350 §6), înaintea CAM-ului: pe hârtie, fără cod din `src/`.
 * - Distanța cu semn la dreptunghi (și rotit), la poligoane par-impar (cu gaură) și la conturul celulelor lărgit.
 * - Locul permis al centrului frezei, pentru cele trei reguli ale marginii, la granițe exacte.
 * - Judecata unui traseu: tăierile afară, prinse cu locul și cu cât; mutările în aer și rapidele, nejudecate.
 * - Nivelul din jur și acoperirea, cu controalele negative (un punct afară cu 0,01 mm, un vârf sub nivel, o coloană lăsată).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  acoperireZona, colturiDreptunghiO, distantaZonaO, judecaNivelul, judecaZona, permisO, type LemnZ, type PasZ, type ZonaHartie,
} from '../oracles/zone3d.ts';

const aproape = (a: number, b: number, e = 1e-9): void => assert.ok(Math.abs(a - b) <= e, `${a} față de ${b}`);
const DR: ZonaHartie = { fel: 'dreptunghi', x: 0, y: 0, w: 10, h: 6, unghi: 0 };

test('dreptunghiul: distanța cu semn pe hârtie, și rotit cu 90°', () => {
  aproape(distantaZonaO(DR, 5, 3), -3);
  aproape(distantaZonaO(DR, 12, 3), 2);
  aproape(distantaZonaO(DR, 13, 10), 5);
  aproape(distantaZonaO(DR, 1, 0.5), -0.5);
  const R90: ZonaHartie = { fel: 'dreptunghi', x: 0, y: 0, w: 10, h: 6, unghi: 90 };
  const c = colturiDreptunghiO(R90);
  aproape(c[2]!.x, -6); aproape(c[2]!.y, 10);
  aproape(distantaZonaO(R90, -3, 5), -3);
  aproape(distantaZonaO(R90, 2, 5), 2);
});

test('vectori par-impar: gaura sare, insula din gaură taie din nou', () => {
  const p = (x0: number, y0: number, x1: number, y1: number) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  const Z: ZonaHartie = { fel: 'vectori', poligoane: [p(0, 0, 10, 10), p(3, 3, 7, 7)] };
  aproape(distantaZonaO(Z, 5, 5), 2);
  aproape(distantaZonaO(Z, 1, 5), -1);
  aproape(distantaZonaO(Z, 2, 5), -1);
  aproape(distantaZonaO(Z, 11, 5), 1);
  const I: ZonaHartie = { fel: 'vectori', poligoane: [p(0, 0, 10, 10), p(3, 3, 7, 7), p(4, 4, 6, 6)] };
  aproape(distantaZonaO(I, 5, 5), -1);
});

test('conturul: celulele lărgite cu d; afară, distanța e exactă', () => {
  const Z: ZonaHartie = { fel: 'contur', celule: [{ x: 1, y: 1 }, { x: 3, y: 1 }], c: 2, unghi: 0, d: 0.5 };
  aproape(distantaZonaO(Z, 2, 2.5), 0);
  aproape(distantaZonaO(Z, 6, 1), 1.5);
  aproape(distantaZonaO(Z, 5, 3), Math.hypot(1, 1) - 0.5);
  // Rotite cu 90°, aceleași celule pătrate: aceeași distanță.
  aproape(distantaZonaO({ ...Z, unghi: 90 }, 6, 1), 1.5);
  // Rotite cu 45°: colțul celulei (3, 1) e la √2 de centru, pe axa x.
  aproape(distantaZonaO({ ...Z, celule: [{ x: 3, y: 1 }], unghi: 45 }, 6, 1), 3 - Math.SQRT2 - 0.5);
});

test('locul permis al centrului frezei, R = 1, la cele trei reguli', () => {
  assert.equal(permisO(DR, 'inauntru', 1, 0.5, 3), false);
  assert.equal(permisO(DR, 'inauntru', 1, 1, 3), true);
  assert.equal(permisO(DR, 'centru', 1, 0.5, 3), true);
  assert.equal(permisO(DR, 'centru', 1, -0.01, 3), false);
  assert.equal(permisO(DR, 'trece', 1, 10.8, 3), true);
  assert.equal(permisO(DR, 'trece', 1, 11.01, 3), false);
  assert.equal(permisO({ fel: 'tot' }, 'inauntru', 1, 1e6, -1e6), true);
  // Conturul, cu discul frezei în zona lărgită: la (2, 1.5), sus atinge exact y = 2.5 (la 0,5 de celule).
  const Z: ZonaHartie = { fel: 'contur', celule: [{ x: 1, y: 1 }, { x: 3, y: 1 }], c: 2, unghi: 0, d: 0.5 };
  assert.equal(permisO(Z, 'inauntru', 1, 2, 1), true);
  assert.equal(permisO(Z, 'inauntru', 1, 2, 1.5), true);
  assert.equal(permisO(Z, 'inauntru', 1, 2, 1.6), false);
  assert.equal(permisO(Z, 'centru', 1, 2, 2.5), true);
  assert.equal(permisO(Z, 'trece', 1, 2, 3.5), true);
  assert.equal(permisO(Z, 'trece', 1, 2, 3.6), false);
});

const linie = (x0: number, x1: number, y: number, z: number, n = 40): PasZ[] => {
  const out: PasZ[] = [{ x: x0, y, z: 5, rapida: true }, { x: x0, y, z, rapida: false }];
  for (let i = 1; i <= n; i++) out.push({ x: x0 + ((x1 - x0) * i) / n, y, z, rapida: false });
  out.push({ x: x1, y, z: 5, rapida: false });
  return out;
};

test('judecata: o linie peste tot dreptunghiul iese afară la „înăuntru”; tăiată la [1, 9], nimic', () => {
  const peste = judecaZona(linie(-5, 15, 3, -1), DR, 'inauntru', 1);
  assert.ok(peste.length > 0);
  assert.ok(peste.every((p) => p.x < 1 + 1e-9 || p.x > 9 - 1e-9));
  aproape(Math.max(...peste.map((p) => p.cu)), 6, 1e-9);
  assert.deepEqual(judecaZona(linie(1, 9, 3, -1), DR, 'inauntru', 1), []);
  // Control: 0,01 mm peste capăt e prins, cu 0,01.
  const r = judecaZona(linie(1, 9.01, 3, -1), DR, 'inauntru', 1);
  assert.equal(r.length, 1);
  aproape(r[0]!.cu, 0.01, 1e-9);
  // Mutările în aer (vârful la fața plăcii sau sus) și rapidele nu se judecă.
  assert.deepEqual(judecaZona(linie(-5, 15, 3, 0), DR, 'inauntru', 1), []);
  assert.deepEqual(judecaZona([{ x: -5, y: 3, z: -1, rapida: true }, { x: 20, y: 3, z: -1, rapida: true }], DR, 'inauntru', 1), []);
  // Aceeași mutare, ca tăiere, e prinsă.
  assert.ok(judecaZona([{ x: -5, y: 3, z: -1, rapida: true }, { x: 20, y: 3, z: -1, rapida: false }], DR, 'inauntru', 1).length > 0);
  // La „trece cu raza”, aceeași linie de la −1 la 11 trece; de la −1,1 nu.
  assert.deepEqual(judecaZona(linie(-1, 11, 3, -1), DR, 'trece', 1), []);
  assert.equal(judecaZona(linie(-1.1, 11, 3, -1), DR, 'trece', 1).length > 0, true);
});

test('nivelul din jur: un vârf sub nivel, deasupra golului, e prins cu cât; la nivelul lui, nimic', () => {
  const gol = (x: number): boolean => x < 2;
  const r = judecaNivelul(linie(0, 4, 3, -3), gol, -2);
  assert.ok(r !== null);
  aproape(r.cu, 1);
  assert.ok(r.x < 2);
  assert.equal(judecaNivelul(linie(0, 4, 3, -3), gol, -3), null);
  // Deasupra modelului (x ≥ 2), adâncimea nu e a nivelului.
  assert.equal(judecaNivelul(linie(2, 4, 3, -9), gol, 0), null);
});

test('acoperirea: o coloană lăsată înăuntru e prinsă; una afară nu se judecă', () => {
  const n = 40, p = 0.5;
  const H0 = new Float64Array(n * n).fill(-1), H1 = Float64Array.from(H0);
  const lemn = (H: Float64Array): LemnZ => ({ x0: -5, y0: -5, p, nx: n, ny: n, H });
  // Coloana (i, j) = (20, 16): centrul (5.25, 3.25), în mijlocul dreptunghiului.
  H1[16 * n + 20] = -0.7;
  const a = acoperireZona(lemn(H1), lemn(H0), DR, 'inauntru', 1, p);
  assert.ok(a.coloane > 0);
  aproape(a.maxPlus, 0.3);
  aproape(a.unde!.x, 5.25); aproape(a.unde!.y, 3.25);
  // Afară (−4.75, −4.75): nu intră în judecată.
  const H2 = Float64Array.from(H0); H2[0] = 0;
  const b = acoperireZona(lemn(H2), lemn(H0), DR, 'inauntru', 1, p);
  aproape(b.maxPlus, 0);
  // Coloanele judecate stau toate la cel puțin R + strâns + R de marginea dreptunghiului (discul frezei, permis cu totul).
  assert.ok(b.coloane < a.coloane + 1 && b.coloane > 0);
});
