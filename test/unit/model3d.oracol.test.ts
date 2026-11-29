/**
 * Proba oracolului modelelor 3D (ADR 0350 §9, ADR 0351; felia 20.1↑a), înaintea nucleului: rețeaua canonică și amprenta
 * ei, pe octeți scriși de mână; STL-ul binar și ASCII; așezarea (cele 24 de așezări drepte, unitatea, scara, oglindirea,
 * unghiurile); câmpul conservativ pe hârtie; CL-ul pe trepte și pe semisferă. Controalele negative cad: eșantionul în nod
 * (peretele de 0,01 mm), rotunjirea în jos, câmpul umflat, golul umplut, fața greșită, drop-cutter-ul fără muchii sau fețe.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { clExact, clRadial, distantaPunctTriunghiO, IndexO, judecaTraseul, type FrezaO, type LipsaO, type PunctO } from '../oracles/relief3d.ts';
import {
  amprentaReteaO, asazaO, campExactO, campInNodO, canonicO, citesteStlO, clBilaLangaTreaptaO, clPlatTrepteO, cotaTrepteO, cutieO, FETE_O,
  grilaO, judecaCampulO, maximPePatratO, octetiReteaO, scrieStlAsciiO, scrieStlBinarO, semisferaO, susFloat32O, trepteO, type FataO,
} from '../oracles/model3d.ts';

const TETRA = [0, 0, 0, 4, 0, 0, 0, 3, 0, 0, 0, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0, 0, 0, 2, 4, 0, 0, 4, 0, 0, 0, 0, 2, 0, 3, 0];

test('rețeaua canonică: octeții „CVM1” scriși de mână și amprenta lor', () => {
  const { T, scoase } = canonicO([0, 0, 0, 1, 0, 0, 0, 1, 0.5]);
  assert.equal(scoase, 0);
  // „CVM1”, 1 triunghi, apoi 0, 0, 0, 1 (00 00 80 3f), 0, 0, 0, 1, 0,5 (00 00 00 3f), little-endian.
  const z = [0, 0, 0, 0], unu = [0, 0, 0x80, 0x3f], jum = [0, 0, 0, 0x3f];
  const mana = Uint8Array.from([0x43, 0x56, 0x4d, 0x31, 1, 0, 0, 0, ...z, ...z, ...z, ...unu, ...z, ...z, ...z, ...unu, ...jum]);
  assert.deepEqual(octetiReteaO(T), mana);
  assert.equal(amprentaReteaO(T), createHash('sha256').update(mana).digest('hex'));
});

test('rețeaua canonică: Float32, −0 devine 0, triunghiurile degenerate și nefinite se scot, ordinea rămâne', () => {
  const brut = [
    0.1, 0, -0, 1, 0, 0, 0, 1, 0, // bun; 0,1 se rotunjește la Float32
    0, 0, 0, 1, 1, 1, 2, 2, 2, // coliniar
    0, 0, 0, 0, 0, 0, 5, 5, 5, // două vârfuri la fel
    0, 0, 0, 1, 0, 0, 0, NaN, 0, // nefinit
    0, 0, 0, 1, 0, 0, 0, Infinity, 0,
    5, 5, 5, 6, 5, 5, 5, 6, 5, // bun
  ];
  const { T, scoase } = canonicO(brut);
  assert.equal(scoase, 4);
  assert.equal(T.length, 18);
  assert.equal(T[0], Math.fround(0.1));
  assert.ok(Object.is(T[2], 0), '−0 a rămas');
  assert.deepEqual([...T.subarray(9)], [5, 5, 5, 6, 5, 5, 5, 6, 5]);
});

test('STL-ul binar și cel ASCII dau aceeași rețea; un binar care începe cu „solid” e tot binar; altceva e refuzat', () => {
  const bin = citesteStlO(scrieStlBinarO(TETRA)), txt = citesteStlO(scrieStlAsciiO(TETRA));
  assert.equal(bin?.fel, 'binar');
  assert.equal(txt?.fel, 'ascii');
  assert.deepEqual([...bin!.T], TETRA);
  assert.equal(amprentaReteaO(bin!.T), amprentaReteaO(txt!.T));
  assert.equal(citesteStlO(scrieStlBinarO(TETRA, 'solid cu antet de text'))?.fel, 'binar');
  assert.equal(citesteStlO(new TextEncoder().encode('nu e un model')), null);
  // Un ASCII cu un vertex lipsă nu e un triunghi întreg.
  assert.equal(citesteStlO(new TextEncoder().encode('solid a\nvertex 0 0 0\nvertex 1 0 0\nendsolid a\n')), null);
  // Numerele cu exponent și cu semn se citesc.
  const e = citesteStlO(new TextEncoder().encode('solid a\n vertex 1e1 -2.5E0 +3\n vertex 0 0 0\n vertex 0 1 0\nendsolid a\n'));
  assert.deepEqual([...e!.T.subarray(0, 3)], [10, -2.5, 3]);
});

test('fețele: direcția numită ajunge în +Z; cele 24 de așezări sunt rotații proprii, toate diferite', () => {
  const dir: Record<FataO, readonly [number, number, number]> = { sus: [0, 0, 1], jos: [0, 0, -1], fata: [0, -1, 0], spate: [0, 1, 0], stanga: [-1, 0, 0], dreapta: [1, 0, 0] };
  const vazute = new Set<string>();
  for (const fata of Object.keys(dir) as FataO[]) {
    const m = FETE_O[fata], d = dir[fata];
    assert.deepEqual([0, 1, 2].map((r) => m[3 * r]! * d[0] + m[3 * r + 1]! * d[1] + m[3 * r + 2]! * d[2]).map((v) => v + 0), [0, 0, 1], fata);
    const det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
    assert.equal(det, 1, fata);
    for (const tura of [0, 1, 2, 3] as const) vazute.add([...asazaO([1, 2, 3, 0, 0, 0, 7, 0, 0, 0, 5, 0], { fata, tura }).T].join(','));
  }
  assert.equal(vazute.size, 24);
});

test('așezarea: cutia 4 × 3 × 2 pe fiecare față, colțul de jos în zero, unitatea, scara, oglindirea, unghiurile', () => {
  const marimi: Record<FataO, readonly number[]> = { sus: [4, 3, 2], jos: [4, 3, 2], fata: [4, 2, 3], spate: [4, 2, 3], stanga: [2, 3, 4], dreapta: [2, 3, 4] };
  for (const fata of Object.keys(marimi) as FataO[]) {
    const a = asazaO(TETRA, { fata });
    assert.deepEqual(a.marime, marimi[fata], fata);
    for (let q = 0; q < 3; q++) assert.equal(Math.min(...[...a.T].filter((_, k) => k % 3 === q)), 0);
  }
  assert.deepEqual(asazaO(TETRA, { tura: 1 }).marime, [3, 4, 2]);
  assert.deepEqual(asazaO(TETRA, { unitate: 'inch' }).marime, [4 * 25.4, 3 * 25.4, 2 * 25.4]);
  assert.deepEqual(asazaO(TETRA, { scara: [2, 1, 0.5] }).marime, [8, 3, 1]);
  // Tetraedrul are vârful de sus în colțul (0, 0); cu „jos” ajunge pe masă, în (0, 3, 0) (y și z întoarse).
  const jos = asazaO(TETRA, { fata: 'jos' }).T;
  assert.deepEqual([jos[15], jos[16], jos[17]], [0, 3, 0]);
  // Oglindirea pe X duce vârful drept (4, 0, 0) în x = 0.
  assert.deepEqual([...asazaO(TETRA, { oglX: true }).T.subarray(3, 6)], [0, 0, 0]);
  // 90° în jurul lui Z, ca unghi liber, e sfertul de tură (la rotunjire).
  const liber = asazaO(TETRA, { unghiuri: [0, 0, 90] }).T, tura = asazaO(TETRA, { tura: 1 }).T;
  for (let k = 0; k < tura.length; k++) assert.ok(Math.abs(liber[k]! - tura[k]!) < 1e-12);
  // 90° în jurul lui X, apoi 90° în jurul lui Z: z-ul vechi ajunge pe −y, apoi pe +x… cutia devine 2 × 4 × 3.
  const m = asazaO(TETRA, { unghiuri: [90, 0, 90] }).marime;
  for (const [k, v] of [2, 4, 3].entries()) assert.ok(Math.abs(m[k]! - v) < 1e-12);
});

test('susFloat32O: cel mai mic Float32 care nu e sub valoare', () => {
  assert.equal(susFloat32O(0.5), 0.5);
  for (const v of [0.7, 0.1, -0.7, 1e-30, 123.456, -3.3]) {
    const s = susFloat32O(v);
    assert.equal(s, Math.fround(s));
    assert.ok(s >= v, `${v}`);
    const b = new Float32Array([s]), i = new Uint32Array(b.buffer);
    i[0] = s > 0 ? i[0]! - 1 : i[0]! + 1;
    assert.ok(b[0]! < v, `${v}: cel dinainte e sub`);
  }
});

test('câmpul pe hârtie: un triunghi înclinat peste 2 × 2 celule; maximul e într-un vârf al bucății tăiate', () => {
  // z = x + y pe triunghiul (0, 0), (2, 0), (0, 2), celula 1.
  const T = [0, 0, 0, 2, 0, 2, 0, 2, 2];
  assert.equal(maximPePatratO(T, 0, 0, 1, 1), 2); // tot pătratul e în triunghi: colțul (1, 1)
  assert.equal(maximPePatratO(T, 1, 0, 2, 1), 2); // bucata e triunghiul (1, 0), (2, 0), (1, 1)
  assert.equal(maximPePatratO(T, 1, 1, 2, 2), 2); // atinge pătratul doar în colțul (1, 1): închis, deci se numără
  assert.equal(maximPePatratO(T, 0.25, 0.25, 0.5, 0.5), 1);
  assert.ok(Number.isNaN(maximPePatratO(T, 1.5, 1.5, 2, 2)));
  assert.deepEqual([...campExactO(T, 1, 2, 2)], [2, 2, 2, 2]);
  assert.deepEqual(judecaCampulO(T, 1, 2, 2, [2, 2, 2, 2]), []);
  // Celula (1, 1) e atinsă doar într-un punct: și goală e bine (regula cu ε).
  assert.deepEqual(judecaCampulO(T, 1, 2, 2, [2, 2, 2, NaN]), []);
});

test('câmpul unei cutii: înălțimea pe celulele atinse, gol în rest; judecata prinde golul umplut, plinul golit, umflarea și mărimea', () => {
  // Cutia [1, 3] × [1, 2] × [0, 5] într-o cutie-martor care fixează grila la 5 × 4 (un triunghi de podea în colțul opus).
  const T = [...cutieO(1.25, 1.25, 0, 2.75, 1.75, 5), 0, 0, 0, 0.5, 0, 0, 0, 0.5, 0, 4.5, 3.5, 0, 5, 3.5, 0, 5, 4, 0];
  const camp = campExactO(T, 1, 5, 4);
  const astept = new Array<number>(20).fill(NaN);
  astept[0] = 0; astept[19] = 0; astept[5 + 1] = 5; astept[5 + 2] = 5;
  assert.deepEqual([...camp], astept);
  assert.deepEqual(judecaCampulO(T, 1, 5, 4, camp), []);
  const cu = (g: number, v: number): number[] => { const c = [...camp]; c[g] = v; return c; };
  assert.deepEqual(judecaCampulO(T, 1, 5, 4, cu(6, NaN)).map((p) => p.fel), ['gol']);
  assert.deepEqual(judecaCampulO(T, 1, 5, 4, cu(10, 0)).map((p) => p.fel), ['plin']);
  assert.deepEqual(judecaCampulO(T, 1, 5, 4, cu(6, 5.001)).map((p) => p.fel), ['peste']);
  assert.deepEqual(judecaCampulO(T, 1, 5, 4, cu(6, 4.999)).map((p) => p.fel), ['sub']);
  assert.deepEqual(judecaCampulO(T, 1, 5, 4, [...camp].slice(1)).map((p) => p.fel), ['marime']);
});

test('control negativ: peretele de 0,01 mm. Eșantionul în nod îl pierde (5 mm sub model), câmpul conservativ nu', () => {
  // Un perete înalt de 5, gros de 0,01, între centrele celulelor de 1 mm, pe o podea.
  const T = [...cutieO(0, 0, 0, 10, 4, 0.5), ...cutieO(4.2, 0, 0, 4.21, 4, 5)];
  const { nx, ny } = grilaO([10, 4, 5], 1);
  assert.deepEqual([nx, ny], [10, 4]);
  const bun = campExactO(T, 1, nx, ny), nod = campInNodO(T, 1, nx, ny);
  assert.equal(bun[4], 5);
  assert.equal(nod[4], 0.5);
  assert.deepEqual(judecaCampulO(T, 1, nx, ny, bun), []);
  const p = judecaCampulO(T, 1, nx, ny, nod);
  assert.equal(p.length, 4);
  assert.ok(p.every((q) => q.fel === 'sub' && q.i === 4 && Math.abs(q.cu - 4.5) < 1e-6));
});

test('control negativ: rotunjirea în jos la Float32 e prinsă; fața greșită (modelul întors) e prinsă', () => {
  // Scara 0,7 face cote care nu sunt Float32: 0,7 se rotunjește în jos.
  const A = asazaO(trepteO(3, 12, 2, 1), { scara: [1, 1, 0.7] }), { nx, ny } = grilaO(A.marime, 0.5);
  const sus = campExactO(A.T, 0.5, nx, ny);
  assert.deepEqual(judecaCampulO(A.T, 0.5, nx, ny, sus), []);
  const jos = Float32Array.from(sus, (_, g) => Math.fround(maximPePatratO(A.T, (g % nx) * 0.5, Math.floor(g / nx) * 0.5, (g % nx + 1) * 0.5, (Math.floor(g / nx) + 1) * 0.5)));
  assert.ok(Math.fround(0.7) < 0.7);
  assert.ok(judecaCampulO(A.T, 0.5, nx, ny, jos).some((p) => p.fel === 'sub'));
  const intors = asazaO(trepteO(3, 12, 2, 1), { scara: [1, 1, 0.7], fata: 'jos' });
  assert.ok(judecaCampulO(A.T, 0.5, nx, ny, campExactO(intors.T, 0.5, nx, ny)).length > 0);
});

test('treptele: câmpul e cota de pe hârtie (pe muchie, terasa mai înaltă); CL-ul frezei plate și al bilei, pe hârtie', () => {
  const n = 4, L = 40, w = 4, h = 3, T = Float64Array.from(trepteO(n, L, w, h)), c = 0.5, nx = 80, ny = 80;
  const camp = campExactO(T, c, nx, ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      // Maximul pe celula închisă: cota cea mai mare din cele patru colțuri (terasele sunt aliniate cu grila).
      const col = Math.max(...[0, 1].flatMap((a) => [0, 1].map((b) => cotaTrepteO(n, L, w, h, (i + a) * c, (j + b) * c))));
      assert.equal(camp[j * nx + i], col, `${i}, ${j}`);
    }
  }
  const ix = new IndexO(T, 4), plata: FrezaO = { fel: 'plata', R: 3 }, bila: FrezaO = { fel: 'bila', R: 3 };
  for (let q = 0; q < 400; q++) {
    const x = -4 + ((q * 7919) % 4800) / 100, y = -4 + ((q * 104729) % 4800) / 100;
    assert.ok(Math.abs(clExact(ix, plata, x, y, 0) - clPlatTrepteO(n, L, w, h, 3, x, y)) < 1e-9, `plata în ${x}, ${y}`);
  }
  // Bila, la mijlocul laturii de jos (y = 20), venind din afară spre prima treaptă (muchia x = 0, h = 3) și spre a doua.
  for (const d of [-0.5, 0, 0.3, 1, 2, 2.9, 3.5]) {
    assert.ok(Math.abs(clExact(ix, bila, -d, 20, 0) - clBilaLangaTreaptaO(3, h, d)) < 1e-9, `bila la ${d}`);
  }
  // Pe terasa întâi, lângă treapta a doua (muchia x = 4, cu h = 3 peste terasa de la 3).
  for (const d of [0.5, 1.5, 2.5]) assert.ok(Math.abs(clExact(ix, bila, 4 - d, 20, 0) - (3 + clBilaLangaTreaptaO(3, h, d))) < 1e-9, `bila pe terasă, la ${d}`);
});

test('semisfera: CL-ul stă între sfera înscrisă în plasă și sfera adevărată; fără muchii, fără fețe sau doar în noduri, iese', () => {
  const Rs = 15, cx = 20, cy = 20, T = Float64Array.from(semisferaO(Rs, cx, cy, 12, 32)), ix = new IndexO(T, 4);
  let rho = Infinity;
  for (let k = 0; k < T.length; k += 9) {
    const v = [0, 1, 2].map((q) => [T[k + 3 * q]!, T[k + 3 * q + 1]!, T[k + 3 * q + 2]!] as const);
    rho = Math.min(rho, distantaPunctTriunghiO([cx, cy, 0], v[0]!, v[1]!, v[2]!));
  }
  assert.ok(rho > Rs - 0.2 && rho < Rs, `ρ_min = ${rho}`);
  const puncte: Array<readonly [number, number]> = [];
  for (let q = 0; q < 300; q++) { const r = (q % 30) * 0.4, u = q * 2.399; puncte.push([cx + r * Math.cos(u), cy + r * Math.sin(u)]); }
  const afara = (f: FrezaO, lipsa: LipsaO): number => puncte.filter(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy), e = clExact(ix, f, x, y, 0, lipsa);
    return e < clRadial(f, d, rho) - 1e-9 || e > clRadial(f, d, Rs) + 1e-9;
  }).length;
  const freze: readonly FrezaO[] = [{ fel: 'bila', R: 3 }, { fel: 'plata', R: 3 }, { fel: 'v', R: 6, alfa: Math.PI / 4 }, { fel: 'toroidala', R: 3, rho: 1 }];
  for (const f of freze) assert.equal(afara(f, null), 0, f.fel);
  const mica: FrezaO = { fel: 'bila', R: 1 };
  assert.equal(afara(mica, null), 0);
  for (const lipsa of ['muchii', 'fete', 'noduri'] as const) assert.ok(afara(mica, lipsa) > 0, `fără ${lipsa} trebuie să cadă`);
});

test('judecata unui traseu pe rețea: pe CL-ul exact trece; pe câmpul din noduri, scobește peretele subțire', () => {
  const T = Float64Array.from([...cutieO(0, 0, 0, 10, 4, 0.5), ...cutieO(4.2, 0, 0, 4.21, 4, 5)]), ix = new IndexO(T, 2);
  const f: FrezaO = { fel: 'bila', R: 1 };
  const bun: PunctO[] = [], rau: PunctO[] = [], nod = campInNodO(T, 1, 10, 4);
  for (let k = 0; k <= 200; k++) {
    const x = k * 0.05;
    bun.push({ x, y: 2, z: clExact(ix, f, x, 2, 0) });
    rau.push({ x, y: 2, z: nod[2 * 10 + Math.min(9, Math.floor(x))]! });
  }
  assert.deepEqual(judecaTraseul(ix, f, bun, { tol: 1e-6, sub: 1 }), []);
  const p = judecaTraseul(ix, f, rau, { tol: 1e-6 });
  assert.ok(p.some((q) => q.fel === 'scobitura' && q.cu > 4.4));
});
