/**
 * Îmbinările reliefului prin codul aplicației (ADR 0382, felia 22.B↑-2): cererea către worker făcută din document
 * (`cerereImbinare`, `src/app/reliefImbinari.ts`), apoi workerul, pe un relief mărit de 1,5 ori și rotit cu 25° pe foaie, iar
 * valorile pe hârtie. Grila are 40 × 24 de celule de 0,5 mm (W = 20, H = 12 mm ai grilei; pe foaie, 30 × 18).
 * - **Trecerea, liniară, cu reperele implicite** (ADR §4): A = 0 (stratul ales), B = 6, dau rampa z = 6 · (i + ½) / nx.
 * - **Trecerea radială, cu reperele implicite:** centrul grilei, raza jumătatea laturii mici: z = 6 · min(1, d / 6), cu d în
 *   mm ai grilei.
 * - **Trecerea între contururi:** cercurile R10 și R4 de pe foaie, alese în ordinea asta (ultimul e al doilea grup): z = 4 − 3t,
 *   t = (r − 4) / 6 între ele.
 * - **Îmbinarea spre contur:** cercul R8 de pe foaie, banda 4, h = 0, liniar, pe stratul de 3 mm: înăuntru 3 · min(1, d / 4).
 * - **Relieful pe vector:** o linie de pe foaie, de la (0, H / 2) la (W / 2, H / 2) ai grilei: stratul strâns de două ori pe
 *   lungime, peste toată înălțimea; dincolo de capătul ei, gol.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caiAlese, cerereImbinare, type AlegereImbinare } from '../../src/app/reliefImbinari.ts';
import { tintaStratForma } from '../../src/model/stratForma.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { aplica, strat, valori, type StratProba } from './ajutor-imbinari.ts';

const NX = 40, NY = 24, C = 0.5, W = NX * C, H = NY * C;
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
type Piesa = { id: string; radacina: unknown; operatii: [] };
type Instanta = { id: string; piesa: string; x: number; y: number; rotire: number };

/** Relieful (piesa `pr`, instanța `ir`, mărit de 1,5 ori, rotit cu 25°) cu straturile s1 și s2, plus piesele date. */
function document(s1: string, s2: string, piese: Piesa[] = [], instante: Instanta[] = []): Document {
  const d = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'pr', operatii: [], radacina: {
        tip: 'element', id: 'r', matrice: { a: 1.5, b: 0, c: 0, d: 1.5, e: 0, f: 0 },
        forma: { tip: 'relief', nx: NX, ny: NY, celula: C, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s1 }, { id: 's2', mod: 'aduna', vizibil: true, dale: s2 }] },
      },
    }, ...piese],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 18 }, instante: [{ id: 'ir', piesa: 'pr', x: 60, y: 40, rotire: 25 }, ...instante] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
/** Un cerc de rază R cu centrul în punctul (x, y) al foii. */
const cerc = (id: string, x: number, y: number, R: number): [Piesa, Instanta] => [
  { id: `p${id}`, operatii: [], radacina: { tip: 'element', id: `e${id}`, matrice: { ...ID }, forma: { tip: 'cerc', raza: R } } },
  { id, piesa: `p${id}`, x, y, rotire: 0 },
];
/** O cale deschisă prin punctele foii. */
const cale = (id: string, puncte: readonly (readonly [number, number])[]): [Piesa, Instanta] => [
  { id: `p${id}`, operatii: [], radacina: { tip: 'element', id: `e${id}`, matrice: { ...ID }, forma: { tip: 'cale', inchis: false, varfuri: puncte.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) } } },
  { id, piesa: `p${id}`, x: 0, y: 0, rotire: 0 },
];
const plin = (f: (i: number, j: number) => number): Float64Array => Float64Array.from({ length: NX * NY }, (_, k) => f(k % NX, Math.floor(k / NX)));
const date = (s: StratProba) => ({ mod: 'aduna' as const, vizibil: true, harta: s.harta, octeti: { ...s.octeti } });

/** Cererea făcută de aplicație, apoi workerul: valorile stratului nou. */
async function prinAplicatie(d: Document, alese: readonly string[], o: AlegereImbinare, A: StratProba, B?: StratProba): Promise<Float32Array> {
  const c = cerereImbinare(d, null, 'ir', 'r', alese, 's1', o);
  if (!c.ok) assert.fail(JSON.stringify(c));
  assert.equal(c.strat.id, 's1');
  if (B) assert.equal(c.cu?.id, 's2');
  const r = await reliefInBazin({ tip: 'imbinare', nx: NX, ny: NY, celula: C, celulaFoaie: c.celulaFoaie, strat: date(A), ...(B ? { cu: date(B) } : {}), imbinare: c.imbinare });
  return valori(r, NX, NY).v;
}
/** Matricea relievului pe foaie, din document: (u, v) ai grilei → foaie. */
function matrice(d: Document) {
  const el = elementeFoaie(d, 0).find((e) => e.nod === 'r');
  if (!el) assert.fail('relieful');
  return el.matrice;
}
const TOL = 2e-3;

test('trecerea liniară, cu reperele implicite: A = 0 la stânga, B = 6 la dreapta, rampa 6 (i + ½) / nx (și întoarsă)', async () => {
  const A = await strat(plin(() => 0), NX, NY), B = await strat(plin(() => 6), NX, NY), d = document(A.amprenta, B.amprenta);
  for (const intoarce of [false, true]) {
    const v = await prinAplicatie(d, ['ir'], { fel: 'trecere', cu: 's2', pondere: 'liniara', intoarce, profil: 'liniar' }, A, B);
    for (let k = 0; k < v.length; k++) {
      const p = ((k % NX) + 0.5) / NX, e = 6 * (intoarce ? 1 - p : p);
      assert.ok(Math.abs(v[k]! - e) <= TOL, `întoarsă ${intoarce}, ${k}: ${v[k]} față de ${e}`);
    }
  }
});

test('trecerea radială, cu reperele implicite: centrul grilei, raza jumătatea laturii mici; z = 6 · min(1, d / 6)', async () => {
  const A = await strat(plin(() => 0), NX, NY), B = await strat(plin(() => 6), NX, NY), d = document(A.amprenta, B.amprenta);
  const v = await prinAplicatie(d, ['ir'], { fel: 'trecere', cu: 's2', pondere: 'radiala', intoarce: false, profil: 'liniar' }, A, B);
  for (let k = 0; k < v.length; k++) {
    const u = ((k % NX) + 0.5) * C, w = (Math.floor(k / NX) + 0.5) * C, dist = Math.hypot(u - W / 2, w - H / 2), e = 6 * Math.min(1, dist / (Math.min(W, H) / 2));
    assert.ok(Math.abs(v[k]! - e) <= TOL, `${k}: ${v[k]} față de ${e}`);
  }
});

test('trecerea între contururi: cercurile R10 și R4 de pe foaie, alese în ordinea asta: z = 4 − 3t; fără al doilea strat, refuzul', async () => {
  const A = await strat(plin(() => 1), NX, NY), B = await strat(plin(() => 4), NX, NY), d0 = document(A.amprenta, B.amprenta);
  const [cx, cy] = aplica(matrice(d0), 10, 6);
  const [p1, i1] = cerc('c10', cx, cy, 10), [p2, i2] = cerc('c4', cx, cy, 4), d = document(A.amprenta, B.amprenta, [p1, p2], [i1, i2]);
  const v = await prinAplicatie(d, ['ir', 'c10', 'c4'], { fel: 'trecere', cu: 's2', pondere: 'contururi', intoarce: false, profil: 'liniar' }, A, B);
  const m = matrice(d);
  let intre = 0;
  for (let k = 0; k < v.length; k++) {
    const [x, y] = aplica(m, ((k % NX) + 0.5) * C, (Math.floor(k / NX) + 0.5) * C), r = Math.hypot(x - cx, y - cy);
    const t = r >= 10 ? 1 : r <= 4 ? 0 : (r - 4) / 6;
    if (t > 0 && t < 1) intre++;
    assert.ok(Math.abs(v[k]! - (4 - 3 * t)) <= TOL, `${k}: ${v[k]} la r = ${r}`);
  }
  assert.ok(intre > 100, `${intre} celule între cercuri`);
  const fara = cerereImbinare(d, null, 'ir', 'r', ['ir', 'c10', 'c4'], 's1', { fel: 'trecere', cu: 's1', pondere: 'liniara', intoarce: false, profil: 'lin' });
  assert.ok(!fara.ok && fara.fel === 'strat2', JSON.stringify(fara));
  const unGrup = cerereImbinare(d, null, 'ir', 'r', ['ir', 'c10'], 's1', { fel: 'trecere', cu: 's2', pondere: 'contururi', intoarce: false, profil: 'lin' });
  assert.ok(!unGrup.ok && unGrup.fel === 'contururi', JSON.stringify(unGrup));
});

test('îmbinarea spre contur: cercul R8 de pe foaie, banda 4, h = 0, liniar, pe 3 mm: înăuntru 3 · min(1, d / 4), afară neatins', async () => {
  const A = await strat(plin(() => 3), NX, NY), B = await strat(plin(() => 0), NX, NY), d0 = document(A.amprenta, B.amprenta);
  const [cx, cy] = aplica(matrice(d0), 10, 6);
  const [p1, i1] = cerc('c8', cx, cy, 8), d = document(A.amprenta, B.amprenta, [p1], [i1]);
  const c = cerereImbinare(d, null, 'ir', 'r', ['ir', 'c8'], 's1', { fel: 'contur', latime: 4, inaltime: 0, profil: 'liniar' });
  if (!c.ok) assert.fail(JSON.stringify(c));
  assert.ok(c.imbinare.fel === 'contur' && c.imbinare.latime === 4 && c.imbinare.inaltime === 0 && c.imbinare.profil === 'liniar', JSON.stringify(c.imbinare));
  const v = await prinAplicatie(d, ['ir', 'c8'], { fel: 'contur', latime: 4, inaltime: 0, profil: 'liniar' }, A);
  const m = matrice(d);
  let banda = 0;
  for (let k = 0; k < v.length; k++) {
    const [x, y] = aplica(m, ((k % NX) + 0.5) * C, (Math.floor(k / NX) + 0.5) * C), r = Math.hypot(x - cx, y - cy);
    if (Math.abs(r - 8) < 0.05) continue;
    const e = r >= 8 ? 3 : 3 * Math.min(1, (8 - r) / 4);
    if (r < 8 && r > 4) banda++;
    assert.ok(Math.abs(v[k]! - e) <= TOL, `${k}: ${v[k]} la r = ${r}, pe hârtie ${e}`);
  }
  assert.ok(banda > 100, `${banda} celule în bandă`);
});

test('relieful pe vector: linia de la (0, H / 2) la (W / 2, H / 2) a grilei, pusă pe foaie: stratul strâns de două ori pe lungime', async () => {
  const A = await strat(plin((i, j) => 0.5 + 0.1 * i + 0.03 * j), NX, NY), B = await strat(plin(() => 0), NX, NY), d0 = document(A.amprenta, B.amprenta);
  const m0 = matrice(d0), a = aplica(m0, 0, H / 2), b = aplica(m0, W / 2, H / 2);
  for (const puncte of [[a, b], [b, a]] as const) {
    const [p1, i1] = cale('v', puncte), d = document(A.amprenta, B.amprenta, [p1], [i1]);
    const v = await prinAplicatie(d, ['ir', 'v'], { fel: 'pe-vector', proportii: false }, A);
    for (let k = 0; k < v.length; k++) {
      const i = k % NX, j = Math.floor(k / NX);
      if (i >= NX / 2) { assert.ok(v[k] !== v[k], `(${i}, ${j}) trebuia gol, e ${v[k]}`); continue; }
      const e = 0.5 + 0.1 * (2 * i + 0.5) + 0.03 * j;
      assert.ok(Math.abs(v[k]! - e) <= TOL, `(${i}, ${j}): ${v[k]}, pe hârtie ${e}`);
    }
  }
  // Fără vector, ori cu două: refuzul ghidurilor.
  const [p1, i1] = cale('v', [a, b]), [p2, i2] = cale('w', [b, a]), d = document(A.amprenta, B.amprenta, [p1, p2], [i1, i2]);
  for (const alese of [['ir'], ['ir', 'v', 'w']]) {
    const r = cerereImbinare(d, null, 'ir', 'r', alese, 's1', { fel: 'pe-vector', proportii: false });
    assert.ok(!r.ok && r.fel === 'ghiduri', JSON.stringify(r));
  }
});

test('căile închise sunt vectori și ghiduri (felia 22.B↑-6): un cerc și o cale închisă cu „Închide”, pe vector; două cercuri, la anvelopă', async () => {
  // Stratul: banda de jos a grilei, 4 rânduri (2 mm ai grilei; 3 mm pe foaie, la scara 1,5). Inelul de pe foaie, de rază 6 din
  // centrul grilei, are aria 6π · 6 mm², adică 6π · 6 / 0,75² celule.
  const A = await strat(Float64Array.from({ length: NX * NY }, (_, k) => (Math.floor(k / NX) < 4 ? 1 + 0.1 * (k % NX) : NaN)), NX, NY);
  const B = await strat(plin(() => 0), NX, NY), m0 = matrice(document(A.amprenta, B.amprenta)), [cx, cy] = aplica(m0, W / 2, H / 2);
  const inel = (6 * Math.PI * 6) / (0.75 * 0.75), pline = (v: Float32Array): number => v.reduce((n, z) => (z === z ? n + 1 : n), 0);
  const poligon = (R: number, n: number): (readonly [number, number])[] => Array.from({ length: n }, (_, k) => [cx + R * Math.cos((2 * Math.PI * k) / n), cy + R * Math.sin((2 * Math.PI * k) / n)] as const);
  const inchisa = (id: string, puncte: readonly (readonly [number, number])[]): [Piesa, Instanta] => {
    const [p, i] = cale(id, puncte);
    return [{ ...p, radacina: { ...(p.radacina as object), forma: { tip: 'cale', inchis: true, varfuri: puncte.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) } } }, i];
  };
  const cazuri: [string, [Piesa, Instanta]][] = [['cercul', cerc('v', cx, cy, 6)], ['calea închisă (64 de laturi)', inchisa('v', poligon(6, 64))]];
  for (const [ce, [p, i]] of cazuri) {
    const d = document(A.amprenta, B.amprenta, [p], [i]);
    const v = await prinAplicatie(d, ['ir', 'v'], { fel: 'pe-vector', proportii: false }, A);
    assert.ok(Math.abs(pline(v) / inel - 1) < 0.04, `pe vector, ${ce}: ${pline(v)} celule, inelul ${inel.toFixed(0)}`);
  }
  // La anvelopă: cercurile R4 și R8, închise, în același sens: jos e cel din dreapta sensului (cel mare, la sensul trigonometric).
  const [p1, i1] = cerc('v', cx, cy, 4), [p2, i2] = cerc('w', cx, cy, 8), d = document(A.amprenta, B.amprenta, [p1, p2], [i1, i2]);
  const c = cerereImbinare(d, null, 'ir', 'r', ['ir', 'v', 'w'], 's1', { fel: 'anvelopa', ghidare: 'lungime' });
  assert.ok(c.ok, JSON.stringify(c));
  const v = await prinAplicatie(d, ['ir', 'v', 'w'], { fel: 'anvelopa', ghidare: 'lungime' }, A);
  const coroana = (Math.PI * (64 - 16)) / (0.75 * 0.75);
  assert.ok(Math.abs(pline(v) / coroana - 1) < 0.04, `anvelopa: ${pline(v)} celule, coroana ${coroana.toFixed(0)}`);
});

test('panoul numără căile ca cererea (felia 22.B↑-7): un model 3D, un text din mai multe contururi și o piesă cu două nu sunt căi; oricum ar fi alese, numărul e al lui caiAlese', async () => {
  const A = await strat(plin(() => 1), NX, NY), B = await strat(plin(() => 0), NX, NY);
  const grup = (id: string, copii: unknown[]): [Piesa, Instanta] => [{ id: `p${id}`, operatii: [], radacina: { tip: 'grup', id: `g${id}`, matrice: { ...ID }, copii } }, { id, piesa: `p${id}`, x: 0, y: 0, rotire: 0 }];
  const linie = (id: string, x0: number, y0: number, x1: number, y1: number): unknown => ({ tip: 'element', id, matrice: { ...ID }, forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: x0, y: y0 }, s: { tip: 'L' } }, { p: { x: x1, y: y1 }, s: { tip: 'L' } }] } });
  const model = { tip: 'model', retea: 'cd'.repeat(32), fisier: 'cub.stl', triunghiuri: 12, cutie: { min: [0, 0, 0], max: [20, 20, 20] }, asezare: { scara: [1, 1, 1] }, celula: 0.1, marime: [20, 20, 20] };
  const piese: [Piesa, Instanta][] = [
    cerc('c', 80, 60, 5), cale('l', [[40, 90], [120, 90]]),
    // „Textul”: trei trăsături într-o piesă; piesa-pereche: o cale și un pătrat; modelul 3D, singur; și un model cu o cale.
    grup('t', [linie('t1', 0, 0, 5, 0), linie('t2', 0, 2, 5, 2), linie('t3', 0, 4, 5, 4)]),
    grup('x', [linie('x1', 0, 0, 30, 0), { tip: 'element', id: 'x2', matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 4, inaltime: 4, razaColt: 0 } }]),
    grup('m', [{ tip: 'element', id: 'm1', matrice: { ...ID }, forma: model }]),
    grup('mc', [{ tip: 'element', id: 'mc1', matrice: { ...ID }, forma: model }, linie('mc2', 0, 0, 30, 10)]),
  ];
  const d = document(A.amprenta, B.amprenta, piese.map(([p]) => p), piese.map(([, i]) => i)), foaie = d.foi[0], lume = elementeFoaie(d, 0);
  const ids = piese.map(([, i]) => i.id);
  let judecate = 0;
  for (let masca = 0; masca < 1 << ids.length; masca++) {
    const alese = ['ir', ...ids.filter((_, k) => (masca >> k) & 1)];
    const t = tintaStratForma(d, foaie, alese);
    if (t.fel !== 'relief') assert.fail(`${alese.join(',')}: ${t.fel}`);
    assert.equal(t.cai, caiAlese(lume, alese, 'ir').length, alese.join(','));
    judecate++;
  }
  assert.equal(judecate, 64);
  // Pe nume: cercul, calea și piesa cu un model și o cale sunt căi; textul, perechea și modelul singur, nu.
  const t = tintaStratForma(d, foaie, ['ir', ...ids]);
  assert.ok(t.fel === 'relief' && t.cai === 3, JSON.stringify(t));
});
