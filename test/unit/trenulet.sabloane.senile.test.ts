/**
 * Macaraua pe șenile (ADR 0345, felia 3.Yb; ADR 0284, partea E: „alte construcții”, lăsate la 3.Ci), a șaptea construcție gata
 * a atelierului Easy 3Draw, `constructieGata('senile', valori)`, din piesele atelierului:
 * - șasiul: o placă L × W, cu câte o cărămidă Technic 1 × L sub marginea din față și sub cea din spate (șinele);
 * - două axe de W + 4 știfturi, în prima și în ultima gaură a șinelor, deci la D = 8 · (L − 2) mm unul de altul; pe fiecare
 *   capăt, un pinion de 10 dinți și o bucșă ½ lângă șină;
 * - pe fiecare parte, o șenilă închisă din n zale prinse una de alta, clemă pe bolț, pe pinioanele din față și din spate, cu
 *   bolțurile în scobituri (prinderile din 3.Ya). Cu pinioane egale, șenila întinsă e lungă de 2 · D + 12 · z, deci la D
 *   multiplu de 24 se închide exact, cu n = 10 + D / 6 zale (L = 8, 11, 14, 17: 18, 22, 26, 30);
 * - macaraua, piesele brațului de macara din 3.Ci, pe placă, pe al doilea știft din față al rândului W − 2.
 * Din felia 3.Ye, pinioanele pot avea și 14 dinți (LEGO 42529), cu n = 14 + D / 6 zale; atunci șasiul are 11, 14 sau 17
 * știfturi (la 8, cu D = 48 < 2 · (R + 1), vârfurile pinioanelor s-ar atinge), iar restul construcției urcă odată cu solul.
 * Valorile pe hârtie (R = 6 / sin(π / z), raza bolțurilor: 19,4164 la 10 dinți, 26,9638 la 14): distanța dintre axe D,
 * distanța dintre mijloacele
 * șenilelor 8 · (W + 4) − 0,2 − 4 (pinionul stă la capătul axului, cu mijlocul discului la 2 mm de vârf), solul (talpa
 * șenilelor, unde ies cel mai jos limbile zalelor care intră pe pinion) la R + 2,8 · sin(π / z) + 5,6 · cos(π / z) sub axe,
 * pivotul la 3,8 + 3,2 + 9,6 · (c − 1) + 5,8 deasupra axelor (șina, placa, stâlpul, gaura), vârful brațului ca la macara.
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
  SABLOANE: readonly string[];
  constructieGata(fel: string, d?: Record<string, unknown>): Gata;
  construieste(d: Def): Corp;
  asezareModel(d: Def, corp?: Corp): Asezare;
  transfGrila(a: Asezare, x: number, y: number, z: number, rot: number): Transf;
  rezolvaModel(piese: readonly { id: string; grila: Transf; prinderi: readonly Prindere[]; prins?: { de: string; a: number; b: number; unghi?: number; alunec?: number } | null; liber?: Transf | null }[]): { T: Transf; fel: string }[];
  verificaModel(piese: readonly { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string }[], memo?: Map<string, boolean>): Verificat;
};

const corpuri = new Map<string, Corp>();
const fa = (d: Def): Corp => { const k = JSON.stringify(d); let c = corpuri.get(k); if (!c) { c = Lm.construieste(d); corpuri.set(k, c); } return c; };
const memo = new Map<string, boolean>();
const aplica = (T: Transf, p: readonly number[]): P3 => [0, 1, 2].map(i => T.m[3 * i]! * p[0]! + T.m[3 * i + 1]! * p[1]! + T.m[3 * i + 2]! * p[2]! + T.t[i]!) as P3;
const aproape = (a: number, b: number, tol: number, ce: string) => assert.ok(Math.abs(a - b) <= tol, `${ce}: ${a} în loc de ${b}`);
const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

function asezari(g: Gata): Transf[] {
  return Lm.rezolvaModel(g.piese.map((p, i) => {
    const c = fa(p.def), q = p.prins;
    return { id: `p${i}`, grila: Lm.transfGrila(Lm.asezareModel(p.def, c), p.x, p.y, p.z, p.rot), prinderi: c.prinderi,
      prins: q ? { de: `p${q.de}`, a: q.a, b: q.b, unghi: q.unghi, alunec: q.alunec } : null, liber: null };
  })).map(a => a.T);
}
/** Cel mai de jos punct al plasei unei piese, așezată (cu bucle: plasele zalelor sunt mari). */
function jos(T: Transf, tri: readonly Tri[]): number {
  let z = Infinity;
  for (const t of tri) for (const q of t) z = Math.min(z, aplica(T, q)[2]);
  return z;
}
/** Ce se cere oricărei construcții gata (ca în `trenulet.sabloane.test.ts`). */
function buna(g: Gata, ce: string): Transf[] {
  assert.equal(g.piese[0]!.prins, undefined, `${ce}: prima piesă stă pe grilă`);
  g.piese.slice(1).forEach((p, k) => assert.ok(p.prins && p.prins.de >= 0 && p.prins.de <= k, `${ce}: piesa ${k + 1} e prinsă de una de dinaintea ei`));
  const T = asezari(g), v = Lm.verificaModel(g.piese.map((p, i) => ({ T: T[i]!, tri: fa(p.def).tri, prinderi: fa(p.def).prinderi, cheie: JSON.stringify(p.def) })), memo);
  v.piese.forEach((p, i) => {
    const t = `${ce}: piesa ${i} (${g.piese[i]!.def.tip}${g.piese[i]!.def.tip === 'senila' ? ' ' + String(g.piese[i]!.def.piesa ?? 'zala') : ''})`;
    assert.ok(p.prinsa.length > 0, `${t} nu e prinsă de nimic`);
    assert.deepEqual([...p.intra], [], `${t} intră în alte piese`);
    assert.equal(p.pluteste, false, `${t} plutește`);
    assert.equal(p.cade, false, `${t} ar cădea`);
    assert.equal(p.rastoarna, false, `${t} se răstoarnă`);
  });
  assert.equal(v.bucati, 1, `${ce}: un singur grup`);
  const z = Math.min(...g.piese.map((p, i) => jos(T[i]!, fa(p.def).tri)));
  assert.ok(z >= -1e-9 && z < 3.2, `${ce}: cea mai de jos piesă e la ${z} mm de masă`);
  return T;
}

// ---------------------------------------------------------------------------------------------------- pe hârtie
/** Raza bolțurilor pe un pinion de z dinți: coarda dintre două bolțuri e pasul zalei, 12. */
const razaDe = (z: number) => 6 / Math.sin(Math.PI / z);
/** Solul sub axe: raza bolțurilor, apoi limba zalei care intră pe pinion (2,8 mm dincolo de clemă, cu fața la 5,6 mm sub
 *  bolț), înclinată cu π / z. */
const solDe = (z: number) => razaDe(z) + 2.8 * Math.sin(Math.PI / z) + 5.6 * Math.cos(Math.PI / z);
function hartie(lung: number, lat: number, inalt: number, brat: number, unghi: number, z = 10) {
  const D = 8 * (lung - 2), u = (unghi * Math.PI) / 180, pivot = solDe(z) + 3.8 + 3.2 + 9.6 * (inalt - 1) + 5.8;
  return { D, zale: z + D / 6, ecartament: 8 * (lat + 4) - 0.2 - 4, pivot, raza: 8 * (brat - 1) * Math.cos(u), varf: pivot + 8 * (brat - 1) * Math.sin(u) };
}
// zala: bolțul (mijlocul barei) și clema (mijlocul celor două fălci), din prinderile ei
const ZALA: Def = { tip: 'senila' };
const mijloc = (c: Prindere): P3 => [c.p[0]! + (c.d[0]! * c.lung) / 2, c.p[1]! + (c.d[1]! * c.lung) / 2, c.p[2]! + (c.d[2]! * c.lung) / 2];
const boltZ = (): P3 => mijloc(fa(ZALA).prinderi.find(c => c.fel === 'bara')!);
const clemaZ = (): P3 => {
  const l = fa(ZALA).prinderi.filter(c => c.fel === 'clema').map(mijloc), n = l.length;
  return [l.reduce((s, q) => s + q[0], 0) / n, l.reduce((s, q) => s + q[1], 0) / n, l.reduce((s, q) => s + q[2], 0) / n];
};
/** Mijlocul discului unui pinion, din scobiturile lui (centrul poligonului lor, la mijlocul fiecăreia). */
function centruPinion(T: Transf, def: Def): P3 {
  const l = fa(def).prinderi.filter(c => c.fel === 'scobitura').map(c => aplica(T, mijloc(c))), n = l.length;
  return [l.reduce((s, q) => s + q[0], 0) / n, l.reduce((s, q) => s + q[1], 0) / n, l.reduce((s, q) => s + q[2], 0) / n];
}

test('macaraua pe șenile e a șaptea construcție gata, după pod; implicit 11 × 6, stâlpul de 4, brațul de 9 la 45°, fără avertismente', () => {
  assert.deepEqual([...Lm.SABLOANE], ['sasiu', 'angrenaje', 'macara', 'barca', 'ventilator', 'pod', 'senile']);
  const g = Lm.constructieGata('senile');
  assert.equal(g.nume, 'Macara pe șenile');
  assert.deepEqual([...g.avert], []);
  const h = hartie(11, 6, 4, 9, 45);
  for (const k of ['ampatament', 'zale', 'ecartament', 'pivot', 'raza', 'varf'] as const)
    aproape(g.cote[k]!, k === 'ampatament' ? h.D : h[k], 1e-6, `cota ${k}`);
  // placa, două șine, două axe, patru pinioane, patru bucșe, 2 × 22 de zale; macaraua: trei cărămizi, vârful Technic,
  // știftul, grinda, axul, fulia și bucșa
  const tipuri = new Map<string, number>();
  for (const p of g.piese) { const k = p.def.tip + (p.def.tip === 'senila' ? ' ' + String(p.def.piesa ?? 'zala') : ''); tipuri.set(k, (tipuri.get(k) ?? 0) + 1); }
  assert.deepEqual(Object.fromEntries([...tipuri].sort()), { ax: 3, bucsa: 5, caramida: 4, caramidaTechnic: 3, fulie: 1, grinda: 1, 'senila pinion': 4, 'senila zala': 44, stiftTechnic: 1 });
  assert.equal(g.piese.length, 66);
});

/** Ce se cere macaralei pe șenile: totul prins, fără ciocniri; șenilele închise pe pinioanele de z dinți, cu bolțurile în
 *  scobituri; cotele pe hârtie, măsurate și pe plasă. */
function verificaSenile(lung: number, lat: number, inalt: number, brat: number, unghi: number, z: number) {
  const ce = `${lung} × ${lat}, pinioanele de ${z}, stâlpul de ${inalt}, brațul de ${brat} la ${unghi}°`;
  const g = Lm.constructieGata('senile', { lung, lat, inalt, brat, unghi, ...(z === 10 ? {} : { dinti: z }) }), R = razaDe(z), SOL = solDe(z);
  assert.deepEqual([...g.avert], [], ce);
  const T = buna(g, ce), h = hartie(lung, lat, inalt, brat, unghi, z);
  aproape(g.cote.ampatament!, h.D, 1e-9, `${ce}: distanța dintre axe`);
  aproape(g.cote.zale!, h.zale, 0, `${ce}: zalele pe șenilă`);
  aproape(g.cote.ecartament!, h.ecartament, 1e-9, `${ce}: distanța dintre șenile`);
  for (const k of ['pivot', 'raza', 'varf'] as const) aproape(g.cote[k]!, h[k], 1e-6, `${ce}: ${k}`);
  // pinioanele: patru, în două perechi pe axe, la D una de alta; mijloacele șenilelor la ecartament
  const pin = g.piese.flatMap((p, i) => (p.def.tip === 'senila' && p.def.piesa === 'pinion' ? [i] : []));
  assert.equal(pin.length, 4, ce);
  for (const i of pin) assert.equal(g.piese[i]!.def.dinti ?? 10, z, `${ce}: pinionul de ${z}`);
  const C = pin.map(i => centruPinion(T[i]!, g.piese[i]!.def)), xs = [...new Set(C.map(c => Math.round(c[0] * 1e6) / 1e6))].sort((a, b) => a - b);
  assert.equal(xs.length, 2, `${ce}: pinioanele, pe două axe`);
  aproape(xs[1]! - xs[0]!, h.D, 1e-6, `${ce}: axele pinioanelor la D`);
  const ys = [...new Set(C.map(c => Math.round(c[1] * 1e6) / 1e6))].sort((a, b) => a - b);
  assert.equal(ys.length, 2, `${ce}: două șenile`);
  aproape(ys[1]! - ys[0]!, h.ecartament, 1e-6, `${ce}: mijloacele șenilelor`);
  const zc = C[0]![2];
  for (const c of C) aproape(c[2], zc, 1e-6, `${ce}: pinioanele, la aceeași înălțime`);
  // solul (cea mai de jos piesă) e la SOL sub axe
  const sol = Math.min(...g.piese.map((p, i) => jos(T[i]!, fa(p.def).tri)));
  aproape(zc - sol, SOL, 1e-6, `${ce}: solul sub axe`);
  // pivotul și vârful brațului, măsurate pe plasă, ca la „macara”: prima și ultima gaură a grinzii (gura stă pe axa găurii),
  // față de sol, deci o piesă a macaralei sau a șasiului mutată fără cote noi se vede aici (3.Yb-2, recenzia 48051544058)
  const ig = g.piese.findIndex(p => p.def.tip === 'grinda'), guri = fa(g.piese[ig]!.def).prinderi.filter(p => p.fel === 'gauraStift');
  const prima = aplica(T[ig]!, guri[0]!.p), ultima = aplica(T[ig]!, guri[2 * (brat - 1)]!.p);
  aproape(prima[2] - sol, h.pivot, 1e-6, `${ce}: pivotul pe plasă, de la sol`);
  aproape(ultima[2] - sol, h.varf, 1e-6, `${ce}: vârful brațului pe plasă, de la sol`);
  // brațul se întinde spre +x: în convenția motorului, spre spate (pinionul din față e pe axul de la x mic, unde stă și
  // stâlpul, pe al doilea știft), deci vârful e cu raza în spatele pivotului
  aproape(ultima[0] - prima[0], h.raza, 1e-6, `${ce}: vârful brațului, cu raza spre spate`);
  assert.ok(prima[0] - xs[0]! < xs[1]! - prima[0], `${ce}: stâlpul, spre pinionul din față`);
  // fulia: pe axa ultimei găuri a brațului (mijlocul ei, din axa plasei)
  const iF = g.piese.findIndex(p => p.def.tip === 'fulie'), cF = fa(g.piese[iF]!.def);
  const f = aplica(T[iF]!, [cF.ax![0]!, cF.ax![1]!, cF.dim[2]! / 2]);
  aproape(Math.hypot(f[0] - ultima[0], f[2] - ultima[2]), 0, 1e-6, `${ce}: fulia, pe axa ultimei găuri`);
  // fiecare șenilă: n zale, fiecare cu bolțul pe raza R a unui pinion de pe partea ei sau pe o ramură dreaptă (deasupra sau
  // dedesubt, între axe), iar clema fiecăreia pe bolțul următoarei; a ultimei, pe bolțul primei (bucla se închide)
  const zale = g.piese.flatMap((p, i) => (p.def.tip === 'senila' && (p.def.piesa ?? 'zala') === 'zala' ? [i] : []));
  assert.equal(zale.length, 2 * h.zale, `${ce}: zalele celor două șenile`);
  for (const y of ys) {
    const ale = zale.filter(i => Math.abs(aplica(T[i]!, boltZ())[1] - y) < 1e-6);
    assert.equal(ale.length, h.zale, `${ce}: șenila de la y ${y}`);
    for (const i of ale) {
      const b = aplica(T[i]!, boltZ()), pe = xs.some(x => Math.abs(Math.hypot(b[0] - x, b[2] - zc) - R) < 1e-6);
      const drept = b[0] >= xs[0]! - 1e-6 && b[0] <= xs[1]! + 1e-6 && [zc + R, zc - R].some(q => Math.abs(b[2] - q) < 1e-6);
      assert.ok(pe || drept, `${ce}: bolțul zalei ${i} la ${b.map(v => v.toFixed(3))} nu e nici pe pinion, nici pe ramura dreaptă`);
    }
    const urm = new Map(ale.map(i => [i, ale.find(j => dist(aplica(T[i]!, clemaZ()), aplica(T[j]!, boltZ())) < 1e-6)]));
    for (const i of ale) assert.notEqual(urm.get(i), undefined, `${ce}: clema zalei ${i} ține bolțul alteia`);
    // un singur ciclu, prin toate zalele
    let k = ale[0]!, pasi = 0;
    do { k = urm.get(k)!; pasi++; } while (k !== ale[0] && pasi <= ale.length);
    assert.equal(pasi, ale.length, `${ce}: șenila e o singură buclă`);
  }
}

test('macaraua pe șenile: totul prins, fără ciocniri; șenilele închise pe pinioane, cu bolțurile în scobituri; cotele pe hârtie', () => {
  for (const [lung, lat, inalt, brat, unghi] of [[11, 6, 4, 9, 45], [8, 6, 2, 5, 0], [14, 8, 8, 15, 80], [17, 10, 2, 15, 0]] as const) verificaSenile(lung, lat, inalt, brat, unghi, 10);
});

test('macaraua pe șenile cu pinioanele de 14 dinți (3.Ye): totul prins, fără ciocniri; șenilele închise, cu 14 + D / 6 zale; cotele pe hârtie', () => {
  for (const [lung, lat, inalt, brat, unghi] of [[11, 6, 4, 9, 45], [11, 6, 2, 5, 0], [14, 8, 8, 15, 80], [17, 10, 2, 15, 0]] as const) verificaSenile(lung, lat, inalt, brat, unghi, 14);
  // implicit, 11 × 6: 2 × 26 de zale, pe patru pinioane de 14; restul pieselor, ca la pinioanele de 10
  const g = Lm.constructieGata('senile', { dinti: 14 }), z10 = Lm.constructieGata('senile');
  assert.equal(g.piese.filter(p => p.def.tip === 'senila' && !p.def.piesa).length, 52);
  assert.equal(g.piese.length, z10.piese.length + 8);
  assert.deepEqual(g.piese.filter(p => !(p.def.tip === 'senila')).map(p => JSON.stringify(p.def)), z10.piese.filter(p => !(p.def.tip === 'senila')).map(p => JSON.stringify(p.def)));
  // macaraua urcă odată cu solul: pivotul, cu R(14) − R(10) mai sus, plus ce adaugă limba zalei înclinate altfel
  aproape(g.cote.pivot! - z10.cote.pivot!, solDe(14) - solDe(10), 1e-9, 'pivotul urcă cu solul');
  aproape(g.cote.varf! - g.cote.pivot!, z10.cote.varf! - z10.cote.pivot!, 1e-9, 'brațul, același față de pivot');
});

test('pinioanele de 10 (cerute sau lipsă) dau aceeași construcție, la octet; doar 10 și 14 dinți, altfel cel mai apropiat, cu un avertisment', () => {
  const z10 = JSON.stringify(Lm.constructieGata('senile'));
  for (const dinti of [10, '10']) assert.equal(JSON.stringify(Lm.constructieGata('senile', { dinti })), z10, `dinti ${String(dinti)}`);
  // pinionul de 10 rămâne fără `dinti` în definiție (ca înainte de 3.Ye), iar cotele nu primesc nimic nou
  const g10 = Lm.constructieGata('senile');
  for (const p of g10.piese.filter(q => q.def.tip === 'senila' && q.def.piesa === 'pinion')) assert.deepEqual(Object.keys(p.def).sort(), ['piesa', 'tip']);
  assert.deepEqual(Object.keys(g10.cote).sort(), ['ampatament', 'ecartament', 'pivot', 'raza', 'varf', 'zale']);
  const dintiDe = (g: Gata) => new Set(g.piese.filter(p => p.def.tip === 'senila' && p.def.piesa === 'pinion').map(p => p.def.dinti ?? 10));
  for (const [dinti, z] of [[6, 10], [11, 10], [13, 14], [40, 14]] as const) {
    const g = Lm.constructieGata('senile', { dinti });
    assert.equal(g.avert.length, 1, `dinti ${dinti}`);
    assert.match(g.avert[0]!, /10 sau 14 dinți/, `dinti ${dinti}`);
    assert.deepEqual([...dintiDe(g)], [z], `dinti ${dinti}`);
  }
  // ca text (din lista atelierului), fără avertisment
  assert.deepEqual([...Lm.constructieGata('senile', { dinti: '14' }).avert], []);
  assert.deepEqual([...dintiDe(Lm.constructieGata('senile', { dinti: '14' }))], [14]);
});

test('cu pinioanele de 14, șasiul are 11, 14 sau 17 știfturi: la 8, vârfurile pinioanelor s-ar atinge', () => {
  // pe hârtie: vârful dinților e la R + 1 de ax, deci două pinioane de 14 cer axele la peste 2 · (26,96 + 1) = 55,93 mm;
  // la 8 știfturi, D = 48 (la 10 dinți ajungea: 2 · 20,42 = 40,83)
  assert.ok(2 * (razaDe(14) + 1) > 48 && 2 * (razaDe(14) + 1) < 72 && 2 * (razaDe(10) + 1) < 48);
  for (const [lung, x] of [[8, 11], [9, 11], ['8', 11], [12, 11], [13, 14], [20, 17]] as const) {
    const g = Lm.constructieGata('senile', { dinti: 14, lung });
    assert.equal(g.avert.length, 1, `lung ${lung}`);
    assert.match(g.avert[0]!, /^Cu pinioanele de 14 dinți, șasiul .* are 11, 14 sau 17 știfturi/, `lung ${lung}`);
    aproape(g.cote.ampatament!, 8 * (x - 2), 0, `lung ${lung}`);
    aproape(g.cote.zale!, 14 + (8 * (x - 2)) / 6, 0, `lung ${lung}`);
  }
  for (const lung of ['11', '14', '17']) assert.deepEqual([...Lm.constructieGata('senile', { dinti: 14, lung }).avert], [], lung);
});

test('macaraua de pe șenile e brațul de macara din 3.Ci: aceleași piese, în aceeași ordine, după placa lui', () => {
  for (const [inalt, brat, unghi] of [[4, 9, 45], [2, 15, 0], [8, 5, 80]] as const) {
    const m = Lm.constructieGata('macara', { inalt, brat, unghi }), s = Lm.constructieGata('senile', { inalt, brat, unghi });
    const defs = (g: Gata, n: number) => g.piese.slice(-n).map(p => JSON.stringify(p.def));
    assert.deepEqual(defs(s, m.piese.length - 1), defs(m, m.piese.length - 1), `stâlpul de ${inalt}, brațul de ${brat}`);
    aproape(s.cote.raza!, m.cote.raza!, 1e-9, 'raza');
    aproape(s.cote.varf! - s.cote.pivot!, m.cote.varf! - m.cote.pivot!, 1e-9, 'vârful față de pivot');
  }
});

test('brațul de macara (3.Ci) rămâne la octet, deși piesele lui sunt acum ale unei funcții comune cu macaraua pe șenile', () => {
  // amprentele construcției întregi (piesele, legăturile, cotele), luate înaintea feliei (Easy 3Draw 18.66.0); macaraua
  // 2 / 15 / 0° are, din 3.Cg-4 (18.76.0), placa de 4 × 8: pe cea de 4 × 4 se răstoarnă (trenulet.sabloane.placa.test.ts)
  const amp = (d: Record<string, unknown>) => createHash('sha256').update(JSON.stringify(Lm.constructieGata('macara', d))).digest('hex').slice(0, 16);
  assert.deepEqual([amp({}), amp({ inalt: 2, brat: 15, unghi: 0 }), amp({ inalt: 8, brat: 5, unghi: 80 })], AMPRENTE_MACARA);
});
const AMPRENTE_MACARA = ['a6f1e1954167ca51', '2901d61d891b52c7', '26e19bd9c590608d'];

test('macaraua pe șenile: lungimea, lățimea și macaraua ies în margini, cu un avertisment fiecare', () => {
  for (const [d, cheie, x] of [[{ lung: 7 }, 'lung', 8], [{ lung: 9 }, 'lung', 8], [{ lung: 10 }, 'lung', 11], [{ lung: 13 }, 'lung', 14], [{ lung: 20 }, 'lung', 17],
    [{ lat: 5 }, 'lat', 6], [{ lat: 11 }, 'lat', 10], [{ inalt: 1 }, 'inalt', 2], [{ brat: 16 }, 'brat', 15], [{ unghi: 90 }, 'unghi', 80]] as const) {
    const g = Lm.constructieGata('senile', d);
    assert.equal(g.avert.length, 1, JSON.stringify(d));
    if (cheie === 'lung') aproape(g.cote.ampatament!, 8 * (x - 2), 0, JSON.stringify(d));
    else if (cheie === 'lat') aproape(g.cote.ecartament!, 8 * (x + 4) - 4.2, 1e-9, JSON.stringify(d));
    else if (cheie === 'inalt') aproape(g.cote.pivot!, hartie(11, 6, x, 9, 45).pivot, 1e-6, JSON.stringify(d));
    else if (cheie === 'brat') aproape(g.cote.raza!, hartie(11, 6, 4, x, 45).raza, 1e-6, JSON.stringify(d));
    else aproape(g.cote.raza!, hartie(11, 6, 4, 9, x).raza, 1e-6, JSON.stringify(d));
  }
  // lungimile bune, ca text (din lista atelierului), fără avertisment
  for (const lung of ['8', '11', '14', '17']) assert.deepEqual([...Lm.constructieGata('senile', { lung }).avert], [], lung);
});
