/**
 * Ștergerea și întinderea (ADR 0381 §2–§3, felia 22.A↑b), pe hârtie, față de oracolul din `test/oracles/sculptura.ts`:
 * - șterge spre dedesubt: pe un strat care adună, spre 0, iar cu α ≥ 1 celula se golește; pe unul care înlocuiește, spre compusul
 *   de sub el; pe unul care înmulțește, spre 1; spre zero, spre 0 și rămâne o valoare; golul rămâne gol;
 * - întinde: panta z = a · x, cu tușa de-a lungul lui x (plată, tăria 1), devine a · (x − min(σ, R)); un clic nu schimbă nimic;
 *   golul pe un strat care nu adună rămâne gol;
 * - în worker: ștergerea pe un strat care înlocuiește, cu straturile de sub el, = funcția pură; doar dalele citite ale lor ajung.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { ModRelief } from '../../src/model/document.ts';
import { compune } from '../../src/relief/compunere.ts';
import { valoriDala } from '../../src/relief/dala.ts';
import { dale as numarDale } from '../../src/relief/grila.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { aplicaTusa, citireDale, hartaDupaTusa, motivTusa, type Pensula, type TusaDate } from '../../src/relief/sculptura.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { distantaTusaO, pantaIntinsaO, ponderaO, stergeO } from '../oracles/sculptura.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
const pensula = (p: Partial<Pensula>): Pensula => ({ fel: 'sterge', raza: 3, taria: 1, inaltime: 1, cadere: 'neteda', spre: 'dedesubt', ...p });
const plin = (x: number): boolean => x === x;
const centru = (i: number, c: number): number => (i + 0.5) * c;

function dupa(v: ArrayLike<number>, g: G, d: TusaDate, sub?: ArrayLike<number>): Float32Array {
  const { tx } = numarDale(g.nx, g.ny), dala = (w: ArrayLike<number>) => (k: number) => valoriDala(w, g.nx, g.ny, k % tx, Math.floor(k / tx));
  const t = aplicaTusa(g, d, { strat: dala(v), ...(sub ? { sub: dala(sub) } : {}) });
  const out = Float32Array.from(v);
  for (const [k, nou] of t.dale()) {
    const ti = k % tx, tj = Math.floor(k / tx);
    for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) {
      const i = ti * 256 + a, j = tj * 256 + b;
      if (i < g.nx && j < g.ny) out[j * g.nx + i] = nou[b * 256 + a]!;
    }
  }
  return out;
}

test('pensulele noi trec de margini: șterge (spre dedesubt și spre zero) și întinde', () => {
  for (const p of [pensula({}), pensula({ spre: 'zero' }), pensula({ fel: 'intinde' })]) {
    assert.equal(motivTusa({ pensula: p, mod: 'aduna', puncte: [1, 1, 3, 3] }, 0.5), null, p.fel);
  }
});

test('șterge spre dedesubt pe un strat care adună: spre 0, iar cu α ≥ 1 celula se golește; spre zero rămâne 0; golul rămâne gol', () => {
  const g: G = { nx: 30, ny: 24, celula: 0.5 }, v = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = i === 7 ? NaN : 3 + 0.05 * i;
  const puncte = [2.2, 6.1, 11.7, 6.1];
  for (const [p, nume] of [[pensula({ cadere: 'plata', taria: 1 }), 'plată, 1'], [pensula({ cadere: 'neteda', taria: 0.5 }), 'netedă, ½'],
    [pensula({ cadere: 'plata', taria: 1, spre: 'zero' }), 'plată, 1, spre zero'], [pensula({ cadere: 'liniara', taria: 0.8, spre: 'zero' }), 'liniară, spre zero']] as const) {
    const r = dupa(v, g, { pensula: p, mod: 'aduna', puncte });
    let golite = 0;
    for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
      const z = v[j * g.nx + i]!, x = r[j * g.nx + i]!, d = distantaTusaO(centru(i, 0.5), centru(j, 0.5), puncte);
      if (!plin(z)) { assert.ok(!plin(x), `${nume} (${i}, ${j}): golul rămâne gol`); continue; }
      if (d >= 3) { assert.equal(x, z, `${nume} (${i}, ${j}) în afara razei`); continue; }
      const e = stergeO(z, ponderaO(p.taria, p.cadere, d, 3), 0, p.spre === 'dedesubt');
      if (e === null) { golite++; assert.ok(!plin(x), `${nume} (${i}, ${j}): golită, nu ${x}`); continue; }
      assert.ok(Math.abs(x - e) <= 1e-6, `${nume} (${i}, ${j}): ${x}, pe hârtie ${e}`);
    }
    if (nume === 'plată, 1') assert.ok(golite > 100, `${golite} golite`);
    else assert.equal(golite, 0, nume);
  }
});

test('șterge spre dedesubt pe un strat care înlocuiește: spre compusul de sub el; pe unul care înmulțește, spre 1', () => {
  const g: G = { nx: 26, ny: 20, celula: 1 }, v = new Float32Array(g.nx * g.ny), jos = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { v[j * g.nx + i] = 6 - 0.1 * j; jos[j * g.nx + i] = 1 + 0.2 * i; }
  // Compusul de sub strat: un strat care adună, de la planul zero.
  const B = compune(g.nx * g.ny, [{ mod: 'aduna', vizibil: true, valori: jos }]);
  const puncte = [4, 4, 20, 15];
  for (const [mod, T] of [['inlocuieste', (k: number) => B[k]!], ['inalt', (k: number) => B[k]!], ['inmulteste', () => 1]] as const) {
    for (const p of [pensula({ cadere: 'neteda', taria: 0.7 }), pensula({ cadere: 'plata', taria: 1 })]) {
      const r = dupa(v, g, { pensula: p, mod: mod as ModRelief, puncte }, B);
      for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
        const k = j * g.nx + i, z = v[k]!, x = r[k]!, d = distantaTusaO(centru(i, 1), centru(j, 1), puncte);
        if (d >= 3) { assert.equal(x, z); continue; }
        const e = stergeO(z, ponderaO(p.taria, p.cadere, d, 3), T(k), true);
        if (e === null) assert.ok(!plin(x), `${mod} ${p.cadere} (${i}, ${j}): golită, nu ${x}`);
        else assert.ok(Math.abs(x - e) <= 2e-6, `${mod} ${p.cadere} (${i}, ${j}): ${x}, pe hârtie ${e}`);
      }
    }
  }
});

test('întinde: panta z = a · x, cu tușa de-a lungul lui x, devine a · (x − min(σ, R)); un clic nu schimbă nimic', () => {
  const g: G = { nx: 70, ny: 20, celula: 0.5 }, v = new Float32Array(g.nx * g.ny), a = 0.3;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = a * centru(i, 0.5);
  const R = 3, x0 = 5, x1 = 25, y0 = 5.1;
  const r = dupa(v, g, { pensula: pensula({ fel: 'intinde', raza: R, cadere: 'plata', taria: 1 }), mod: 'inlocuieste', puncte: [x0, y0, x1, y0] });
  let mutate = 0;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const x = centru(i, 0.5), y = centru(j, 0.5), z = v[j * g.nx + i]!, w = r[j * g.nx + i]!;
    if (distantaTusaO(x, y, [x0, y0, x1, y0]) >= R) { assert.equal(w, z, `(${i}, ${j}) în afara razei`); continue; }
    const sigma = Math.min(Math.max(x - x0, 0), x1 - x0), e = pantaIntinsaO(a, x, sigma, R);
    if (e !== z) mutate++;
    assert.ok(Math.abs(w - e) <= 2e-6, `(${i}, ${j}) σ = ${sigma}: ${w}, pe hârtie ${e}`);
  }
  assert.ok(mutate > 400, `${mutate} celule mutate`);
  // Cu tăria ½ și căderea netedă, ẑ + α · (Z(q) − ẑ).
  const n = dupa(v, g, { pensula: pensula({ fel: 'intinde', raza: R, cadere: 'neteda', taria: 0.5 }), mod: 'aduna', puncte: [x0, y0, x1, y0] });
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const x = centru(i, 0.5), y = centru(j, 0.5), z = v[j * g.nx + i]!, d = distantaTusaO(x, y, [x0, y0, x1, y0]);
    if (d >= R) continue;
    const sigma = Math.min(Math.max(x - x0, 0), x1 - x0), al = ponderaO(0.5, 'neteda', d, R);
    const e = z + al * (pantaIntinsaO(a, x, sigma, R) - z);
    assert.ok(Math.abs(n[j * g.nx + i]! - e) <= 2e-6, `(${i}, ${j}): ${n[j * g.nx + i]}, pe hârtie ${e}`);
  }
  const clic = dupa(v, g, { pensula: pensula({ fel: 'intinde', raza: R, cadere: 'plata' }), mod: 'aduna', puncte: [12, 5] });
  assert.ok(clic.every((x, k) => x === v[k]), 'un clic nu întinde nimic');
  // σ e lungimea tușei de la început, peste toate segmentele (otrava S22 a scăpat cu un singur segment): pe a doua jumătate a
  // tușei (5 → 12 → 19), cu R = 30 peste σ, celula de la x trage din x − σ = 5, deci ia a · 5, nu a · 12.
  const lung = dupa(v, g, { pensula: pensula({ fel: 'intinde', raza: 30, cadere: 'plata', taria: 1 }), mod: 'inlocuieste', puncte: [5, y0, 12, y0, 19, y0] });
  for (const i of [26, 30, 34, 36]) {
    const x = centru(i, 0.5), w = lung[10 * g.nx + i]!;
    assert.ok(x > 12 && x < 19 && Math.abs(w - a * 5) <= 2e-6, `(${i}, 10), x = ${x}: ${w}, pe hârtie ${a * 5}`);
  }
});

test('întinde: golul pe un strat care nu adună rămâne gol; pe unul care adună se citește ca 0 și primește materialul tras', () => {
  const g: G = { nx: 40, ny: 12, celula: 1 }, v = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = i < 15 ? 2 : NaN;
  const d: Omit<TusaDate, 'mod'> = { pensula: pensula({ fel: 'intinde', raza: 4, cadere: 'plata' }), puncte: [8, 6, 30, 6] };
  const jos = dupa(v, g, { ...d, mod: 'jos' }), zero = dupa(v, g, { ...d, mod: 'aduna' });
  // Pe rândul tușei, celula 16 (x = 16,5, σ = 8,5): sursa e la x = 12,5, în materialul de 2.
  assert.ok(!plin(jos[6 * g.nx + 16]!), 'golul rămâne gol pe un strat care păstrează jos');
  assert.equal(zero[6 * g.nx + 16], 2, 'pe un strat care adună, materialul tras umple golul');
  // Celula 22 (sursa la x = 18,5, în gol, citit ca 0): rămâne goală (iese exact 0).
  assert.ok(!plin(zero[6 * g.nx + 22]!));
});

test('în worker: ștergerea pe un strat care înlocuiește, cu straturile de sub el, = funcția pură; doar dalele lor citite ajung', async () => {
  const g: G = { nx: 600, ny: 300, celula: 0.5 }, { tx } = numarDale(g.nx, g.ny);
  const v = new Float32Array(g.nx * g.ny), jos = new Float32Array(g.nx * g.ny), mij = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { v[j * g.nx + i] = 7 + 0.003 * j; jos[j * g.nx + i] = 0.01 * i; mij[j * g.nx + i] = 2; }
  const s = await stratDinGrila(v, g.nx, g.ny), sj = await stratDinGrila(jos, g.nx, g.ny), sm = await stratDinGrila(mij, g.nx, g.ny);
  const octS = Object.fromEntries(s.octeti), octJ = Object.fromEntries(sj.octeti), octM = Object.fromEntries(sm.octeti);
  const date: TusaDate = { pensula: pensula({ cadere: 'liniara', taria: 0.9, raza: 5 }), mod: 'inlocuieste', puncte: [20, 20, 80, 40] };
  const cs = citireDale(s.harta, (a) => octS[a]), cj = citireDale(sj.harta, (a) => octJ[a]), cm = citireDale(sm.harta, (a) => octM[a]);
  // Două straturi sub el (0,01 · i și 2, care adună): compusul de dedesubt e suma lor (otrava S29 a scăpat cu unul singur).
  const pur = aplicaTusa(g, date, {
    strat: cs.dala,
    sub: (k) => compune(65_536, [{ mod: 'aduna', vizibil: true, valori: cj.dala(k) }, { mod: 'aduna', vizibil: true, valori: cm.dala(k) }]),
  });
  assert.deepEqual([[...pur.citite()], [...pur.cititeSub()]], [[0], [0]]);
  const doar = (h: typeof s.harta, o: Record<string, Uint8Array<ArrayBuffer>>, dale: ReadonlySet<number>) => {
    const out: Record<string, Uint8Array<ArrayBuffer>> = {};
    for (const k of dale) { const e = h.dale[k]; if (typeof e === 'string') out[e] = o[e]!; }
    return out;
  };
  const r = await reliefInBazin({
    tip: 'sculptura', ...g, strat: { mod: 'inlocuieste', vizibil: true, harta: s.text, octeti: doar(s.harta, octS, pur.citite()) },
    straturi: [
      { mod: 'aduna', vizibil: true, harta: sj.text, octeti: doar(sj.harta, octJ, pur.cititeSub()) },
      { mod: 'aduna', vizibil: true, harta: sm.text, octeti: doar(sm.harta, octM, pur.cititeSub()) },
    ], tusa: date,
  });
  if (!r.ok || r.tip !== 'strat') assert.fail(JSON.stringify(r));
  const asteptat = await hartaDupaTusa(s.harta, cs.dala, pur.dale());
  assert.equal(r.amprenta, asteptat.amprenta, 'harta din worker = funcția pură');
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta');
  const d = daleDinHarta(h, (a) => r.octeti[a] ?? octS[a]);
  if (!d.ok) assert.fail(d.lipsa.join());
  const w = grilaDinDale(g.nx, g.ny, d.dale), nou = pur.dale().get(0)!;
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) assert.ok(Math.abs(w[j * g.nx + i]! - nou[j * 256 + i]!) <= 2e-4, `(${i}, ${j})`);
  assert.equal(tx, 3);
});
