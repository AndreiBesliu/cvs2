/**
 * Fundul gol, cu tuburi, sub forma din cvs2 (ADR 0343, felia 3.Cw), pe plasa reală:
 * - sub formă se desenează o cărămidă din celulele de 8 × 8 mm care încap întregi: la fiecare loc al grilei (aceeași cu a
 *   știfturilor) unde pătratul celulei, cu jocul de 0,1 mm pe latură (7,8 × 7,8), stă tot în material;
 * - golul e uniunea celulelor trasă înăuntru cu jocul și peretele (1,5 mm la profilul implicit: peretele atinge știftul de
 *   dedesubt), tuburi unde se întâlnesc patru celule, știfturi mici între două celule vecine fără tub alături, ca la
 *   cărămizile atelierului; restul formei rămâne plin;
 * - golul urcă până la 1 mm sub fața de sus: forma are cel puțin adâncimea locașului din profil + 1 mm (3,1 mm);
 * - cu grila centrată, dintre cele patru așezări, cea cu cele mai multe celule, apoi cu cele mai multe știfturi.
 * Valorile pe hârtie: un dreptunghi de 15,8 × 31,8 e chiar placa 2 × 4 a atelierului; la 16 × 32, golul e de la 1,5 la 14,5 și
 * de la 1,5 la 30,5, cu trei tuburi; un pătrat de 7,8 are o celulă, unul de 7,79 niciuna.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, plasa, plin, muchiiFaraPereche, type P3, type Piesa } from './ajutor-plasa-lego.ts';

type Prindere = { fel: string; p: P3; d: P3; lung: number; orb?: boolean };
type Locuri = { stifturi: [number, number][]; locasuri: [number, number][]; grosimeMinima: number };
const Lf = L as typeof L & {
  seteaza(s?: Record<string, unknown> | null): void;
  inaltimi(v: Record<string, unknown>): { stift_h: number; locas_h: number };
  formaLocuri(d: Record<string, unknown>): Locuri;
};
type Cu = Piesa & { prinderi: Prindere[] };

const simplu = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const drept = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const forma = (contururi: [number, number][][], d: Record<string, unknown> = {}): Cu =>
  L.construieste({ tip: 'dinCvs2', contururi, grosime: 3.2, locasuri: 'tuburi', ...d }) as Cu;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Locurile unui fel de prindere (față de colțul piesei), în ordinea y, apoi x. */
const locuri = (p: Cu, fel: string): [number, number][] => simplu(p.prinderi).filter((c) => c.fel === fel)
  .map((c): [number, number] => [r3(c.p[0]), r3(c.p[1])]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
const grila = (xs: number[], ys: number[]): [number, number][] => ys.flatMap((y) => xs.map((x): [number, number] => [x, y]));
/** Celulele unei cărămizi a atelierului: `a` pe x, `b` pe y. */
const celule = (a: number, b: number): [number, number][] => grila(Array.from({ length: a }, (_, i) => i), Array.from({ length: b }, (_, j) => j));
/** Un șir de puncte pseudoaleatoare, același la fiecare rulare, în cutia dată. */
function puncte(n: number, [x0, y0, z0]: P3, [x1, y1, z1]: P3): P3[] {
  let s = 12345;
  const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  return Array.from({ length: n }, (): P3 => [x0 + (x1 - x0) * r(), y0 + (y1 - y0) * r(), z0 + (z1 - z0) * r()]);
}
/** Știftul de dedesubt e ținut din două părți: pe cercul de 2,65 mm din jurul locului, lemn în două direcții la cel puțin 135°. */
function tinut(p: Cu, [x, y]: [number, number], z = 1): boolean {
  const s = Array.from({ length: 8 }, (_, k) => plin(p, [x + 2.65 * Math.cos(k * Math.PI / 4), y + 2.65 * Math.sin(k * Math.PI / 4), z]));
  return s.some((v, i) => v && [3, 4, 5].some((k) => s[(i + k) % 8]));
}
const NICIUNA = 'Fundul gol nu încape sub formă: o celulă cere un pătrat de 7,8 × 7,8 mm, întreg în formă.';
const SUBTIRE = 'Forma e prea subțire pentru fundul gol: golul are cel puțin 2,1 mm (adâncimea locașului) și 1 mm de capac deasupra, deci forma trebuie să aibă cel puțin 3,1 mm.';

test('un dreptunghi de 15,8 × 31,8 mm, cu știfturi, e chiar placa 2 × 4 a atelierului', () => {
  const p = forma([drept(0.1, 0.1, 15.9, 31.9)], { stifturi: 'da' });
  const placa = L.construieste({ tip: 'caramida', celule: celule(2, 4), placi: 1 }) as Cu;
  assert.deepEqual(simplu(p.dim).map(r3), simplu(placa.dim).map(r3));
  assert.deepEqual(locuri(p, 'locas'), locuri(placa, 'locas'));
  assert.deepEqual(locuri(p, 'stift'), locuri(placa, 'stift'));
  assert.deepEqual([...new Set(simplu(p.prinderi).filter((c) => c.fel === 'locas').map((c) => r3(c.lung)))], [2.2]);
  const diferite = puncte(1500, [-0.5, -0.5, -0.3], [16.3, 32.3, 5.4]).filter((q) => plin(p, q) !== plin(placa, q));
  assert.deepEqual(diferite.map((q) => q.map(r3)), []);
  assert.deepEqual(simplu(p.avert), []);
});

test('16 × 32 mm, oriunde în foaie: 8 celule, golul de la 1,5 la 14,5 și la 30,5, trei tuburi, fiecare știft ținut', () => {
  for (const [x, y] of [[0, 0], [100, 50], [-37.3, 12.9]] as const) {
    const p = forma([drept(x, y, x + 16, y + 32)], { stifturi: 'da' });
    assert.deepEqual(locuri(p, 'locas'), grila([4, 12], [4, 12, 20, 28]), `la ${x}, ${y}`);
    assert.deepEqual(locuri(p, 'stift'), locuri(p, 'locas'), `la ${x}, ${y}: știfturile stau peste celule`);
    for (const c of simplu(p.prinderi).filter((q) => q.fel === 'locas')) {
      assert.deepEqual(c.d, [0, 0, -1]);
      assert.equal(r3(c.p[2]), 0);
      assert.equal(r3(c.lung), 2.2);
      assert.equal(c.orb, true);
    }
    assert.deepEqual(simplu(p.avert), []);
  }
  const p = forma([drept(0, 0, 16, 32)]);
  // peretele: de la 0 la 1,5; golul, de la 1,5; capacul de la 2,2 în sus
  assert.deepEqual([[1.4, 16, 1], [1.6, 16, 1], [8, 1.4, 1], [8, 1.6, 1], [14.6, 16, 1], [14.4, 16, 1], [8, 30.6, 1], [8, 30.4, 1]].map((q) => plin(p, q as P3)),
    [true, false, true, false, true, false, true, false]);
  for (const z of [2.3, 3]) assert.equal(plin(p, [5, 5, z]), true, `capacul, la ${z} mm`);
  assert.equal(plin(p, [5, 5, 2.1]), false, 'sub capac e gol');
  // tuburile: la (8, 8), (8, 16), (8, 24), goale în mijloc, cu peretele de la 2,36 la 3,16
  for (const ty of [8, 16, 24]) {
    assert.deepEqual([[8, ty, 1], [8 + 2.75, ty, 1], [8, ty + 2.75, 1], [8 + 3.3, ty, 1]].map((q) => plin(p, q as P3)), [false, true, true, false], `tubul de la (8, ${ty})`);
  }
  // nimic între știfturile de dedesubt: gol la 2,4 de fiecare loc, spre interior
  for (const [x, y] of grila([4, 12], [4, 12, 20, 28])) {
    assert.equal(plin(p, [x, y, 1]), false, `locul (${x}, ${y}) e gol`);
    assert.ok(tinut(p, [x, y]), `știftul de sub (${x}, ${y}) e ținut din două părți`);
  }
});

test('pragul: un pătrat de 7,8 mm are o celulă, cu știftul atins de toți pereții; unul de 7,79 niciuna, cu avertisment', () => {
  const unu = forma([drept(0, 0, 7.8, 7.8)]);
  assert.deepEqual(locuri(unu, 'locas'), [[3.9, 3.9]]);
  assert.deepEqual(simplu(unu.avert), []);
  assert.deepEqual([[3.9, 3.9, 1], [3.9 + 2.4, 3.9, 1], [3.9 + 2.6, 3.9, 1], [3.9, 3.9 - 2.4, 1], [3.9, 3.9 - 2.6, 1]].map((q) => plin(unu, q as P3)),
    [false, false, true, false, true]);
  assert.ok(tinut(unu, [3.9, 3.9]));
  const zero = forma([drept(0, 0, 7.79, 7.79)]);
  assert.deepEqual(locuri(zero, 'locas'), []);
  assert.deepEqual(simplu(zero.avert), [NICIUNA]);
  assert.equal(plin(zero, [3.895, 3.895, 1]), true, 'fără celulă, forma e plină');
  // un cerc de Ø 11 (latura pătratului înscris, 7,78) n-are nicio celulă; unul de Ø 11,04 (7,806) are una
  const cerc = (d: number): [number, number][] => Array.from({ length: 256 }, (_, k): [number, number] => [d / 2 + d / 2 * Math.cos(2 * Math.PI * k / 256), d / 2 + d / 2 * Math.sin(2 * Math.PI * k / 256)]);
  assert.deepEqual(locuri(forma([cerc(11)]), 'locas'), []);
  assert.equal(locuri(forma([cerc(11.04)]), 'locas').length, 1);
});

test('fâșia de 7,8 × 31,8 e placa 1 × 4: patru celule, cu știfturile mici între ele', () => {
  const p = forma([drept(0.1, 0.1, 7.9, 31.9)]);
  const placa = L.construieste({ tip: 'caramida', celule: celule(1, 4), placi: 1, stifturi: false }) as Cu;
  assert.deepEqual(locuri(p, 'locas'), locuri(placa, 'locas'));
  const diferite = puncte(800, [-0.5, -0.5, -0.3], [8.3, 32.3, 3.5]).filter((q) => plin(p, q) !== plin(placa, q));
  assert.deepEqual(diferite.map((q) => q.map(r3)), []);
  // știfturile mici: la mijlocul dintre două celule, de rază 1,5
  for (const y of [7.9, 15.9, 23.9]) assert.deepEqual([[3.9, y, 1], [3.9, y + 1.4, 1], [3.9, y + 1.6, 1]].map((q) => plin(p, q as P3)), [true, true, false], `știftul mic de la ${y}`);
  for (const q of locuri(p, 'locas')) assert.ok(tinut(p, q), `știftul de sub ${q} e ținut din două părți`);
});

test('grila: celulele întâi, apoi știfturile; grila foii la 4 + 8k mm', () => {
  // 24 × 8: centrată, cu un loc în mijloc pe x (4, 12, 20) încap trei celule; „între” (0, 8, 16, 24) doar două
  assert.deepEqual(locuri(forma([drept(0, 0, 24, 8)]), 'locas'), grila([4, 12, 20], [4]));
  const c = [drept(3, 0, 35, 16)];
  assert.deepEqual(locuri(forma(c, { grila: 'foaie' }), 'locas'), grila([9, 17, 25], [4, 12]));
  assert.deepEqual(locuri(forma(c), 'locas'), grila([4, 12, 20, 28], [4, 12]));
  // pe fâșia de 14,5 × 8,5: o celulă în mijloc (7,25) bate două știfturi (3,25 și 11,25)
  const f = forma([drept(0, 0, 14.5, 8.5)], { stifturi: 'da' });
  assert.deepEqual(locuri(f, 'locas'), [[7.25, 4.25]]);
  assert.deepEqual(locuri(f, 'stift'), [[7.25, 4.25]]);
});

test('grosimea: la 3,1 mm golul are 2,1, la 3,0 forma e plină, cu avertismentul; la 9,6 golul are 8,6', () => {
  const c = [drept(0, 0, 16, 32)];
  const prag = forma(c, { grosime: 3.1 });
  assert.equal(locuri(prag, 'locas').length, 8);
  assert.deepEqual([...new Set(simplu(prag.prinderi).map((q) => r3(q.lung)))], [2.1]);
  const subtire = forma(c, { grosime: 3.0, stifturi: 'da' });
  assert.deepEqual(locuri(subtire, 'locas'), []);
  assert.equal(locuri(subtire, 'stift').length, 8);
  assert.deepEqual(simplu(subtire.avert), [SUBTIRE]);
  assert.equal(plin(subtire, [4, 4, 1]), true, 'prea subțire: plină');
  const gros = forma(c, { grosime: 9.6 });
  assert.deepEqual([...new Set(simplu(gros.prinderi).map((q) => r3(q.lung)))], [8.6]);
  assert.deepEqual([[4, 4, 8.5], [4, 4, 8.7], [8 + 2.75, 8, 8.5]].map((q) => plin(gros, q as P3)), [false, true, true]);
  // un profil cu știftul de 2,6 (locașul urmează: 2,8) cere 3,8 mm
  try {
    Lf.seteaza(Lf.inaltimi({ stift_h: 2.6 }));
    assert.deepEqual(locuri(forma(c, { grosime: 3.7 }), 'locas'), []);
    assert.equal(locuri(forma(c, { grosime: 3.8 }), 'locas').length, 8);
  } finally { Lf.seteaza(null); }
});

test('calibrarea: cu varianta de locaș 5 (jocul 0,2), peretele și tuburile se subțiază cu jocul, ca la cărămizi', () => {
  try {
    Lf.seteaza({ varianta_locas: 5 });
    const p = forma([drept(0.1, 0.1, 15.9, 31.9)]);
    const placa = L.construieste({ tip: 'caramida', celule: celule(2, 4), placi: 1, stifturi: false }) as Cu;
    const diferite = puncte(1000, [-0.5, -0.5, -0.3], [16.3, 32.3, 3.5]).filter((q) => plin(p, q) !== plin(placa, q));
    assert.deepEqual(diferite.map((q) => q.map(r3)), []);
    // peretele, gros de 1,3 (față de colțul piesei, de la 0 la 1,3); tubul de la (7,9, 7,9), cu marginea la 3,06
    assert.deepEqual([[1.25, 16, 1], [1.35, 16, 1], [7.9 + 3.0, 7.9, 1], [7.9 + 3.1, 7.9, 1]].map((q) => plin(p, q as P3)), [true, false, true, false]);
  } finally { Lf.seteaza(null); }
});

test('găurile: pătratul 40 cu gaura 16: un inel de celule, gaura trece, cu perete în jur; insula își are celula', () => {
  const p = forma([drept(0, 0, 40, 40), drept(12, 12, 28, 28)]);
  const pe = [4, 12, 20, 28, 36];
  assert.deepEqual(locuri(p, 'locas'), grila(pe, pe).filter(([x, y]) => !([12, 20, 28].includes(x) && [12, 20, 28].includes(y))));
  for (const z of [0.5, 1.5, 2.5, 3]) assert.equal(plin(p, [20, 20, z]), false, `gaura e goală la ${z} mm`);
  // golul inelului: de la 1,5 la 6,5; peretele din jurul găurii, de la 6,5 la 12
  assert.deepEqual([[1.4, 20, 1], [1.6, 20, 1], [6.4, 20, 1], [6.6, 20, 1], [11.9, 20, 1], [12.1, 20, 1]].map((q) => plin(p, q as P3)), [true, false, false, true, true, false]);
  for (const q of locuri(p, 'locas')) assert.ok(tinut(p, q), `știftul de sub ${q} e ținut din două părți`);
  // în colțurile dinăuntru ale inelului se întâlnesc doar trei celule: niciun tub (la 2,7 de fiecare colț, unde ar fi peretele
  // lui, e gol)
  for (const q of [[5.5, 7, 1], [34.5, 7, 1], [5.5, 33, 1], [34.5, 33, 1]] as P3[]) assert.equal(plin(p, q), false, `niciun tub între trei celule (${q})`);
  // pătratul 30, gaura 20, insula 10: doar insula are o celulă; inelul de 5 mm rămâne plin
  const ins = forma([drept(0, 0, 30, 30), drept(5, 5, 25, 25), drept(10, 10, 20, 20)]);
  assert.deepEqual(locuri(ins, 'locas'), [[15, 15]]);
  assert.deepEqual([[2.5, 15, 1], [7.5, 15, 1], [11, 15, 1], [15, 15, 1], [15, 15, 2.5]].map((q) => plin(ins, q as P3)), [true, false, true, false, true]);
});

test('plasa: închisă, fără fețe întoarse, fără muchii împărțite între corpuri', () => {
  const cazuri: [[number, number][][], Record<string, unknown>][] = [
    [[drept(0, 0, 16, 32)], {}],
    [[drept(0.1, 0.1, 15.9, 31.9)], { stifturi: 'da' }],
    [[drept(0, 0, 40, 40), drept(12, 12, 28, 28)], { stifturi: 'da', grila: 'foaie' }],
    [[drept(0, 0, 30, 30), drept(5, 5, 25, 25), drept(10, 10, 20, 20)], {}],
    [[drept(0, 0, 7.8, 31.8)], { grosime: 9.6 }],
  ];
  for (const [c, d] of cazuri) {
    const p = forma(c, d), r = plasa(p.tri);
    assert.deepEqual([r.deschise, r.negative], [0, 0], JSON.stringify(d));
    assert.equal(muchiiFaraPereche(p), 0, JSON.stringify(d));
  }
});

test('fără „Gol, cu tuburi”, forma e cea de azi; cu locașuri, cea din 18.58.0', () => {
  const c = [drept(0, 0, 20, 12)];
  for (const stifturi of ['nu', 'da']) {
    const azi = L.construieste({ tip: 'dinCvs2', contururi: c, grosime: 3.2, stifturi }) as Cu;
    for (const locasuri of ['nu', undefined, 'altceva', 'Tuburi']) {
      const p = L.construieste({ tip: 'dinCvs2', contururi: c, grosime: 3.2, stifturi, locasuri }) as Cu;
      assert.deepEqual(simplu(p.tri), simplu(azi.tri));
      assert.deepEqual(simplu(p.prinderi), simplu(azi.prinderi));
    }
  }
});

test('formaLocuri dă celulele, în coordonatele foii, și grosimea cerută de fundul gol (pentru editor)', () => {
  const c = [drept(3, 0, 35, 16)];
  const rel = (l: [number, number][]) => simplu(l).map(([x, y]): [number, number] => [r3(x - 3), r3(y)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const d of [{ stifturi: 'da', locasuri: 'tuburi' }, { locasuri: 'tuburi', grila: 'foaie' }]) {
    const l = Lf.formaLocuri({ contururi: c, grosime: 3.2, ...d }), p = forma(c, d);
    assert.deepEqual(rel(l.stifturi), locuri(p, 'stift'), JSON.stringify(d));
    assert.deepEqual(rel(l.locasuri), locuri(p, 'locas'), JSON.stringify(d));
    assert.equal(r3(l.grosimeMinima), 3.1);
  }
  // pe fâșia de 14,5 × 8,5: aceeași alegere a grilei ca piesa
  const f = Lf.formaLocuri({ contururi: [drept(0, 0, 14.5, 8.5)], grosime: 3.2, stifturi: 'da', locasuri: 'tuburi' });
  assert.deepEqual(simplu(f.stifturi).map(([x, y]) => [r3(x), r3(y)]), [[7.25, 4.25]]);
  // prea subțire: nicio celulă; cu locașuri, grosimea lor
  assert.deepEqual(simplu(Lf.formaLocuri({ contururi: c, grosime: 3.0, locasuri: 'tuburi' }).locasuri), []);
  assert.equal(r3(Lf.formaLocuri({ contururi: c, grosime: 3.2, locasuri: 'da' }).grosimeMinima), 2.9);
});
