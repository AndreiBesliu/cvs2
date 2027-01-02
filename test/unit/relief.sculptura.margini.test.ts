/**
 * Sculptura reliefului, felia 22.A↑-3 (recenzia lui 22.A↑-2): marginile regulii „primul câștigă” (ADR 0381 §1).
 * - **La marginea razei:** un segment cu distanța de la celulă în [R, R + 10⁻⁹) nu pune nimic, dar intră în lanț: altfel, pe
 *   întors, un segment cu distanța R − 10⁻¹⁵ ar lua celula pe care primul o lăsa neschimbată (cu căderea plată, Întinde o trage
 *   în sens opus). Cazurile recenzentului: direcții pitagoreice, cu celule exact la distanța R.
 * - **Punctele tușei mărginite** la grila reliefului plus 2R (22.A↑-4; înainte R): dincolo, rotunjirea distanțelor (~X · 2⁻⁵²)
 *   trece de pragul egalității și hotărăște din nou; workerul refuză un punct de dincolo, iar modul taie tușa la margine
 *   (`taietorTusa`, proba lui în `relief.sculptura.taiere.test.ts`).
 * - **Pragul de jos al egalității:** dus-întors = dus, bit cu bit, la x ≈ 6 000 … 9 500 mm (cade cu un prag de 10⁻¹³).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dale as numarDale } from '../../src/relief/grila.ts';
import { aplicaTusa, motivTusa, taietorTusa, type Cadere, type Pensula, type TusaDate } from '../../src/relief/sculptura.ts';
import { raspundeRelief } from '../../src/jobs/calculRelief.ts';
import { celMaiApropiatO } from '../oracles/sculptura.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
const pensula = (p: Partial<Pensula>): Pensula => ({ fel: 'intinde', raza: 6, taria: 1, inaltime: 1, cadere: 'plata', spre: 'dedesubt', ...p });

/** Dalele schimbate de tușă pe stratul cu valorile z(i, j) (Float32), fără grila întreagă în memorie. */
function daleTusa(g: G, z: (i: number, j: number) => number, d: TusaDate): ReadonlyMap<number, Float32Array> {
  const { tx } = numarDale(g.nx, g.ny);
  const strat = (k: number): Float32Array => {
    const ti = k % tx, tj = Math.floor(k / tx), o = new Float32Array(65_536).fill(NaN);
    for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) {
      const i = ti * 256 + a, j = tj * 256 + b;
      if (i < g.nx && j < g.ny) o[b * 256 + a] = Math.fround(z(i, j));
    }
    return o;
  };
  return aplicaTusa(g, d, { strat }).dale();
}

/** Celulele în care două rezultate diferă (golul egal cu golul). */
function diferente(a: ReadonlyMap<number, Float32Array>, b: ReadonlyMap<number, Float32Array>, vechi: (k: number, q: number) => number): number {
  let n = 0;
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(k), y = b.get(k);
    for (let q = 0; q < 65_536; q++) {
      const u = x ? x[q]! : vechi(k, q), w = y ? y[q]! : vechi(k, q);
      if (!(u === w || (u !== u && w !== w))) n++;
    }
  }
  return n;
}

test('la marginea razei: segmentul de la distanța R − 10⁻¹⁵ nu ia celula lăsată de primul la R (dus-întors = dus, bit cu bit)', () => {
  const triple = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]] as const;
  const nx = 256, ny = 256;
  let rele = 0, celule = 0, cazuri = 0, laMargine = 0;
  for (const c of [1, 0.3]) {
    const z = (i: number, j: number): number => 0.37 * i * c + 0.11 * j * c;
    const vechi = (k: number, q: number): number => (k === 0 ? Math.fround(z(q % 256, Math.floor(q / 256))) : NaN);
    for (const [a, b, h] of triple) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) for (const k of [3, 7, 11]) {
      const ux = sx * a, uy = sy * b, A = [128.5 * c, 128.5 * c], B = [(128.5 + 4 * ux) * c, (128.5 + 4 * uy) * c], R = k * c;
      const g: G = { nx, ny, celula: c }, p = pensula({ raza: R });
      const dus = daleTusa(g, z, { pensula: p, mod: 'inlocuieste', puncte: [A[0]!, A[1]!, B[0]!, B[1]!] });
      const intors = [A[0]!, A[1]!, B[0]!, B[1]!, A[0]!, A[1]!];
      const di = daleTusa(g, z, { pensula: p, mod: 'inlocuieste', puncte: intors });
      cazuri++;
      const n = diferente(dus, di, vechi);
      if (n > 0) { rele++; celule += n; }
      // Celulele de pe cercul razei, în spatele capătului de început (la distanța exactă R pe hârtie): aici hotărăște marginea.
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const dx = (i + 0.5) * c - A[0]!, dy = (j + 0.5) * c - A[1]!;
        if (Math.abs(Math.hypot(dx, dy) - R) <= 1e-9 * R && dx * ux + dy * uy <= 0) laMargine++;
      }
    }
  }
  assert.ok(laMargine > 50, `${laMargine} celule pe cercul razei`);
  assert.equal(rele, 0, `${rele} din ${cazuri} cazuri, ${celule} celule: dus-întors ≠ dus`);
});

test('punctele tușei: workerul refuză un punct dincolo de grilă plus 2R; tăietorul modului dă doar puncte dinăuntru', async () => {
  const g = { nx: 64, ny: 32, celula: 0.5 }, R = 2, M = 2 * R, W = 32, H = 16, p = pensula({ fel: 'adauga', raza: R });
  // Marginea (22.A↑-4): [−2R, W + 2R] × [−2R, H + 2R], cu 10⁻⁶ mm pentru rotunjirea punctelor.
  assert.equal(motivTusa({ pensula: p, mod: 'aduna', puncte: [-M, -M, W + M, H + M] }, g.celula, g), null);
  for (const pt of [[-M - 0.001, 5], [5, -M - 0.001], [W + M + 0.001, 5], [5, H + M + 0.001], [4e6, 5], [5, -1e7]]) {
    assert.match(motivTusa({ pensula: p, mod: 'aduna', puncte: [5, 5, ...pt] }, g.celula, g) ?? '', /grila reliefului/, `${pt.join(', ')}`);
  }
  // Fără grilă (verificarea pensulei din bandă), punctele nu se judecă.
  assert.equal(motivTusa({ pensula: p, mod: 'aduna', puncte: [4e6, 5] }, g.celula), null);
  const r = await raspundeRelief({ tip: 'sculptura', ...g, strat: null, straturi: [], tusa: { pensula: p, mod: 'aduna', puncte: [5, 5, 4e6, 5] } });
  assert.equal(r.raspuns.ok, false);
  assert.equal((r.raspuns as { cod?: string }).cod, 'sculptura');
  // Tăietorul: un punct dinăuntru rămâne exact el; un salt până departe se taie pe margine, cu aceeași pantă; o rază „nerotundă”
  // dă puncte pe margine pe care workerul le primește.
  for (const raza of [R, 1.0000006]) {
    const t = taietorTusa(g, raza), m = 2 * raza;
    assert.deepEqual(t.adauga(10.25, 7.5), [10.25, 7.5]);
    const q = t.adauga(4e6, 7.5 + (4e6 - 10.25) * 0.5);
    assert.equal(q.length, 2);
    assert.ok(Math.abs(q[0]! - 10.25 - (q[1]! - 7.5) * 2) < 1e-9 && (q[0] === W + m || q[1] === H + m), `${q.join(', ')}`);
    assert.equal(motivTusa({ pensula: pensula({ fel: 'adauga', raza }), mod: 'aduna', puncte: [10.25, 7.5, ...q] }, g.celula, g), null);
    assert.deepEqual(t.adauga(-1e9, -1e9), []);
  }
});

test('pragul egalității: dus-întors = dus, bit cu bit, la coordonate de 6 000 … 9 500 mm (un prag de 10⁻¹³ nu ajunge)', () => {
  let seed = 11;
  const rnd = (): number => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  const P = (x: number): number => Math.round(x * 1e6) / 1e6;
  const caderi: readonly Cadere[] = ['plata', 'neteda', 'liniara', 'sferica'];
  let rele = 0, schimbate = 0;
  for (let caz = 0; caz < 40; caz++) {
    const c = [0.25, 0.5, 1.2207031][Math.floor(rnd() * 3)]!, nx = Math.min(8192, Math.floor(10_000 / c)), ny = 512, W = nx * c, H = ny * c;
    const R = c * (2 + rnd() * 40), ang = rnd() * 2 * Math.PI, L = 30 + rnd() * 200;
    const ax = W * (0.6 + 0.3 * rnd()), ay = H * (0.25 + 0.5 * rnd());
    const A = [P(ax), P(ay)], B = [P(Math.min(W, Math.max(0, ax + L * Math.cos(ang)))), P(Math.min(H, Math.max(0, ay + L * Math.sin(ang))))];
    const z = (i: number, j: number): number => 0.37 * i * c + 0.11 * j * c + Math.sin(i * 0.013) * 3;
    const { tx } = numarDale(nx, ny);
    const vechi = (k: number, q: number): number => {
      const i = (k % tx) * 256 + (q % 256), j = Math.floor(k / tx) * 256 + Math.floor(q / 256);
      return i < nx && j < ny ? Math.fround(z(i, j)) : NaN;
    };
    const p = pensula({ raza: R, cadere: caderi[Math.floor(rnd() * 4)]! }), g: G = { nx, ny, celula: c };
    const dus = daleTusa(g, z, { pensula: p, mod: 'inlocuieste', puncte: [A[0]!, A[1]!, B[0]!, B[1]!] });
    const di = daleTusa(g, z, { pensula: p, mod: 'inlocuieste', puncte: [A[0]!, A[1]!, B[0]!, B[1]!, A[0]!, A[1]!] });
    const n = diferente(dus, di, vechi);
    if (n > 0) rele++;
    for (const [k, d] of dus) for (let q = 0; q < 65_536; q++) { const x = d[q]!, y = vechi(k, q); if (!(x === y || (x !== x && y !== y))) schimbate++; }
  }
  assert.ok(schimbate > 100_000, `${schimbate} celule schimbate`);
  assert.equal(rele, 0, `${rele} din 40 de cazuri: dus-întors ≠ dus`);
});

test('oracolul: în lanțul egalității intră doar discul și segmentele la mai puțin de R + 10⁻⁹ (ca în ADR și în cod)', () => {
  // R = 0,5: fl(fl(R + 10⁻⁹) − 10⁻⁹) e chiar dublul de sub R. Discul primului punct la R + 10⁻⁹ și un segment care ajunge la
  // dublul de sub R: fără tăietură, discul ar ține locul (al doilea n-ar fi „mai aproape cu mai mult de 10⁻⁹”), iar celula n-ar
  // primi nimic; cu ea, discul nu intră în lanț, iar segmentul o ia.
  const R = 0.5, RL = R + 1e-9, d2 = 0.49999999999999994;
  assert.ok(RL - 1e-9 === d2 && d2 < R);
  assert.equal(celMaiApropiatO(0, 0, [RL, 0, d2, 0], R).d, d2);
  assert.equal(celMaiApropiatO(0, 0, [RL, 0, d2, 0]).d, RL);
  assert.equal(celMaiApropiatO(0, 0, [RL, 0], R).d, Infinity);
});
