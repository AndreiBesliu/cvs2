/**
 * Locașurile dedesubt pe forma din cvs2 (ADR 0289, felia 3.Cv), pe plasa reală:
 * - câte un locaș rotund în fața de jos, pe aceeași grilă de 8 mm cu știfturile (centrată pe formă sau ca în foaia cvs2), doar
 *   unde stă întreg în material, cu 0,8 mm în jur: centrul pe material și la cel puțin raza locașului + 0,8 mm de orice margine;
 * - raza locașului e a știftului LEGO (2,4) plus jocul de locaș din calibrare (0,1 la varianta 3, 0,2 la varianta 5), deci la
 *   profilul implicit un locaș cere 2 · (2,5 + 0,8) = 6,6 mm;
 * - adâncimea e a profilului imprimantei (2,1 mm), cu 0,8 mm de material deasupra: forma are cel puțin 2,9 mm;
 * - cu grila centrată, dintre cele patru așezări, cea cu cele mai multe locașuri, apoi cu cele mai multe știfturi.
 * Valorile pe hârtie: 16 × 32 are 8 locașuri, sub cele 8 știfturi; 6,61 are unul, 6,59 niciunul; fâșia de 14,5 × 6,7 are două
 * știfturi singure, un locaș singur în mijloc, iar cu amândouă un locaș și un știft, unul peste altul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, plasa, plin, type P3, type Piesa } from './ajutor-plasa-lego.ts';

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
  L.construieste({ tip: 'dinCvs2', contururi, grosime: 3.2, locasuri: 'da', ...d }) as Cu;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Locurile unui fel de prindere (față de colțul piesei), în ordinea y, apoi x. */
const locuri = (p: Cu, fel: string): [number, number][] => simplu(p.prinderi).filter((c) => c.fel === fel)
  .map((c): [number, number] => [r3(c.p[0]), r3(c.p[1])]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
const grila = (xs: number[], ys: number[]): [number, number][] => ys.flatMap((y) => xs.map((x): [number, number] => [x, y]));
const NICIUNUL = 'Niciun locaș nu încape sub formă: un locaș cere un loc de 6,6 mm, cu 0,8 mm de material în jur.';
const SUBTIRE = 'Forma e prea subțire pentru locașuri: un locaș are 2,1 mm adâncime și cere 0,8 mm de material deasupra, deci forma trebuie să aibă cel puțin 2,9 mm.';

test('profilul implicit: locașul are Ø 5 (știftul de 4,8 și jocul de 0,1 pe rază) și 2,1 mm adâncime', () => {
  const P = simplu(Lf.parametri()), E = simplu(L.efective());
  assert.equal(r3(P.stift_d! / 2 + E.joc!), 2.5);
  assert.equal(P.locas_h, 2.1);
});

test('16 × 32 mm, oriunde în foaie: 8 locașuri, chiar sub cele 8 știfturi, fiecare o prindere oarbă de 2,1 mm, în jos', () => {
  for (const [x, y] of [[0, 0], [100, 50], [-37.3, 12.9]] as const) {
    const p = forma([drept(x, y, x + 16, y + 32)], { stifturi: 'da' });
    assert.deepEqual(locuri(p, 'locas'), grila([4, 12], [4, 12, 20, 28]), `la ${x}, ${y}`);
    assert.deepEqual(locuri(p, 'stift'), locuri(p, 'locas'), `la ${x}, ${y}: știfturile stau peste locașuri`);
    for (const c of simplu(p.prinderi).filter((q) => q.fel === 'locas')) {
      assert.deepEqual(c.d, [0, 0, -1]);
      assert.equal(r3(c.p[2]), 0);
      assert.equal(r3(c.lung), 2.1);
      assert.equal(c.orb, true);
    }
    assert.deepEqual(simplu(p.avert), []);
  }
});

test('pe plasă: locașul e gol cât raza lui (2,5), cu lemn în jur la 2,6 și deasupra, de la 2,2 mm', () => {
  const p = forma([drept(0, 0, 16, 32)]);
  for (const [x, y] of grila([4, 12], [4, 12, 20, 28])) {
    for (const z of [0.2, 1, 2]) {
      assert.equal(plin(p, [x, y, z]), false, `centrul (${x}, ${y}, ${z}) e gol`);
      assert.equal(plin(p, [x + 2.4, y, z]), false, `la 2,4 de centru e gol (${x}, ${y}, ${z})`);
      assert.equal(plin(p, [x + 2.6, y, z]), true, `la 2,6 de centru e lemn (${x}, ${y}, ${z})`);
      assert.equal(plin(p, [x, y - 2.6, z]), true, `la 2,6 de centru e lemn, pe y (${x}, ${y}, ${z})`);
    }
    for (const z of [2.2, 3]) assert.equal(plin(p, [x, y, z]), true, `deasupra locașului e lemn (${x}, ${y}, ${z})`);
  }
  // între locașuri, fața de jos e plină
  assert.equal(plin(p, [8, 8, 0.2]), true);
});

test('marginea: un pătrat de 6,61 mm are un locaș, în mijloc; unul de 6,59 niciunul, cu avertisment', () => {
  const unu = forma([drept(0, 0, 6.61, 6.61)]);
  assert.deepEqual(locuri(unu, 'locas'), [[3.305, 3.305]]);
  assert.deepEqual(simplu(unu.avert), []);
  const zero = forma([drept(0, 0, 6.59, 6.59)]);
  assert.deepEqual(locuri(zero, 'locas'), []);
  assert.deepEqual(simplu(zero.avert), [NICIUNUL]);
  // pe 6,5 mm, cu amândouă: știftul încape (6,4), locașul nu (6,6)
  const ambele = forma([drept(0, 0, 6.5, 6.5)], { stifturi: 'da' });
  assert.deepEqual(locuri(ambele, 'stift'), [[3.25, 3.25]]);
  assert.deepEqual(locuri(ambele, 'locas'), []);
  assert.deepEqual(simplu(ambele.avert), [NICIUNUL]);
});

test('grila: pe fâșia de 14,5 × 6,7, întâi locașurile, apoi știfturile', () => {
  const f = [drept(0, 0, 14.5, 6.7)];
  // doar știfturi (ca în ADR 0288): „între” pe x (3,25 de margine ≥ 3,2), în mijloc pe y
  const st = L.construieste({ tip: 'dinCvs2', contururi: f, grosime: 3.2, stifturi: 'da' }) as Cu;
  assert.deepEqual(locuri(st, 'stift'), [[3.25, 3.35], [11.25, 3.35]]);
  // doar locașuri: „între” ar fi la 3,25 < 3,3 de margine, deci unul singur, în mijloc
  assert.deepEqual(locuri(forma(f), 'locas'), [[7.25, 3.35]]);
  // amândouă: așezarea cu cele mai multe locașuri, deci un știft peste locaș, nu două știfturi fără niciun locaș
  const ambele = forma(f, { stifturi: 'da' });
  assert.deepEqual(locuri(ambele, 'locas'), [[7.25, 3.35]]);
  assert.deepEqual(locuri(ambele, 'stift'), [[7.25, 3.35]]);
  assert.deepEqual(simplu(ambele.avert), []);
});

test('grila foii: la 4 + 8k mm de colțul foii, ca știfturile', () => {
  const c = [drept(3, 0, 35, 16)];
  assert.deepEqual(locuri(forma(c, { grila: 'foaie' }), 'locas'), grila([9, 17, 25], [4, 12]));
  assert.deepEqual(locuri(forma(c), 'locas'), grila([4, 12, 20, 28], [4, 12]));
});

test('calibrarea: cu varianta de locaș 5 (jocul 0,2), raza e 2,6, iar 6,61 nu mai are niciun locaș', () => {
  try {
    Lf.seteaza({ varianta_locas: 5 });
    const p = forma([drept(0, 0, 16, 32)]);
    assert.equal(plin(p, [4 + 2.55, 4, 1]), false, 'la 2,55 de centru e gol');
    assert.equal(plin(p, [4 + 2.7, 4, 1]), true, 'la 2,7 de centru e lemn');
    assert.deepEqual(locuri(forma([drept(0, 0, 6.61, 6.61)]), 'locas'), []);
    assert.deepEqual(locuri(forma([drept(0, 0, 6.81, 6.81)]), 'locas'), [[3.405, 3.405]]);
  } finally { Lf.seteaza(null); }
});

test('grosimea: la 2,9 mm locașurile încap, la 2,8 niciunul, cu avertismentul; peste, au tot 2,1 mm', () => {
  const c = [drept(0, 0, 16, 32)];
  assert.equal(locuri(forma(c, { grosime: 2.9 }), 'locas').length, 8);
  const subtire = forma(c, { grosime: 2.8, stifturi: 'da' });
  assert.deepEqual(locuri(subtire, 'locas'), []);
  assert.equal(locuri(subtire, 'stift').length, 8);
  assert.deepEqual(simplu(subtire.avert), [SUBTIRE]);
  const gros = forma(c, { grosime: 5 });
  assert.deepEqual([...new Set(simplu(gros.prinderi).map((q) => r3(q.lung)))], [2.1]);
  assert.equal(plin(gros, [4, 4, 2.2]), true);
  // un profil cu știftul de 2,6 (locașul urmează: 2,8) cere 3,6 mm
  try {
    Lf.seteaza(Lf.inaltimi({ stift_h: 2.6 }));
    assert.deepEqual(locuri(forma(c, { grosime: 3.5 }), 'locas'), []);
    assert.equal(locuri(forma(c, { grosime: 3.6 }), 'locas').length, 8);
  } finally { Lf.seteaza(null); }
});

test('găurile: pătratul 40 cu gaura 16 are 16 locașuri, niciunul la mai puțin de 3,3 mm de gaură; insula își are locașul', () => {
  const p = forma([drept(0, 0, 40, 40), drept(12, 12, 28, 28)]);
  const pe = [4, 12, 20, 28, 36];
  assert.deepEqual(locuri(p, 'locas'), grila(pe, pe).filter(([x, y]) => !([12, 20, 28].includes(x) && [12, 20, 28].includes(y))));
  for (const [x, y] of locuri(p, 'locas')) {
    const dx = Math.max(12 - x, 0, x - 28), dy = Math.max(12 - y, 0, y - 28);
    assert.ok(Math.hypot(dx, dy) >= 3.3 - 1e-9, `${x}, ${y}`);
  }
  // pe plasă, gaura trece prin toată forma, și prin stratul locașurilor
  for (const z of [0.5, 1.5, 2.5, 3]) assert.equal(plin(p, [20, 20, z]), false, `gaura e goală la ${z} mm`);
  assert.equal(plin(p, [10, 20, 1]), true, 'lângă gaură e lemn, în stratul locașurilor');
  // o gaură de 2 × 2 lângă un locaș: rămân 7 (centrul (20, 12) e la √2 ≈ 1,41 de colțul găurii)
  const q = forma([drept(0, 0, 32, 16), drept(17, 9, 19, 11)]);
  assert.deepEqual(locuri(q, 'locas'), grila([4, 12, 20, 28], [4, 12]).filter(([x, y]) => !(x === 20 && y === 12)));
  // pătratul 30, gaura 20, insula 10: doar insula are loc (10 ≥ 6,6); inelul de 5 mm e prea îngust
  const ins = forma([drept(0, 0, 30, 30), drept(5, 5, 25, 25), drept(10, 10, 20, 20)]);
  assert.deepEqual(locuri(ins, 'locas'), [[15, 15]]);
  // pe plasă: inelul e plin, golul dintre inel și insulă e gol, insula e plină în jurul locașului ei, iar locașul, gol
  assert.deepEqual([[2.5, 15, 1], [7.5, 15, 1], [11, 15, 1], [15, 15, 1], [15, 15, 2.5]].map((q) => plin(ins, q as P3)), [true, false, true, false, true]);
});

test('plasa: închisă, fără fețe întoarse', () => {
  const cazuri: [[number, number][][], Record<string, unknown>][] = [
    [[drept(0, 0, 16, 32)], {}],
    [[drept(0, 0, 16, 32)], { stifturi: 'da' }],
    [[drept(0, 0, 40, 40), drept(12, 12, 28, 28)], { stifturi: 'da', grila: 'foaie' }],
    [[drept(0, 0, 30, 30), drept(5, 5, 25, 25), drept(10, 10, 20, 20)], {}],
  ];
  for (const [c, d] of cazuri) {
    const r = plasa(forma(c, d).tri);
    assert.deepEqual([r.deschise, r.negative], [0, 0]);
  }
});

test('fără „Cu locașuri”, forma e cea de azi: aceleași triunghiuri și aceleași prinderi', () => {
  const c = [drept(0, 0, 20, 12)];
  for (const stifturi of ['nu', 'da']) {
    const azi = L.construieste({ tip: 'dinCvs2', contururi: c, grosime: 3.2, stifturi }) as Cu;
    for (const locasuri of ['nu', undefined, 'altceva']) {
      const p = L.construieste({ tip: 'dinCvs2', contururi: c, grosime: 3.2, stifturi, locasuri }) as Cu;
      assert.deepEqual(simplu(p.tri), simplu(azi.tri));
      assert.deepEqual(simplu(p.prinderi), simplu(azi.prinderi));
    }
  }
});

test('formaLocuri dă aceleași locuri, în coordonatele foii, și grosimea cerută (pentru editor)', () => {
  const c = [drept(3, 0, 35, 16)];
  const rel = (l: [number, number][]) => simplu(l).map(([x, y]): [number, number] => [r3(x - 3), r3(y)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const d of [{ stifturi: 'da', locasuri: 'da' }, { locasuri: 'da', grila: 'foaie' }, { stifturi: 'da' }]) {
    const l = Lf.formaLocuri({ contururi: c, grosime: 3.2, ...d }), p = forma(c, { locasuri: 'nu', ...d });
    assert.deepEqual(rel(l.stifturi), locuri(p, 'stift'), JSON.stringify(d));
    assert.deepEqual(rel(l.locasuri), locuri(p, 'locas'), JSON.stringify(d));
    assert.equal(r3(l.grosimeMinima), 2.9);
  }
  // pe fâșia de 14,5: aceeași alegere a grilei ca piesa
  const f = Lf.formaLocuri({ contururi: [drept(0, 0, 14.5, 6.7)], grosime: 3.2, stifturi: 'da', locasuri: 'da' });
  assert.deepEqual(simplu(f.stifturi).map(([x, y]) => [r3(x), r3(y)]), [[7.25, 3.35]]);
  // prea subțire: niciun locaș
  assert.deepEqual(simplu(Lf.formaLocuri({ contururi: c, grosime: 2.8, locasuri: 'da' }).locasuri), []);
  assert.deepEqual(simplu(Lf.formaLocuri({ contururi: [], locasuri: 'da' })), { stifturi: [], locasuri: [], grosimeMinima: 2.9 });
});
