/**
 * „Prea îngust pentru freză” (ADR 0393 §1, §3, felia 21.B↑b): restul lăsat de freza finisării coborâtă peste tot (deschiderea
 * câmpului cu silueta ei), pe grila de lucru.
 *
 * Valorile pe hârtie (fanta cu freza plată, colțul perete–fund cu bila, valea în V cu V-ul, canelura semirotundă cu bila), grila
 * de lucru și reducerea, apoi oracolul independent (`test/oracles/neajuns.ts`, forța brută după definiție) pe grile la întâmplare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELULE_LUCRU, CELULE_PE_RAZA, factorLucru, PRAG_NEAJUNS, reduceMaxim, rest, restBanda, silueta } from '../../src/cam/neajuns.ts';
import { urcare, type FrezaFinisare } from '../../src/cam/reliefFinisare.ts';
import { restO, urcareO, type FrezaO } from '../oracles/neajuns.ts';

const FREZE = (R: number): FrezaFinisare[] => [
  { fel: 'plata', raza: R }, { fel: 'bila', raza: R }, { fel: 'v', raza: R, unghi: 90, varf: 0 }, { fel: 'v', raza: R, unghi: 60, varf: R / 3 },
  { fel: 'toroidala', raza: R, colt: R / 2 },
];

/** Un câmp nx × ny din f(i, j). */
function camp(nx: number, ny: number, f: (i: number, j: number) => number): Float64Array {
  const z = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = f(i, j);
  return z;
}

test('prea îngust: pe un câmp plat, nimic, cu orice freză', () => {
  const z = camp(20, 15, () => 3);
  for (const f of FREZE(3.2)) for (const v of rest(z, 20, 15, 1, f)) assert.equal(v, 0, f.fel);
});

test('prea îngust: fanta de 4 celule cu freza plată: Ø 3 încape (nimic), Ø 5 nu (tot fundul, cât adâncimea)', () => {
  const nx = 24, ny = 12, z = camp(nx, ny, (i) => (i >= 10 && i < 14 ? 0 : 10));
  const incape = rest(z, nx, ny, 1, { fel: 'plata', raza: 1.5 });
  for (const v of incape) assert.equal(v, 0);
  const prea = rest(z, nx, ny, 1, { fel: 'plata', raza: 2.5 });
  // Pe rândurile din mijloc; la capetele grilei fanta e deschisă (în afara grilei nu e nimic), deci freza intră din afară.
  for (let j = 3; j < ny - 3; j++) for (let i = 0; i < nx; i++) assert.equal(prea[j * nx + i], i >= 10 && i < 14 ? 10 : 0, `(${i}, ${j})`);
  assert.equal(prea[0 * nx + 11], 0, 'la capătul fantei, freza intră din afara grilei');
});

test('prea îngust: colțul perete–fund cu bila lasă racordarea R − √(R² − (k₀ − k)²) pe hârtie', () => {
  // Peretele (z = 10) pe coloanele 0–9, fundul (0) de la 10; bila R = 3,7 la celula 1: centrul ei stă cel mai aproape la coloana
  // 13 (distanța 4 > R față de coloana 9), deci pe fund, la k = i − 10 < 3, rămâne R − √(R² − (3 − k)²).
  const nx = 30, ny = 20, R = 3.7, z = camp(nx, ny, (i) => (i < 10 ? 10 : 0));
  const r = rest(z, nx, ny, 1, { fel: 'bila', raza: R });
  for (let j = 5; j < ny - 5; j++) {
    for (let i = 0; i < nx; i++) {
      const k = i - 10, hartie = k >= 0 && k < 3 ? R - Math.sqrt(R * R - (3 - k) ** 2) : 0;
      assert.ok(Math.abs(r[j * nx + i]! - hartie) < 1e-6, `(${i}, ${j}): ${r[j * nx + i]} ≠ ${hartie}`);
    }
  }
  assert.ok(Math.abs(r[10 * nx + 10]! - 1.5344) < 1e-4, 'la piciorul peretelui, ~1,53 mm');
});

test('prea îngust: valea în V mai abruptă decât V-ul lasă (s − k) · ⌊R/c⌋ · c în fund; una mai lină, nimic', () => {
  const nx = 31, ny = 14, R = 4.5;
  for (const [s, asteptat] of [[2, 4], [0.5, 0]] as const) {
    const z = camp(nx, ny, (i) => s * Math.abs(i - 15));
    const r = rest(z, nx, ny, 1, { fel: 'v', raza: R, unghi: 90, varf: 0 });
    for (let j = 5; j < ny - 5; j++) assert.ok(Math.abs(r[j * nx + 15]! - asteptat) < 1e-9, `s = ${s}: ${r[j * nx + 15]}`);
    if (s < 1) for (const v of r) assert.ok(v < 1e-9);
  }
});

test('prea îngust: canelura semirotundă de rază ρ: bila mai mare stă pe margini (ρ − R + √(R² − ρ²)), cea mai mică ajunge', () => {
  const c = 0.1, nx = 80, ny = 16, rho = 1.5, x0 = 4;
  const z = camp(nx, ny, (i) => { const x = (i + 0.5) * c - x0; return Math.abs(x) < rho ? 5 - Math.sqrt(rho * rho - x * x) : 5; });
  const mijloc = Math.floor(x0 / c);
  const mare = rest(z, nx, ny, c, { fel: 'bila', raza: 2.5 });
  const hartie = rho - 2.5 + Math.sqrt(2.5 * 2.5 - rho * rho);
  assert.ok(Math.abs(mare[8 * nx + mijloc]! - hartie) < 0.05, `bila mare: ${mare[8 * nx + mijloc]} față de ${hartie}`);
  const mica = rest(z, nx, ny, c, { fel: 'bila', raza: 1.2 });
  assert.ok(mica[8 * nx + mijloc]! < 0.02, `bila mică: ${mica[8 * nx + mijloc]}`);
});

test('prea îngust: grila de lucru (cel puțin R / 12 și cel mult ~1 M celule), pe hârtie', () => {
  assert.equal(CELULE_PE_RAZA, 12);
  assert.equal(CELULE_LUCRU, 1_000_000);
  assert.equal(factorLucru(4000, 4000, 0.05, 3), 5, 'R / 12 = 0,25 mm → q = 5; 800² încape');
  assert.equal(factorLucru(8000, 8000, 0.05, 0.5), 8, '64 M celule → q = 8 (1000²)');
  assert.equal(factorLucru(100, 100, 1, 0.5), 1, 'o freză mai mică decât celula: q = 1');
  assert.equal(factorLucru(1000, 1000, 1, 300), 25, 'R / 12 = 25');
  assert.equal(factorLucru(3, 1_000_001, 1, 0.5), 3, 'rădăcina dă 2, dar ⌈3/2⌉ · ⌈1 000 001/2⌉ = 1 000 002 trece de plafon');
});

test('prea îngust: reducerea ia maximul blocului; golul (NaN) e baza (0); blocurile de pe margine sunt parțiale', () => {
  const v = Float32Array.from([1, 2, 3, NaN, 5, 6, 7, 8, 9, NaN, NaN, NaN, -1, NaN, 4]);
  const r = reduceMaxim(v, 5, 3, 2);
  assert.deepEqual([r.nx, r.ny], [3, 2]);
  assert.deepEqual([...r.z], [7, 9, 5, 0, 0, 4]);
});

test('prea îngust: silueta pe grilă: deplasările cu |d| ≤ R și urcarea pe hârtie', () => {
  const s = silueta({ fel: 'bila', raza: 2 }, 1);
  assert.equal(s.di.length, 13, 'di² + dj² ≤ 4');
  for (let k = 0; k < s.di.length; k++) {
    const d = Math.hypot(s.di[k]!, s.dj[k]!);
    assert.ok(Math.abs(s.h[k]! - (2 - Math.sqrt(4 - d * d))) < 1e-12);
  }
  assert.equal(s.r, 2);
  assert.equal(PRAG_NEAJUNS, 0.05);
});

/** Un generator de numere deterministe (Mulberry32). */
function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('prea îngust: oracolul independent pe grile la întâmplare (trepte, pante, goluri), cu toate formele frezei', () => {
  let celule = 0, rest0 = 0;
  for (let caz = 0; caz < 30; caz++) {
    const r = aleator(500 + caz), nx = 10 + Math.floor(r() * 14), ny = 8 + Math.floor(r() * 12), c = 0.5 + r();
    const a = r() * 3, b = r() * 3, gaura = r() < 0.5;
    const z = camp(nx, ny, (i, j) => (gaura && (i * 7 + j * 3) % 11 === 0 ? NaN : Math.floor(r() * 4) * a + i * b * 0.3 + Math.sin(j) * a));
    const R = c * (0.6 + r() * 5);
    const f = FREZE(R)[caz % 5]!;
    const app = rest(z, nx, ny, c, f), o = restO(z, nx, ny, c, f as FrezaO);
    for (let k = 0; k < app.length; k++) {
      assert.ok(Math.abs(app[k]! - o[k]!) <= 1e-5 * Math.max(1, o[k]!), `cazul ${caz} (${f.fel}), celula ${k}: ${app[k]} ≠ ${o[k]}`);
      if (o[k]! > PRAG_NEAJUNS) rest0++;
    }
    celule += app.length;
  }
  assert.ok(celule > 3000 && rest0 > 300, `${celule} celule, ${rest0} peste prag`);
});

test('prea îngust: o bandă de rânduri e chiar rândurile ei din grila întreagă; silueta oracolului e cea a CAM-ului', () => {
  const nx = 26, ny = 22, z = camp(nx, ny, (i, j) => ((i * 5 + j * 3) % 7) * 0.8), f: FrezaFinisare = { fel: 'toroidala', raza: 2.6, colt: 1 };
  const tot = rest(z, nx, ny, 0.7, f), s = silueta(f, 0.7);
  for (const [j0, j1] of [[0, 5], [5, 13], [13, ny]] as const) {
    const b = restBanda(z, nx, ny, s, j0, j1);
    assert.deepEqual([...b], [...tot.subarray(j0 * nx, j1 * nx)], `banda ${j0}–${j1}`);
  }
  for (const g of FREZE(3)) for (const r of [0, 0.7, 1.5, 2.2, 3]) assert.ok(Math.abs(urcareO(g as FrezaO, r) - urcare(g, r)) < 1e-12, `${g.fel} la ${r}`);
});

test('prea îngust prin workerul CAM (cererea `neajuns`, pe benzi, cu mai multe freze): minimul resturilor, ca întregul', async () => {
  const { neajunsInBazin } = await import('../../src/jobs/bazinCam.ts');
  const nx = 30, ny = 18, c = 1, z = camp(nx, ny, (i) => (i < 10 ? 10 : i >= 14 && i < 17 ? 0 : 4));
  // Bila lasă racordarea la peretele din stânga, dar plata o ia; în fanta de 3 celule nu încape niciuna.
  const freze: FrezaFinisare[] = [{ fel: 'bila', raza: 3.7 }, { fel: 'plata', raza: 2 }];
  const a = rest(z, nx, ny, c, freze[0]!), b = rest(z, nx, ny, c, freze[1]!);
  const v = new Float32Array(nx * ny);
  for (let j0 = 0; j0 < ny; j0 += 5) {
    const j1 = Math.min(ny, j0 + 5), r = await neajunsInBazin({ z: z.slice(), nx, ny, celula: c, freze, j0, j1 });
    assert.equal(r.length, nx * (j1 - j0));
    v.set(r, j0 * nx);
  }
  for (let k = 0; k < v.length; k++) assert.equal(v[k], Math.min(a[k]!, b[k]!), `celula ${k}`);
  assert.equal(v[9 * nx + 10], 0, 'la piciorul peretelui, plata ajunge');
  assert.ok(a[9 * nx + 10]! > 1, 'bila singură, nu');
  // În mijlocul fantei, bila se sprijină pe marginile ei, la 2 celule: vârful la 4 − (R − √(R² − 4)), plata stă pe margini (4).
  assert.ok(Math.abs(v[9 * nx + 15]! - (4 - (3.7 - Math.sqrt(3.7 * 3.7 - 4)))) < 1e-5, `fanta rămâne: ${v[9 * nx + 15]}`);
});
