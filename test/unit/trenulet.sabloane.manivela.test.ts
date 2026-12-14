/**
 * Manivela cutiei de angrenaje (ADR 0284, partea E, „Ce n-a intrat” la 3.Ci; felia 3.Cy), în construcția gata
 * `constructieGata('angrenaje', valori)` a atelierului Easy 3Draw. Manivela nu e o piesă nouă (ADR 0284, 3.Cj-1): e făcută
 * din piesele atelierului, pe axul de intrare (al roții conducătoare a primei trepte), în fața primului perete:
 * - axul de intrare e cu un știft mai lung (W + 3) și iese în față cu 16 mm (nu 8); în spate, tot 8;
 * - lângă perete, bucșa ½ de azi; apoi grinda groasă, cu gaura de ax în prima gaură (deci învârte axul) și găuri rotunde în
 *   rest; apoi încă o bucșă ½, care ține grinda pe ax;
 * - în ultima gaură a grinzii, știftul Technic de 3, cu partea scurtă în grindă și cea lungă spre afară: mânerul;
 * - grinda stă cu mânerul în sus.
 * Brațul (de la axul de intrare la mâner) e cel mai lung, de 2 sau 3 găuri, care, rotit o tură întreagă, rămâne la cel
 * puțin 1 mm de masă și de fiecare ax vecin care iese în față (felia 3.Cy-2, după recenzia 47943573318): axul de intrare stă
 * la 3,2 + 9,6 · c + 5,8 mm de masă (c, cărămizile pereților sub cea Technic), capătul grinzii ajunge la brațul de
 * 8 · (n − 1) mm plus jumătatea lățimii ei (3,6), iar un ax vecin, la distanța D, se rotește și el, deci ocupă cercul cu
 * raza colțului crucii, √(2,375² + 0,875²) ≈ 2,531.
 * Pe hârtie: pereții de o cărămidă și cea Technic (rapoartele 1 : 1, 1 : 3, 1 : 9: roata cea mai mare are 24 de dinți) dau
 * axul la 18,6 mm, deci brațul de 8 mm (cu 16, capătul ar coborî la 18,6 − 16 − 3,6 = −1); cu roata de 40 (1 : 5, 1 : 25),
 * două cărămizi, axul la 28,2 și brațul de 16 (28,2 − 16 − 3,6 = 8,6; axul vecin, la 24: 24 − 2,531 − 19,6 = 1,87). La
 * 1 : 15, prima treaptă e 8 / 24, deci axul vecin e la 16 mm: cu 16, grinda ar trece prin capătul lui (16 − 2,531 − 19,6 < 0),
 * deci brațul e de 8 (16 − 2,531 − 11,6 = 1,87). Fața din afară a primului perete e
 * originea: bucșa de la perete în [0,1; 3,9], grinda în [4; 11,8], bucșa din afară în [11,9; 15,7], vârful axului la 16,
 * știftul în [3,9; 27,7] (partea scurtă, de 7,1, intră în grindă de la gulerul așezat în lamajul de 0,8).
 * Fără manivelă („nu”), construcția e cea de azi, octet cu octet (amprentele de mai jos, luate înaintea feliei).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { L, type Piesa, type Tri } from './ajutor-plasa-lego.ts';

type P3 = [number, number, number];
type Def = Record<string, unknown> & { tip: string };
type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type Asezare = { gw: number; gd: number; pivot: number[]; ax: boolean };
type Corp = Piesa & { ax: number[] | null; prinderi: Prindere[] };
type PiesaSablon = { def: Def; x: number; y: number; z: number; rot: number; culoare: string; prins?: { de: number; a: number; b: number; unghi: number; alunec: number } };
type Gata = { fel: string; nume: string; piese: PiesaSablon[]; avert: string[]; cote: Record<string, number> };
type Verificat = { piese: { prinsa: number[]; intra: number[]; pluteste: boolean; cade: boolean; rastoarna: boolean }[]; bucati: number };
const Lm = L as unknown as {
  constructieGata(fel: string, d?: Record<string, unknown>): Gata;
  construieste(d: Def): Corp;
  asezareModel(d: Def, corp?: Corp): Asezare;
  transfGrila(a: Asezare, x: number, y: number, z: number, rot: number): Transf;
  rezolvaModel(piese: readonly { id: string; grila: Transf; prinderi: readonly Prindere[]; prins?: { de: string; a: number; b: number; unghi?: number; alunec?: number } | null; liber?: Transf | null }[]): { T: Transf; fel: string }[];
  verificaModel(piese: readonly { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string }[], memo?: Map<string, boolean>): Verificat;
  seCiocnesc(a: readonly Tri[], b: readonly Tri[], T: Transf): boolean;
};

const corpuri = new Map<string, Corp>();
const fa = (d: Def): Corp => { const k = JSON.stringify(d); let c = corpuri.get(k); if (!c) { c = Lm.construieste(d); corpuri.set(k, c); } return c; };
const memo = new Map<string, boolean>();
const aplica = (T: Transf, p: readonly number[]): P3 => [0, 1, 2].map(i => T.m[3 * i]! * p[0]! + T.m[3 * i + 1]! * p[1]! + T.m[3 * i + 2]! * p[2]! + T.t[i]!) as P3;
const roteste = (T: Transf, v: readonly number[]): P3 => [0, 1, 2].map(i => T.m[3 * i]! * v[0]! + T.m[3 * i + 1]! * v[1]! + T.m[3 * i + 2]! * v[2]!) as P3;
const scalar = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const minus = (a: readonly number[], b: readonly number[]): P3 => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const aproape = (a: number, b: number, tol: number, ce: string) => assert.ok(Math.abs(a - b) <= tol, `${ce}: ${a} în loc de ${b}`);

function asezari(g: Gata): Transf[] {
  return Lm.rezolvaModel(g.piese.map((p, i) => {
    const c = fa(p.def), q = p.prins;
    return { id: `p${i}`, grila: Lm.transfGrila(Lm.asezareModel(p.def, c), p.x, p.y, p.z, p.rot), prinderi: c.prinderi,
      prins: q ? { de: `p${q.de}`, a: q.a, b: q.b, unghi: q.unghi, alunec: q.alunec } : null, liber: null };
  })).map(a => a.T);
}
const varfuri = (T: Transf, tri: readonly Tri[]): P3[] => tri.flatMap(t => t.map(q => aplica(T, q)));
/** Ce se cere oricărei construcții gata (ca în `trenulet.sabloane.test.ts`): prima piesă pe grilă, celelalte prinse de una de
 *  dinaintea lor; după verificare, fiecare piesă prinsă de alta, niciuna nu intră în alta, niciuna nu plutește, un singur
 *  grup; cea mai de jos atinge masa. */
function buna(g: Gata, ce: string): Transf[] {
  assert.equal(g.piese[0]!.prins, undefined, `${ce}: prima piesă stă pe grilă`);
  g.piese.slice(1).forEach((p, k) => assert.ok(p.prins && p.prins.de >= 0 && p.prins.de <= k, `${ce}: piesa ${k + 1} e prinsă de una de dinaintea ei`));
  const T = asezari(g), v = Lm.verificaModel(g.piese.map((p, i) => ({ T: T[i]!, tri: fa(p.def).tri, prinderi: fa(p.def).prinderi, cheie: JSON.stringify(p.def) })), memo);
  v.piese.forEach((p, i) => {
    const t = `${ce}: piesa ${i} (${g.piese[i]!.def.tip})`;
    assert.ok(p.prinsa.length > 0, `${t} nu e prinsă de nimic`);
    assert.deepEqual([...p.intra], [], `${t} intră în alte piese`);
    assert.equal(p.pluteste, false, `${t} plutește`);
    assert.equal(p.cade, false, `${t} ar cădea`);
    assert.equal(p.rastoarna, false, `${t} se răstoarnă`);
  });
  assert.equal(v.bucati, 1, `${ce}: un singur grup`);
  const jos = Math.min(...g.piese.map((p, i) => Math.min(...varfuri(T[i]!, fa(p.def).tri).map(q => q[2]))));
  assert.ok(jos >= -1e-9 && jos < 3.2, `${ce}: cea mai de jos piesă e la ${jos} mm de masă`);
  return T;
}
const indici = (g: Gata, tip: string) => g.piese.flatMap((p, i) => (p.def.tip === tip ? [i] : []));

/** Cutia de angrenaje, fără manivelă, cum o făcea motorul înaintea feliei 3.Cy: amprenta (primele 16 cifre ale SHA-256) a
 *  construcției întregi, ca JSON. */
const AZI: [string, string][] = [['1:1', 'b150c2425afbb9e5'], ['1:3', '9845c88b1c22ec4e'], ['1:5', 'a3233da2d3d96c5f'], ['1:9', '248bb88ad4f33bc0'],
  ['1:15', '6f1e3d0669cb5b93'], ['1:25', 'c205bcb2ca72cb0b']];
const amprenta = (g: Gata) => createHash('sha256').update(JSON.stringify(g)).digest('hex').slice(0, 16);
/** Pe hârtie, pentru fiecare raport: treptele, brațul manivelei (mm), înălțimea axului de intrare și distanțele (mm) de la
 *  axul de intrare la celelalte axe, din găurile peretelui (`RAPOARTE`, câte 8 mm pe gaură, pe același rând): 1 : 1 și 1 : 5,
 *  [0, 3]; 1 : 3, [0, 2]; 1 : 9, [0, 2, 4]; 1 : 15, [0, 2, 5]; 1 : 25, [0, 3, 6]. */
const BRAT: [string, number, number, number, number[]][] = [['1:1', 1, 8, 18.6, [24]], ['1:3', 1, 8, 18.6, [16]], ['1:9', 2, 8, 18.6, [16, 32]],
  ['1:5', 1, 16, 28.2, [24]], ['1:15', 2, 8, 28.2, [16, 40]], ['1:25', 2, 16, 28.2, [24, 48]]];
/** Raza cercului ocupat de un ax care se rotește: colțul crucii (diametrul 4,75, brațele late de 1,75). */
const R_AX = Math.hypot(4.75 / 2, 1.75 / 2);
/** Axul de intrare: cel al roții conducătoare a primei trepte; fața din afară a primului perete (originea) și direcția ei. */
function intrare(g: Gata, T: Transf[]): { ax: number; O: P3; n: P3 } {
  const ax = g.piese[indici(g, 'rotita')[0]!]!.prins!.de, pa = g.piese[ax]!.prins!, gura = fa(g.piese[pa.de]!.def).prinderi[pa.a]!;
  return { ax, O: aplica(T[pa.de]!, gura.p), n: roteste(T[pa.de]!, gura.d) };
}
/** Adâncimea (față de fața peretelui, spre afară) și distanța până la axul de intrare a unui punct. */
const cilindric = (q: readonly number[], O: P3, n: P3): [number, number] => {
  const w = minus(q, O), d = scalar(w, n);
  return [d, Math.hypot(...minus(w, n.map(x => x * d) as P3))];
};
/** Distanțele (mm) de la axul de intrare la celelalte axe (toate ies cu 8 mm în față), pe hârtie, din locul lor: până la linia
 *  de centru a fiecăruia, prin capătul lui (prinderea 0, `capatAx`, la [0, d / 2, d / 2] în piesă). Nu prin originea piesei:
 *  aceea e colțul cutiei crucii, la √2 · 2,375 ≈ 3,36 mm de centru (3.Cy-3, recenzia 47974694790), deci distanța ar fi ieșit
 *  oriunde în D ± 3,36, după cum e rotit axul condus (la 1 : 15, 18,53 în loc de 16). */
function vecini(g: Gata, T: Transf[]): number[] {
  const { ax, O, n } = intrare(g, T);
  return indici(g, 'ax').filter(i => i !== ax).map(i => cilindric(aplica(T[i]!, fa(g.piese[i]!.def).prinderi[0]!.p), O, n)[1]);
}
/** Rotirea cu unghiul u (radiani) în jurul dreptei prin O de direcție n (unitară), dusă după transformarea T. */
function rotit(T: Transf, O: P3, n: P3, u: number): Transf {
  const c = Math.cos(u), si = Math.sin(u), [x, y, z] = n;
  const R = [c + x * x * (1 - c), x * y * (1 - c) - z * si, x * z * (1 - c) + y * si,
    y * x * (1 - c) + z * si, c + y * y * (1 - c), y * z * (1 - c) - x * si,
    z * x * (1 - c) - y * si, z * y * (1 - c) + x * si, c + z * z * (1 - c)];
  const m = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => R[3 * i]! * T.m[j]! + R[3 * i + 1]! * T.m[3 + j]! + R[3 * i + 2]! * T.m[6 + j]!));
  const d = minus(T.t, O), t = [0, 1, 2].map(i => R[3 * i]! * d[0] + R[3 * i + 1]! * d[1] + R[3 * i + 2]! * d[2] + O[i]!);
  return { m, t };
}
/** B dus în coordonatele lui A (ca în `verificaModel`): A⁻¹ · B, pentru transformări rigide. */
function relativ(A: Transf, B: Transf): Transf {
  const mt = (i: number, j: number) => A.m[3 * j + i]!;
  const m = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => mt(i, 0) * B.m[j]! + mt(i, 1) * B.m[3 + j]! + mt(i, 2) * B.m[6 + j]!));
  const d = minus(B.t, A.t), t = [0, 1, 2].map(i => mt(i, 0) * d[0] + mt(i, 1) * d[1] + mt(i, 2) * d[2]);
  return { m, t };
}

test('fără manivelă, cutia de angrenaje e cea de azi, octet cu octet, la fiecare raport', () => {
  for (const [raport, amp] of AZI) assert.equal(amprenta(Lm.constructieGata('angrenaje', { raport, manivela: 'nu' })), amp, raport);
});

test('manivela, pe axul de intrare, în fața primului perete: bucșa, grinda pe ax, bucșa care o ține, știftul-mâner în sus; la cotele de pe hârtie', () => {
  for (const [raport, trepte, brat, zAx, departari] of BRAT) {
    const ce = `cutia ${raport}`, g = Lm.constructieGata('angrenaje', { raport }), fara = Lm.constructieGata('angrenaje', { raport, manivela: 'nu' });
    assert.deepEqual([...g.avert], [], ce);
    // implicit, cu manivelă; „da” e la fel
    assert.equal(JSON.stringify(Lm.constructieGata('angrenaje', { raport, manivela: 'da' })), JSON.stringify(g), `${ce}: „da” e implicitul`);
    const T = buna(g, ce);
    // în plus față de cutia fără manivelă: o bucșă, o grindă, un știft; aceleași roți, aceleași axe
    const tip = (x: Gata) => x.piese.map(p => p.def.tip).sort().join(',');
    assert.equal(tip(g), [...fara.piese.map(p => p.def.tip), 'bucsa', 'grinda', 'stiftTechnic'].sort().join(','), ce);
    assert.equal(indici(g, 'rotita').length, 2 * trepte, ce);
    // axul de intrare: cel al roții conducătoare a primei trepte; prins de prima cărămidă Technic (primul perete)
    const roata0 = indici(g, 'rotita')[0]!, ax = g.piese[roata0]!.prins!.de, pa = g.piese[ax]!.prins!, perete = pa.de;
    assert.equal(g.piese[ax]!.def.tip, 'ax', ce);
    const lat = 2 + trepte, axe = indici(g, 'ax');
    assert.equal(g.piese[ax]!.def.lung, lat + 3, `${ce}: axul de intrare, cu un știft mai lung`);
    for (const i of axe) if (i !== ax) assert.equal(g.piese[i]!.def.lung, lat + 2, `${ce}: celelalte axe, ca azi`);
    // fața din afară a peretelui: gura prinderii axului, cu direcția ei (spre afară)
    const gura = fa(g.piese[perete]!.def).prinderi[pa.a]!, O = aplica(T[perete]!, gura.p), n = roteste(T[perete]!, gura.d);
    aproape(O[2], zAx, 1e-9, `${ce}: axul de intrare deasupra mesei`);
    const intinde = (i: number): [number, number] => { const v = varfuri(T[i]!, fa(g.piese[i]!.def).tri).map(q => scalar(minus(q, O), n)); return [Math.min(...v), Math.max(...v)]; };
    const lateAx = (lat: number) => 8 * lat - 0.2;
    const [axJos, axSus] = intinde(ax);
    aproape(axSus, 16, 1e-9, `${ce}: axul iese în față cu 16`);
    aproape(axJos, -lateAx(lat) - 8, 1e-9, `${ce}: în spate, tot cu 8`);
    // bucșele de pe axul de intrare: cea de la perete, ca azi, și cea din afară
    const bucse = indici(g, 'bucsa').filter(i => g.piese[i]!.prins!.de === ax).map(intinde).sort((a, b) => a[0] - b[0]);
    assert.equal(bucse.length, 3, `${ce}: trei bucșe pe axul de intrare`);
    aproape(bucse[1]![0], 0.1, 1e-6, `${ce}: bucșa de la perete`); aproape(bucse[1]![1], 3.9, 1e-6, `${ce}: bucșa de la perete`);
    aproape(bucse[2]![0], 11.9, 1e-6, `${ce}: bucșa din afară`); aproape(bucse[2]![1], 15.7, 1e-6, `${ce}: bucșa din afară`);
    // grinda: groasă, pe ax prin gaura de ax (deci învârte axul), lungă cât brațul
    const gr = indice(g, 'grinda', ce), dg = g.piese[gr]!.def, pg = g.piese[gr]!.prins!;
    const celule = dg.celule as [number, number, string][];
    assert.equal(pg.de, ax, `${ce}: grinda e pe axul de intrare`);
    assert.equal(celule.length, brat / 8 + 1, `${ce}: grinda de ${brat / 8 + 1} găuri`);
    assert.equal(celule[0]![2], 'x', `${ce}: prima gaură e de ax`);
    for (const c of celule.slice(1)) assert.equal(c[2], 'r', `${ce}: restul, rotunde`);
    assert.notEqual(dg.groasa, false, `${ce}: grinda groasă`);
    assert.equal(fa(dg).prinderi[pg.b]!.fel, 'gauraAx', `${ce}: prinsă cu gaura de ax`);
    const [gJos, gSus] = intinde(gr);
    aproape(gJos, 4, 1e-6, `${ce}: grinda, de la 4`); aproape(gSus, 11.8, 1e-6, `${ce}: grinda, până la 11,8`);
    // mânerul: știftul de 3, prins în ultima gaură a grinzii, cu partea lungă spre afară
    const st = indice(g, 'stiftTechnic', ce), ps = g.piese[st]!.prins!;
    assert.equal(ps.de, gr, `${ce}: știftul e în grindă`);
    assert.equal(g.piese[st]!.def.lung, 3, `${ce}: știftul de 3`);
    assert.equal(fa(dg).prinderi[ps.a]!.fel, 'gauraStift', ce);
    const [sJos, sSus] = intinde(st);
    aproape(sJos, 3.9, 1e-6, `${ce}: știftul, de la 3,9`); aproape(sSus, 27.7, 1e-6, `${ce}: știftul, până la 27,7`);
    // mânerul în sus: gaura lui, deasupra axului, la brațul de pe hârtie
    const gaura = (k: number) => aplica(T[gr]!, fa(dg).prinderi[2 * k]!.p);
    const v = minus(gaura(celule.length - 1), gaura(0)), vPerp = minus(v, n.map(x => x * scalar(v, n)) as P3);
    aproape(vPerp[0], 0, 1e-9, `${ce}: mânerul în sus (x)`); aproape(vPerp[1], 0, 1e-9, `${ce}: mânerul în sus (y)`);
    aproape(vPerp[2], brat, 1e-9, `${ce}: brațul`);
    assert.equal(g.cote.manivela, brat, `${ce}: cota brațului`);
    // rotită o tură întreagă, manivela (grinda și știftul) rămâne la cel puțin 1 mm de masă: cel mai depărtat punct al ei de
    // axul de intrare e capătul grinzii, la brațul plus 3,6; cu o gaură în plus (dacă mai era loc de 3), ar atinge masa
    const departe = Math.max(...[gr, st].flatMap(i => varfuri(T[i]!, fa(g.piese[i]!.def).tri)).map(q => {
      const w = minus(q, O), u = minus(w, n.map(x => x * scalar(w, n)) as P3);
      return Math.hypot(...u);
    }));
    aproape(departe, brat + 3.6, 1e-6, `${ce}: capătul grinzii`);
    assert.ok(zAx - departe >= 1 - 1e-9, `${ce}: rotită, deasupra mesei cu ${zAx - departe}`);
    // și de axele vecine (3.Cy-2): capătul grinzii trece la cel puțin 1 mm de cercul fiecăruia; cu o gaură în plus (dacă mai
    // era loc de 3), ar atinge masa sau cel mai apropiat ax vecin
    const D = vecini(g, T), Dmin = Math.min(...D);
    assert.equal(D.length, trepte, `${ce}: axele vecine`);
    D.forEach((x, k) => aproape(x, departari[k]!, 1e-6, `${ce}: axul vecin ${k + 1}, de la axul de intrare (3.Cy-3)`));
    assert.ok(Dmin - R_AX - departe >= 1 - 1e-9, `${ce}: rotită, pe lângă axul vecin cu ${Dmin - R_AX - departe}`);
    if (brat < 16) assert.ok(zAx - (brat + 8 + 3.6) < 1 || Dmin - R_AX - (brat + 8 + 3.6) < 1, `${ce}: un braț mai lung ar atinge masa sau un ax vecin`);
    // cutia, în rest, aceeași: roțile, pe locul lor (ca în cutia fără manivelă)
    const Tf = asezari(fara), rf = indici(fara, 'rotita');
    indici(g, 'rotita').forEach((i, k) => {
      const a = aplica(T[i]!, [0, 0, 0]), b = aplica(Tf[rf[k]!]!, [0, 0, 0]);
      for (const j of [0, 1, 2]) aproape(a[j]!, b[j]!, 1e-9, `${ce}: roata ${k}, pe locul ei`);
      for (const j of [0, 1, 2, 3, 4, 5, 6, 7, 8]) aproape(T[i]!.m[j]!, Tf[rf[k]!]!.m[j]!, 1e-9, `${ce}: roata ${k}, la fel rotită`);
    });
  }
});

test('manivela rotită o tură întreagă (din 2° în 2°) nu intră în nicio altă piesă a cutiei, la niciun raport (3.Cy-2, recenzia 47943573318)', () => {
  for (const [raport] of BRAT) {
    const ce = `cutia ${raport}`, g = Lm.constructieGata('angrenaje', { raport }), T = asezari(g), { ax, O, n } = intrare(g, T);
    // ce se rotește cu manivela: grinda, știftul-mâner și bucșa din afară (cea care ține grinda)
    const gr = indice(g, 'grinda', ce), st = indice(g, 'stiftTechnic', ce);
    const bucsa = indici(g, 'bucsa').filter(i => g.piese[i]!.prins!.de === ax).reduce((a, b) => (cilindric(aplica(T[b]!, [0, 0, 0]), O, n)[0] > cilindric(aplica(T[a]!, [0, 0, 0]), O, n)[0] ? b : a));
    const roteste_ = new Set([gr, st, bucsa]), restul = g.piese.map((_, i) => i).filter(i => !roteste_.has(i) && i !== ax);
    // 1. pe hârtie, fără unghiuri: ce mătură manivela (grinda: adâncimea [4; 11,8], până la brațul plus 3,6; știftul:
    // [3,9; 27,7], la brațul ± 2,375; bucșa: [11,9; 15,7], până la 3,6) nu cuprinde niciun vârf al celorlalte piese
    const brat = g.cote.manivela!;
    for (const i of restul) for (const q of varfuri(T[i]!, fa(g.piese[i]!.def).tri)) {
      const [d, r] = cilindric(q, O, n), e = 1e-6;
      const inGrinda = d > 4 + e && d < 11.8 - e && r < brat + 3.6 - e;
      const inStift = d > 3.9 + e && d < 27.7 - e && Math.abs(r - brat) < 4.75 / 2 - e;
      const inBucsa = d > 11.9 + e && d < 15.7 - e && r < 3.6 - e;
      assert.ok(!inGrinda && !inStift && !inBucsa, `${ce}: un vârf al piesei ${i} (${g.piese[i]!.def.tip}) e în calea manivelei (adâncimea ${d}, raza ${r})`);
    }
    // 2. pe plase, cu judecata motorului (ca „intră în alta” din 3.Cg): manivela rotită din 2° în 2°, față de fiecare piesă
    const cutie = (Tq: Transf, i: number) => {
      const v = varfuri(Tq, fa(g.piese[i]!.def).tri);
      return [0, 1, 2].map(k => [Math.min(...v.map(q => q[k]!)), Math.max(...v.map(q => q[k]!))]);
    };
    const cutii = new Map(restul.map(i => [i, cutie(T[i]!, i)] as const));
    for (let k = 0; k < 180; k++) {
      const u = k * Math.PI / 90;
      for (const c of roteste_) {
        const Tc = rotit(T[c]!, O, n, u), bc = cutie(Tc, c);
        for (const i of restul) {
          const bi = cutii.get(i)!;
          if ([0, 1, 2].some(j => bc[j]![0]! > bi[j]![1]! + 0.5 || bi[j]![0]! > bc[j]![1]! + 0.5)) continue;
          assert.equal(Lm.seCiocnesc(fa(g.piese[c]!.def).tri, fa(g.piese[i]!.def).tri, relativ(Tc, T[i]!)), false,
            `${ce}: rotită cu ${2 * k}°, ${g.piese[c]!.def.tip} intră în piesa ${i} (${g.piese[i]!.def.tip})`);
        }
      }
    }
  }
});

test('manivela: o valoare necunoscută dă manivela, cu un avertisment; fără manivelă, nici cota ei', () => {
  const g = Lm.constructieGata('angrenaje', { raport: '1:3', manivela: 'poate' });
  assert.equal(g.avert.length, 1);
  assert.equal(JSON.stringify(g.piese), JSON.stringify(Lm.constructieGata('angrenaje', { raport: '1:3' }).piese));
  assert.equal(Lm.constructieGata('angrenaje', { raport: '1:3', manivela: 'nu' }).cote.manivela, undefined);
});

function indice(g: Gata, tip: string, ce: string): number {
  const l = indici(g, tip);
  assert.equal(l.length, 1, `${ce}: o singură piesă „${tip}”`);
  return l[0]!;
}
