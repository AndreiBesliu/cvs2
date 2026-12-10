/**
 * Proba nucleului modelelor 3D (ADR 0350, ADR 0351; felia 20.1↑b), judecat de oracolul scris înaintea lui
 * (`test/oracles/model3d.ts`, fără importuri din `src/`): rețeaua canonică și amprenta, cititorul STL (binar, ASCII,
 * refuzurile, plafonul), așezarea (la bit pe cele 24 de așezări drepte, cu toleranță pe unghiurile libere), grila și câmpul
 * conservativ (întreg și pe benzi), cu controalele lui negative, și drumul prin bazin (în Node, în proces).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  amprentaReteaO, asazaO, canonicO, cutieO, grilaO, judecaCampulO, octetiReteaO, scrieStlAsciiO, scrieStlBinarO, semisferaO, susFloat32O,
  trepteO, type AsezareO, type FataO,
} from '../oracles/model3d.ts';
import { amprentaRetea, canonic, octetiRetea, TRIUNGHIURI_MAXIME } from '../../src/model3d/retea.ts';
import { citesteStl } from '../../src/model3d/stl.ts';
import { asaza, cutieAsezata, motivAsezare, pregateste, type Asezare3D } from '../../src/model3d/asezare.ts';
import { campBanda, campConservativ, grilaModel, motivGrilaModel, susFloat32 } from '../../src/model3d/camp.ts';
import { modelInBazin } from '../../src/jobs/bazinModel.ts';
import { LATURA_PREVIZ } from '../../src/jobs/calculModel.ts';
import { umbreste } from '../../src/relief/umbrire.ts';

const TETRA = [0, 0, 0, 4, 0, 0, 0, 3, 0, 0, 0, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0, 0, 0, 2, 4, 0, 0, 4, 0, 0, 0, 0, 2, 0, 3, 0];
const FETE: readonly FataO[] = ['sus', 'jos', 'fata', 'spate', 'stanga', 'dreapta'];

/** Un generator mic, cu sămânță (mulberry32): corpusurile probei sunt aceleași la fiecare rulare. */
function hazard(samanta: number): () => number {
  let a = samanta >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function reteaLaIntamplare(n: number, samanta: number, marime = 20): number[] {
  const r = hazard(samanta), T: number[] = [];
  for (let k = 0; k < n; k++) {
    const x = r() * marime, y = r() * marime, z = r() * marime, d = 0.2 + r() * 6;
    for (let q = 0; q < 3; q++) T.push(x + (r() - 0.5) * d, y + (r() - 0.5) * d, z + (r() - 0.5) * d);
  }
  return T;
}

test('rețeaua canonică a nucleului e cea a oracolului: aceiași octeți, aceeași amprentă, aceleași triunghiuri scoase', async () => {
  const brut = [
    0.1, 0, -0, 1, 0, 0, 0, 1, 0,
    0, 0, 0, 1, 1, 1, 2, 2, 2,
    0, 0, 0, 0, 0, 0, 5, 5, 5,
    0, 0, 0, 1, 0, 0, 0, NaN, 0,
    0, 0, 0, 1, 0, 0, 0, Infinity, 0,
    0, 0, 0, 1e39, 0, 0, 0, 1, 0, // peste Float32: devine infinit
    5, 5, 5, 6, 5, 5, 5, 6, 5,
    ...reteaLaIntamplare(200, 1),
  ];
  const o = canonicO(brut), n = canonic(brut);
  assert.equal(n.scoase, o.scoase);
  assert.equal(n.scoase, 5);
  assert.deepEqual(octetiRetea(n.T), octetiReteaO(o.T));
  assert.equal(await amprentaRetea(n.T), amprentaReteaO(o.T));
  assert.ok(Object.is(n.T[2], 0), '−0 devine 0');
  // Canonicul unei rețele canonice e ea însăși.
  assert.deepEqual(canonic(n.T), { T: n.T, scoase: 0 });
});

test('STL binar și ASCII: aceeași rețea, aceeași amprentă ca oracolul; binarul care începe cu „solid” e binar', async () => {
  const T = canonicO([...TETRA, ...reteaLaIntamplare(50, 2)]).T, amprenta = amprentaReteaO(T);
  const b = citesteStl(scrieStlBinarO(T)), a = citesteStl(scrieStlAsciiO(T)), s = citesteStl(scrieStlBinarO(T, 'solid cu nume'));
  for (const [r, fel] of [[b, 'binar'], [a, 'ascii'], [s, 'binar']] as const) {
    assert.ok(r.ok);
    assert.equal(r.fel, fel);
    assert.equal(r.scoase, 0);
    assert.equal(await amprentaRetea(r.T), amprenta);
  }
});

test('STL ASCII: CRLF, taburi, BOM, exponenți, rânduri goale; triunghiurile degenerate și nefinite se numără', () => {
  const text = '﻿\r\n  solid piesa cu spatii\r\n'
    + 'facet normal 0 0 1\r\n outer loop\r\n\tvertex\t0 0 0\r\n\tvertex 1e1 0 0  \r\n\tvertex 0 1.5E+1 -2.5e-1\r\n endloop\r\nendfacet\r\n'
    + 'facet normal 0 0 1\n outer loop\n vertex 0 0 0\n vertex 1 1 1\n vertex 2 2 2\n endloop\nendfacet\n' // coliniar
    + 'facet normal 0 0 1\n outer loop\n vertex 0 0 0\n vertex nan 1 1\n vertex 2 0 2\n endloop\nendfacet\n' // nefinit
    + 'facet normal 0 0 1\n outer loop\n vertex 0 0 0\n vertex abc 1 1\n vertex 2 0 2\n endloop\nendfacet\n' // necitibil
    + 'facet normal 0 0 1\r outer loop\r vertex 1 2 3\r vertex 4 5 6\r vertex 7 8 10\r endloop\rendfacet\r' // doar CR
    + 'endsolid piesa cu spatii\r\n';
  const r = citesteStl(new TextEncoder().encode(text));
  assert.ok(r.ok);
  assert.equal(r.fel, 'ascii');
  assert.equal(r.scoase, 3);
  assert.deepEqual([...r.T], [0, 0, 0, 10, 0, 0, 0, 15, -0.25, 1, 2, 3, 4, 5, 6, 7, 8, 10]);
});

test('STL: refuzurile (nici binar, nici ASCII; vârfuri care nu fac triunghiuri; niciun triunghi rămas; plafonul)', () => {
  const motiv = (o: Uint8Array): string => { const r = citesteStl(o); assert.ok(!r.ok); return r.motiv; };
  const txt = (s: string): Uint8Array => new TextEncoder().encode(s);
  assert.equal(motiv(new Uint8Array(0)), 'format');
  assert.equal(motiv(txt('un text oarecare, nu un model')), 'format');
  assert.equal(motiv(txt('solidul meu\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\n')), 'format', '„solid” trebuie să fie un cuvânt');
  assert.equal(motiv(txt('solid a\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nvertex 0 0 1\nendsolid a\n')), 'format');
  assert.equal(motiv(txt('solid a\nendsolid a\n')), 'format');
  assert.equal(motiv(txt('solid a\nvertex 0 0 0 9\nvertex 1 0 0\nvertex 0 1 0\nendsolid a\n')), 'format', 'un rând cu patru numere nu e un vârf');
  // Un binar trunchiat (mărimea nu e 84 + 50 · n) nu e binar; fără „solid”, nu e nici ASCII.
  assert.equal(motiv(scrieStlBinarO(TETRA).subarray(0, 84 + 50 * 4 - 1)), 'format');
  // Un binar cu octeți în plus nu e binar (mărimea e exact 84 + 50 · n).
  const lung = new Uint8Array(84 + 50 * 4 + 3);
  lung.set(scrieStlBinarO(TETRA));
  assert.equal(motiv(lung), 'format');
  // „vertexa” nu e „vertex”: rândul nu e un vârf, deci rămân trei vârfuri, un triunghi.
  const aproape = citesteStl(txt('solid a\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nvertexa 5 5\nendsolid a\n'));
  assert.ok(aproape.ok && aproape.T.length === 9);
  // Toate triunghiurile degenerate.
  assert.equal(motiv(scrieStlBinarO([0, 0, 0, 1, 1, 1, 2, 2, 2])), 'fara-triunghiuri');
  assert.equal(motiv(txt('solid a\nvertex 0 0 0\nvertex 1 1 1\nvertex 2 2 2\nendsolid a\n')), 'fara-triunghiuri');
  // Plafonul triunghiurilor: judecat din antet, înaintea oricărei citiri (aici, cu un plafon mic, dat probei).
  const mare = citesteStl(scrieStlBinarO(TETRA), { triunghiuriMaxime: 3 });
  assert.deepEqual(mare, { ok: false, motiv: 'prea-mare', triunghiuri: 4 });
  const multe = citesteStl(scrieStlAsciiO(TETRA), { triunghiuriMaxime: 3 });
  assert.ok(!multe.ok && multe.motiv === 'prea-mare');
  assert.deepEqual(citesteStl(scrieStlBinarO(TETRA), { octetiMaximi: 100 }), { ok: false, motiv: 'prea-mare' });
  assert.equal(TRIUNGHIURI_MAXIME, 5_000_000);
});

test('așezarea: cele 24 de așezări drepte, unitatea, oglindirea și scara dau la bit rețeaua oracolului', () => {
  const T = canonicO([...TETRA, ...reteaLaIntamplare(40, 3)]).T;
  let cazuri = 0;
  for (const fata of FETE) {
    for (const tura of [0, 1, 2, 3] as const) {
      for (const rest of [{}, { unitate: 'inch', oglX: true }, { unitate: 'cm', oglY: true, scara: [2, 0.5, 3] }, { unitate: 'm', oglX: true, oglY: true }] as const) {
        const a = { fata, tura, ...rest } satisfies AsezareO;
        const o = asazaO(T, a), n = asaza(T, a);
        assert.deepEqual(n.T, o.T, JSON.stringify(a));
        assert.deepEqual(n.marime, o.marime);
        assert.deepEqual(cutieAsezata(T, pregateste(a)).marime, o.marime);
        cazuri++;
      }
    }
  }
  assert.equal(cazuri, 96);
});

test('așezarea cu unghiuri libere: sinusul și cosinusul proprii, la 1e-9 mm de oracol (care le ia din Math)', () => {
  const T = canonicO([...TETRA, ...reteaLaIntamplare(40, 4, 200)]).T, r = hazard(5);
  for (let k = 0; k < 40; k++) {
    const a = {
      fata: FETE[k % 6]!, tura: (k % 4) as 0 | 1 | 2 | 3, unghiuri: [(r() - 0.5) * 720, (r() - 0.5) * 720, (r() - 0.5) * 720],
      scara: [0.5 + r(), 0.5 + r(), 0.5 + r()], oglX: k % 3 === 0,
    } satisfies AsezareO;
    const o = asazaO(T, a), n = asaza(T, a);
    let abatere = 0;
    for (let q = 0; q < o.T.length; q++) abatere = Math.max(abatere, Math.abs(o.T[q]! - n.T[q]!));
    assert.ok(abatere < 1e-9, `abaterea ${abatere} la ${JSON.stringify(a)}`);
    for (let q = 0; q < 3; q++) assert.ok(Math.abs(o.marime[q]! - n.marime[q]!) < 1e-9);
  }
  // Un unghi 0 nu face nicio înmulțire: la bit ca fără unghiuri.
  assert.deepEqual(asaza(T, { unghiuri: [0, 0, 0] }).T, asaza(T, {}).T);
  // Rețeaua așezată stă în [0, L]: colțul de jos e exact 0, fără −0.
  const n = asaza(T, { unghiuri: [10, 20, 30] });
  for (let q = 0; q < 3; q++) {
    let min = Infinity;
    for (let k = q; k < n.T.length; k += 3) min = Math.min(min, n.T[k]!);
    assert.ok(Object.is(min, 0));
  }
});

test('așezarea: valorile din afara contractului se refuză cu motiv', () => {
  assert.equal(motivAsezare({}), null);
  assert.equal(motivAsezare({ fata: 'jos', tura: 3, unghiuri: [1, 2, 3], scara: [1, 2, 3], unitate: 'inch' }), null);
  const rau: Array<[Asezare3D, string]> = [
    [{ tura: 4 as never }, 'tura'], [{ tura: 1.5 as never }, 'tura'], [{ fata: 'lateral' as never }, 'fata'], [{ unitate: 'km' as never }, 'unitate'],
    [{ unghiuri: [0, NaN, 0] }, 'unghiuri'], [{ unghiuri: [0, 1e7, 0] }, 'unghiuri'], [{ scara: [1, 0, 1] }, 'scara'], [{ scara: [1, -1, 1] }, 'scara'],
    [{ scara: [1, Infinity, 1] }, 'scara'],
  ];
  for (const [a, m] of rau) assert.equal(motivAsezare(a), m, JSON.stringify(a));
});

test('grila: ⌈L / c⌉ celule, cel puțin una; celula și latura în marginile contractului', () => {
  for (const [m, c] of [[[10, 20, 5], 1], [[10.0001, 0, 5], 1], [[0.3, 0.7, 1], 0.25], [[100, 60, 18], 0.37]] as const) {
    assert.deepEqual(grilaModel(m, c), grilaO(m, c));
  }
  assert.equal(motivGrilaModel([10, 10, 1], 0.1), null);
  assert.equal(motivGrilaModel([10, 10, 1], 0.0009), 'celula');
  assert.equal(motivGrilaModel([10, 10, 1], 100.5), 'celula');
  assert.equal(motivGrilaModel([10, 10, 1], NaN), 'celula');
  assert.equal(motivGrilaModel([8192, 10, 1], 1), null);
  assert.equal(motivGrilaModel([8192.5, 10, 1], 1), 'latura');
  assert.equal(motivGrilaModel([10, 82000, 1], 10), 'latura');
});

test('rotunjirea în sus la Float32 e cea a oracolului', () => {
  const r = hazard(6);
  for (const v of [0, 1, -1, 0.1, -0.1, 1e-50, -1e-50, 16777217, -16777217, 3.4e38, ...Array.from({ length: 2000 }, () => (r() - 0.5) * 10 ** Math.floor(r() * 12 - 6))]) {
    assert.ok(Object.is(susFloat32(v), susFloat32O(v)), String(v));
    assert.ok(susFloat32(v) >= v);
  }
});

test('câmpul conservativ pe hârtie: cutia, treptele și peretele subțire, la celula de 1 mm', () => {
  // Cutia 10 × 6 × 4: toate celulele la 4.
  const cutie = campConservativ(canonicO(cutieO(0, 0, 0, 10, 6, 4)).T, {}, 1);
  assert.deepEqual([cutie.nx, cutie.ny, cutie.marime], [10, 6, [10, 6, 4]]);
  assert.ok(cutie.v.every((z) => z === 4));
  // Treptele (4 terase concentrice pe o bază de 40, cu pasul de 5 și înălțimea de 3): o celulă ia cea mai înaltă terasă pe
  // care o atinge, deci celula de lângă peretele unei terase ia deja terasa (pătratul ei închis atinge peretele).
  const tr = campConservativ(canonicO(trepteO(4, 40, 5, 3)).T, {}, 1);
  assert.deepEqual([tr.nx, tr.ny], [40, 40]);
  const terasa = (i: number): number => Math.min(4, Math.floor(Math.min(i + 1, 40 - i) / 5) + 1);
  for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) assert.equal(tr.v[j * 40 + i], 3 * Math.min(terasa(i), terasa(j)), `celula ${i}, ${j}`);
  assert.equal(tr.v[4 * 40 + 4], 6, 'celula [4, 5]² atinge terasa a doua, care începe la 5');
  assert.equal(tr.v[3 * 40 + 3], 3);
  // Un perete de 0,01 mm, înalt de 5, în mijlocul unei celule, peste o placă de 0,5: celula lui e 5, vecinele 0,5.
  const P = canonicO([...cutieO(0, 0, 0, 5, 3, 0.5), ...cutieO(2.495, 0, 0.5, 2.505, 3, 5)]).T;
  const p = campConservativ(P, {}, 1);
  assert.deepEqual([...p.v.subarray(0, 5)], [0.5, 0.5, 5, 0.5, 0.5]);
});

test('câmpul conservativ: judecat de oracol pe rețele la întâmplare, pe semisferă și pe așezări; golul e NaN', () => {
  const cazuri: Array<[string, number[], AsezareO, number]> = [
    ['la întâmplare, 1 mm', reteaLaIntamplare(300, 7), {}, 1],
    ['la întâmplare, 0,37 mm', reteaLaIntamplare(120, 8, 8), {}, 0.37],
    ['la întâmplare, celula mare', reteaLaIntamplare(200, 9), {}, 7.5],
    ['triunghiuri mari', reteaLaIntamplare(30, 10, 3).map((v) => v * 9), {}, 1],
    ['semisfera R15', semisferaO(15, 20, 20, 12, 24), {}, 1],
    ['semisfera, așezată', semisferaO(15, 20, 20, 8, 16), { fata: 'fata', tura: 1, unghiuri: [12, -7, 33], scara: [1, 0.5, 1.5] }, 0.8],
    ['tetraedrul în inch', TETRA, { unitate: 'inch', fata: 'dreapta' }, 2.54],
    ['treptele, pe muchiile celulelor', trepteO(4, 40, 5, 3), {}, 2.5],
  ];
  let goluri = 0;
  for (const [nume, brut, a, c] of cazuri) {
    const T = canonicO(brut).T, r = campConservativ(T, a, c), o = asazaO(T, a);
    assert.deepEqual([r.nx, r.ny], [grilaO(o.marime, c).nx, grilaO(o.marime, c).ny], nume);
    // Oracolul judecă rețeaua lui așezată (cu Math), deci și așezarea nucleului e judecată aici.
    assert.deepEqual(judecaCampulO(o.T, c, r.nx, r.ny, r.v), [], nume);
    goluri += r.v.reduce((s, z) => s + (Number.isNaN(z) ? 1 : 0), 0);
  }
  assert.ok(goluri > 100, `câmpurile probei au și goluri: ${goluri}`);
});

test('câmpul pe benzi: orice împărțire pe rânduri dă exact câmpul întreg', () => {
  const T = canonicO([...reteaLaIntamplare(250, 11), ...semisferaO(8, 10, 10, 8, 16)]).T, a = { unghiuri: [5, 0, 0] } satisfies AsezareO, c = 0.9;
  const intreg = campConservativ(T, a, c), p = pregateste(a), cutie = cutieAsezata(T, p);
  for (const pas of [1, 3, 7, intreg.ny]) {
    const v = new Float32Array(intreg.nx * intreg.ny);
    for (let j0 = 0; j0 < intreg.ny; j0 += pas) {
      const j1 = Math.min(intreg.ny, j0 + pas);
      v.set(campBanda(T, p, cutie.min, c, intreg.nx, j0, j1), j0 * intreg.nx);
    }
    assert.deepEqual(v, intreg.v, `benzi de ${pas} rânduri`);
  }
});

test('bazinul modelului (în Node, în proces): citirea unui STL și câmpul pe benzi, prin granița workerului', async () => {
  const T = canonicO([...trepteO(4, 20, 2, 3), ...semisferaO(6, 30, 10, 6, 12)]).T;
  // Fișierul are în plus un triunghi coliniar: se scoate și se numără.
  const fisier = scrieStlBinarO([...T, 0, 0, 0, 1, 1, 1, 2, 2, 2]) as Uint8Array<ArrayBuffer>;
  const citit = await modelInBazin({ tip: 'citeste', format: 'stl', fisier });
  assert.ok(citit.tip === 'citeste' && citit.ok);
  assert.equal(citit.amprenta, amprentaReteaO(T));
  assert.equal(citit.triunghiuri, T.length / 9);
  assert.equal(citit.scoase, 1);
  assert.equal(citit.fel, 'binar');
  assert.deepEqual(citit.cutie, { min: [0, 0, 0], max: [36, 20, 12] });
  const a = { fata: 'sus', tura: 1 } satisfies AsezareO, o = asazaO(T, a), g = grilaO(o.marime, 1);
  const v = new Float32Array(g.nx * g.ny);
  for (let j0 = 0; j0 < g.ny; j0 += 16) {
    const b = await modelInBazin({ tip: 'camp', retea: citit.retea.slice(), asezare: a, celula: 1, j0, j1: Math.min(g.ny, j0 + 16) }, { transfera: true });
    assert.ok(b.tip === 'camp' && b.ok);
    assert.deepEqual([b.nx, b.ny, b.marime], [g.nx, g.ny, [...o.marime]]);
    v.set(b.v, j0 * g.nx);
  }
  assert.deepEqual(judecaCampulO(o.T, 1, g.nx, g.ny, v), []);
  // Refuzurile trec și ele prin graniță, ca date.
  const rau = await modelInBazin({ tip: 'citeste', format: 'stl', fisier: new TextEncoder().encode('nu e un model') as Uint8Array<ArrayBuffer> });
  assert.deepEqual(rau, { tip: 'citeste', ok: false, motiv: 'format' });
  const grila = await modelInBazin({ tip: 'camp', retea: citit.retea.slice(), asezare: {}, celula: 0.001, j0: 0, j1: 1 });
  assert.deepEqual(grila, { tip: 'camp', ok: false, motiv: 'latura' });
  const asez = await modelInBazin({ tip: 'camp', retea: citit.retea.slice(), asezare: { scara: [1, 0, 1] }, celula: 1, j0: 0, j1: 1 });
  assert.deepEqual(asez, { tip: 'camp', ok: false, motiv: 'scara' });
  const banda = await modelInBazin({ tip: 'camp', retea: citit.retea.slice(), asezare: {}, celula: 1, j0: 5, j1: 500 });
  assert.deepEqual(banda, { tip: 'camp', ok: false, motiv: 'banda' });
});

test('previzualizarea: grila la celula cerută, umbrirea la cel mult LATURA_PREVIZ pe latură, golul transparent', async () => {
  const T = canonicO(trepteO(4, 40, 5, 3)).T;
  const p = await modelInBazin({ tip: 'previzualizare', retea: new Float32Array(T), asezare: {}, celula: 0.01 });
  assert.ok(p.tip === 'previzualizare' && p.ok);
  // Grila a ceea ce se taie: la 0,01 mm, 4000 × 4000; previzualizarea: 40 / 1024 mm pe celulă, deci 1024 × 1024.
  assert.deepEqual([p.nx, p.ny], [4000, 4000]);
  assert.equal(p.celulaPreviz, 40 / LATURA_PREVIZ);
  assert.deepEqual([p.umbrit.latime, p.umbrit.inaltime], [1024, 1024]);
  assert.deepEqual(p.z, { min: 3, max: 12 });
  // O celulă cerută mai mare decât a previzualizării rămâne: grila se face la ea.
  const m = await modelInBazin({ tip: 'previzualizare', retea: new Float32Array(T), asezare: {}, celula: 1 });
  assert.ok(m.tip === 'previzualizare' && m.ok);
  assert.deepEqual([m.nx, m.ny, m.celulaPreviz, m.umbrit.latime], [40, 40, 1, 40]);
  // Un model cu goluri (semisfera pe masă, fără fund): colțurile cutiei nu au niciun triunghi, deci sunt transparente.
  const s = await modelInBazin({ tip: 'previzualizare', retea: new Float32Array(canonicO(semisferaO(10, 15, 15, 12, 24)).T), asezare: {}, celula: 1 });
  assert.ok(s.tip === 'previzualizare' && s.ok);
  assert.equal(s.umbrit.rgba[3], 0);
  const mij = 4 * (Math.floor(s.umbrit.inaltime / 2) * s.umbrit.latime + Math.floor(s.umbrit.latime / 2));
  assert.equal(s.umbrit.rgba[mij + 3], 255);
  // Refuzurile, ca la câmp.
  assert.deepEqual(await modelInBazin({ tip: 'previzualizare', retea: new Float32Array(T), asezare: {}, celula: 0 }), { tip: 'previzualizare', ok: false, motiv: 'celula' });
});

test('previzualizarea unei felii (ADR 0394 §4, felia 21.C↑c-3): umbrirea și Z-ul pe fereastra z′; golul rămâne transparent', async () => {
  const T = new Float32Array(canonicO(semisferaO(10, 15, 15, 12, 24)).T), felie = { jos: 4, sus: 7 };
  const p = await modelInBazin({ tip: 'previzualizare', retea: T.slice(), asezare: {}, celula: 1, felie });
  assert.ok(p.tip === 'previzualizare' && p.ok);
  // Pe hârtie: câmpul întreg, cu fereastra pusă pe celulele cu rețea (golul rămâne NaN, deci transparent).
  const f = campConservativ(T, {}, 1), w = Float32Array.from(f.v, (v) => (v === v ? Math.min(Math.max(v, felie.jos), felie.sus) - felie.jos : NaN));
  assert.deepEqual(p.z, { min: 0, max: 3 });
  assert.deepEqual([...p.umbrit.rgba], [...umbreste(w, f.nx, f.ny, 1).rgba]);
  assert.equal(p.umbrit.rgba[3], 0);
  // Fără felie, alt desen: vârful semisferei, la 10.
  const fara = await modelInBazin({ tip: 'previzualizare', retea: T.slice(), asezare: {}, celula: 1 });
  assert.ok(fara.tip === 'previzualizare' && fara.ok && fara.z?.max === 10);
});
