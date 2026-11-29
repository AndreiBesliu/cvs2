/**
 * Știfturile LEGO pe forma din cvs2 (ADR 0288, felia 3.Cq), pe plasa reală:
 * - grila de 8 mm, centrată pe formă: pe fiecare axă un știft în mijlocul cutiei sau mijlocul între două, iar dintre cele
 *   patru așezări, cea cu cele mai multe știfturi; „ca în foaia cvs2”: la 4 + 8k mm de colțul foii;
 * - un știft stă doar întreg pe material, cu 0,8 mm în jur: centrul în formă (nu într-o gaură) și la cel puțin
 *   2,4 + 0,8 = 3,2 mm de orice margine (diametrul știftului e 4,8 la profilul implicit).
 * Valorile pe hârtie: 16 × 32 dă 8 (ca o placă 2 × 4), 24 × 24 dă 9, oriunde în foaie; mutat cu 3 mm, ca în foaie, 6; un
 * pătrat de 6,41 are un știft, unul de 6,39 niciunul; pătratul 40 cu gaura 16 în mijloc are 16, niciunul lângă gaură.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

type P3 = [number, number, number];
type Tri = [P3, P3, P3];
type Prindere = { fel: string; p: P3; d: P3; lung: number };
type Piesa = { tri: Tri[]; dim: number[]; avert: string[]; baza: number[]; prinderi: Prindere[] };
type Lego = {
  efective(): Record<string, number>;
  construieste(d: Record<string, unknown>): Piesa;
  formaStifturi(contururi: unknown, grila: unknown): [number, number][];
};

const cere = createRequire(import.meta.url);
const { motoare, plasa } = cere('../../extensii/trenulet/sursa/teste/incarca.js') as {
  motoare(): { L: Lego };
  plasa: (tri: readonly Tri[]) => { deschise: number; corpuri: number; negative: number };
};
const { L } = motoare();
const simplu = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const drept = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const forma = (contururi: [number, number][][], d: Record<string, unknown> = {}) =>
  L.construieste({ tip: 'dinCvs2', contururi, grosime: 3.2, stifturi: 'da', ...d });
const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Locurile știfturilor din prinderi (față de colțul piesei), în ordinea y, apoi x. */
const locuri = (p: Piesa): [number, number][] => simplu(p.prinderi).filter((c) => c.fel === 'stift')
  .map((c): [number, number] => [r3(c.p[0]), r3(c.p[1])]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
const grila = (xs: number[], ys: number[]): [number, number][] => ys.flatMap((y) => xs.map((x): [number, number] => [x, y]));

test('profilul implicit: știftul are 4,8 mm și 1,9 mm, deci un loc de știft cere 2 · (2,4 + 0,8) = 6,4 mm', () => {
  const e = simplu(L.efective());
  assert.equal(r3(e.stiftD!), 4.8);
});

test('16 × 32 mm, oriunde în foaie: 8 știfturi, ca o placă 2 × 4 (la 4 mm de margine, la 8 mm unul de altul)', () => {
  for (const [x, y] of [[0, 0], [100, 50], [-37.3, 12.9]] as const) {
    const p = forma([drept(x, y, x + 16, y + 32)]);
    assert.deepEqual(locuri(p), grila([4, 12], [4, 12, 20, 28]), `la ${x}, ${y}`);
    for (const c of simplu(p.prinderi)) {
      assert.equal(c.fel, 'stift');
      assert.deepEqual(c.d, [0, 0, 1]);
      assert.equal(r3(c.p[2]), 3.2);
      assert.equal(r3(c.lung), 1.9);
    }
    assert.deepEqual(simplu(p.avert), []);
  }
});

test('24 × 24 mm: 9 știfturi, ca o placă 3 × 3 (un știft în mijloc)', () => {
  assert.deepEqual(locuri(forma([drept(10, 10, 34, 34)])), grila([4, 12, 20], [4, 12, 20]));
});

test('grila: centrată, forma mutată cu 3 mm își păstrează cele 8 știfturi; ca în foaie, rămân 6, la 4 + 8k mm de colțul foii', () => {
  const c = [drept(3, 0, 35, 16)];
  assert.deepEqual(locuri(forma(c)), grila([4, 12, 20, 28], [4, 12]));
  // ca în foaie: x 12, 20, 28 (4 e la 1 mm de margine, 36 e afară), y 4, 12; față de colțul piesei (x 3): 9, 17, 25
  assert.deepEqual(locuri(forma(c, { grila: 'foaie' })), grila([9, 17, 25], [4, 12]));
  assert.deepEqual(locuri(forma([drept(0, 0, 32, 16)], { grila: 'foaie' })), grila([4, 12, 20, 28], [4, 12]));
  // o grilă necunoscută e cea centrată
  assert.deepEqual(locuri(forma(c, { grila: 'alta' })), locuri(forma(c)));
});

test('la egalitate între așezări, prima din listă: un „L” de 15 × 8 cu colțul 4 × 4 tăiat are știftul la (3,5; 4)', () => {
  // pe y, doar rândul din mijloc (y 4) încape; pe x, între știfturi (3,5 și 11,5, dar 11,5 e la 0,5 de colțul tăiat) dă unul,
  // ca și știftul din mijloc (7,5, la 3,5 de colț): amândouă au câte unul, deci rămâne prima, „între” pe x
  const L15 = [[[0, 0], [15, 0], [15, 4], [11, 4], [11, 8], [0, 8]] as [number, number][]];
  assert.deepEqual(locuri(forma(L15)), [[3.5, 4]]);
});

test('marginea: un pătrat de 6,41 mm are un știft, în mijloc; unul de 6,39 mm niciunul, cu avertisment', () => {
  const unu = forma([drept(0, 0, 6.41, 6.41)]);
  assert.deepEqual(locuri(unu), [[3.205, 3.205]]);
  assert.deepEqual(simplu(unu.avert), []);
  const zero = forma([drept(0, 0, 6.39, 6.39)]);
  assert.deepEqual(locuri(zero), []);
  assert.deepEqual(simplu(zero.avert), ['Niciun știft nu încape pe formă: un știft cere un loc de 6,4 mm, cu 0,8 mm de material în jur.']);
  // o fâșie lungă și îngustă: un singur rând
  assert.deepEqual(locuri(forma([drept(0, 0, 6.41, 24.5)])).map(([x]) => x), [3.205, 3.205, 3.205]);
});

test('găurile: pătratul 40 cu gaura 16 în mijloc are 16 știfturi, niciunul în gaură sau la mai puțin de 3,2 mm de ea', () => {
  const p = forma([drept(0, 0, 40, 40), drept(12, 12, 28, 28)]);
  const pe = [4, 12, 20, 28, 36];
  const asteptat = grila(pe, pe).filter(([x, y]) => !([12, 20, 28].includes(x) && [12, 20, 28].includes(y)));
  assert.equal(asteptat.length, 16);
  assert.deepEqual(locuri(p), asteptat);
  // pe hârtie: fiecare știft e la cel puțin 3,2 mm de gaură (dreptunghiul 12…28)
  for (const [x, y] of locuri(p)) {
    const dx = Math.max(12 - x, 0, x - 28), dy = Math.max(12 - y, 0, y - 28);
    assert.ok(Math.hypot(dx, dy) >= 3.2 - 1e-9, `${x}, ${y}`);
  }
});

test('o gaură mică lângă știfturi, fără să le acopere centrul, le scoate pe cele prea apropiate', () => {
  // pătratul 40 cu gaura 22…26: știfturile (20, 20), (28, 20), (20, 28), (28, 28) sunt la √8 ≈ 2,83 < 3,2 mm de colțurile
  // găurii, deși niciunul nu stă în cutia ei; rămân 25 − 4 = 21
  const p = forma([drept(0, 0, 40, 40), drept(22, 22, 26, 26)]);
  const pe = [4, 12, 20, 28, 36];
  assert.deepEqual(locuri(p), grila(pe, pe).filter(([x, y]) => !([20, 28].includes(x) && [20, 28].includes(y))));
  // o gaură de 2 × 2 lângă un știft al plăcii 2 × 4 culcate: rămân 7
  const q = forma([drept(0, 0, 32, 16), drept(17, 9, 19, 11)]);
  assert.deepEqual(locuri(q), grila([4, 12, 20, 28], [4, 12]).filter(([x, y]) => !(x === 20 && y === 12)));
});

test('o insulă din gaură își are știftul ei; inelul de 5 mm e prea îngust', () => {
  // pătratul 30, gaura 20, insula 10 în mijloc: doar insula are loc (10 ≥ 6,4), în mijlocul ei
  const p = forma([drept(0, 0, 30, 30), drept(5, 5, 25, 25), drept(10, 10, 20, 20)]);
  assert.deepEqual(locuri(p), [[15, 15]]);
});

test('plasa: închisă, fără fețe întoarse; corpurile sunt forma și câte un știft', () => {
  for (const c of [[drept(0, 0, 16, 32)], [drept(0, 0, 40, 40), drept(12, 12, 28, 28)]]) {
    const p = forma(c), n = locuri(p).length;
    assert.deepEqual(plasa(p.tri), { deschise: 0, corpuri: 1 + n, negative: 0 });
    // știfturile se ridică cât profilul peste fața de sus
    assert.equal(r3(p.dim[2]!), r3(3.2 + 1.9));
  }
});

test('fără „Pe grilă”, forma e cea de azi: aceleași triunghiuri, nicio prindere', () => {
  const c = [drept(0, 0, 20, 12)];
  const azi = L.construieste({ tip: 'dinCvs2', contururi: c, grosime: 3.2 });
  for (const stifturi of ['nu', undefined, 'altceva']) {
    const p = L.construieste({ tip: 'dinCvs2', contururi: c, grosime: 3.2, stifturi });
    assert.deepEqual(simplu(p.tri), simplu(azi.tri));
    assert.deepEqual(simplu(p.prinderi), []);
  }
  assert.equal(r3(azi.dim[2]!), 3.2);
});

test('formaStifturi dă aceleași locuri, în coordonatele foii (pentru editor)', () => {
  const c = [drept(3, 0, 35, 16)];
  const pe = (g: unknown) => simplu(L.formaStifturi(c, g)).map(([x, y]): [number, number] => [r3(x - 3), r3(y)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  assert.deepEqual(pe('centru'), locuri(forma(c)));
  assert.deepEqual(pe('foaie'), locuri(forma(c, { grila: 'foaie' })));
  assert.deepEqual(simplu(L.formaStifturi([], 'centru')), []);
});

test('știfturile stau pe fața de sus, la orice grosime', () => {
  const p = forma([drept(0, 0, 16, 16)], { grosime: 5 });
  assert.deepEqual(simplu(p.prinderi).map((c) => r3(c.p[2])), [5, 5, 5, 5]);
  assert.equal(r3(p.dim[2]!), 6.9);
});
