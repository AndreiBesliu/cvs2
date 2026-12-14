/**
 * Podul cu arce (ADR 0284, partea E: „alte construcții”, lăsate la 3.Ci; felia 3.Cz), a șasea construcție gata a atelierului Easy
 * 3Draw, `constructieGata('pod', valori)`, din piesele atelierului:
 * - W arce 1 × n (piesa „arc” din 3.Cd: două picioare, bolta, știfturi pe toată lungimea), alăturate, cu picioarele pe masă;
 *   primul stă pe grilă;
 * - puntea, o placă n × W, pe știfturile arcelor (prinsă de primul; celelalte arce, prinse dedesubtul ei);
 * - parapetul, câte o cărămidă 1 × n pe marginile punții (pe primul și pe ultimul rând de știfturi).
 * Valorile pe hârtie, din cotele arcului (`arcCote`): între picioare, deschiderea w = 8 · (n − 2) + 0,2; arcul e înalt de
 * H = 9,6 · c (c cărămizi); bolta înaltă urcă la s = min(w / 2, H − 1,6), cea joasă la jumătate; puntea, la H + 3,2 de masă.
 * Implicit 8 × 4, două cărămizi, bolta înaltă: w = 48,2, s = 17,6, puntea la 22,4.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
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

function asezari(g: Gata): Transf[] {
  return Lm.rezolvaModel(g.piese.map((p, i) => {
    const c = fa(p.def), q = p.prins;
    return { id: `p${i}`, grila: Lm.transfGrila(Lm.asezareModel(p.def, c), p.x, p.y, p.z, p.rot), prinderi: c.prinderi,
      prins: q ? { de: `p${q.de}`, a: q.a, b: q.b, unghi: q.unghi, alunec: q.alunec } : null, liber: null };
  })).map(a => a.T);
}
/** Cutia (paralelă cu axele) a plasei unei piese, așezată: [min, max] pe fiecare axă. */
function cutie(T: Transf, tri: readonly Tri[]): [P3, P3] {
  const lo: P3 = [Infinity, Infinity, Infinity], hi: P3 = [-Infinity, -Infinity, -Infinity];
  for (const t of tri) for (const q of t) { const v = aplica(T, q); for (const i of [0, 1, 2]) { lo[i] = Math.min(lo[i]!, v[i]!); hi[i] = Math.max(hi[i]!, v[i]!); } }
  return [lo, hi];
}
/** Ce se cere oricărei construcții gata (ca în `trenulet.sabloane.test.ts`). */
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
  const jos = Math.min(...g.piese.map((p, i) => cutie(T[i]!, fa(p.def).tri)[0][2]));
  assert.ok(jos >= -1e-9 && jos < 3.2, `${ce}: cea mai de jos piesă e la ${jos} mm de masă`);
  return T;
}

/** Pe hârtie: deschiderea, înălțimea sub boltă și puntea, din lungime, înălțime și boltă. */
function hartie(n: number, c: number, joasa: boolean) {
  const w = 8 * (n - 2) + 0.2, H = 9.6 * c, maxim = Math.min(w / 2, H - 1.6);
  return { w, H, s: joasa ? maxim / 2 : maxim, punte: H + 3.2 };
}

test('podul e a șasea construcție gata, după ventilator (a șaptea, macaraua pe șenile, din 3.Yb); implicit 8 × 4, două cărămizi, bolta înaltă, fără avertismente', () => {
  assert.deepEqual([...Lm.SABLOANE], ['sasiu', 'angrenaje', 'macara', 'barca', 'ventilator', 'pod', 'senile']);
  const g = Lm.constructieGata('pod');
  assert.equal(g.nume, 'Pod cu arce');
  assert.deepEqual([...g.avert], []);
  aproape(g.cote.deschidere!, 48.2, 1e-9, 'deschiderea');
  aproape(g.cote.sub!, 17.6, 1e-9, 'sub boltă');
  aproape(g.cote.punte!, 22.4, 1e-9, 'puntea');
  // patru arce 1 × 8, înalte de două cărămizi, cu bolta înaltă; puntea 8 × 4 și două cărămizi de parapet
  assert.deepEqual(Array.from(g.piese, p => p.def.tip).sort(), ['arc', 'arc', 'arc', 'arc', 'caramida', 'caramida', 'caramida']);
  for (const p of g.piese.filter(x => x.def.tip === 'arc')) assert.deepEqual({ ...p.def }, { tip: 'arc', lung: 8, inalt: 2, bolta: 'inalta' });
  assert.equal((g.piese.find(p => p.def.placi === 1)!.def.celule as unknown[]).length, 32);
});

test('podul: arcele alăturate pe masă, puntea pe ele, parapetul pe margini; cotele pe hârtie', () => {
  for (const [lung, lat, inalt, bolta] of [[8, 4, 2, 'inalta'], [4, 3, 1, 'inalta'], [16, 8, 4, 'joasa'], [11, 5, 3, 'joasa']] as const) {
    const ce = `podul ${lung} × ${lat}, ${inalt} cărămizi, bolta ${bolta}`, g = Lm.constructieGata('pod', { lung, lat, inalt, bolta });
    assert.deepEqual([...g.avert], [], ce);
    const T = buna(g, ce), h = hartie(lung, inalt, bolta === 'joasa');
    aproape(g.cote.deschidere!, h.w, 1e-9, `${ce}: deschiderea`);
    aproape(g.cote.sub!, h.s, 1e-9, `${ce}: sub boltă`);
    aproape(g.cote.punte!, h.punte, 1e-9, `${ce}: puntea`);
    // piesele: W arce, puntea, două cărămizi de parapet
    const arce = g.piese.flatMap((p, i) => (p.def.tip === 'arc' ? [i] : []));
    assert.equal(arce.length, lat, `${ce}: câte un arc pe fiecare rând de știfturi`);
    for (const i of arce) assert.deepEqual({ ...g.piese[i]!.def }, { tip: 'arc', lung, inalt, bolta }, `${ce}: arcul`);
    const caramizi = g.piese.flatMap((p, i) => (p.def.tip === 'caramida' ? [i] : []));
    assert.equal(g.piese.length, lat + 3, `${ce}: arcele, puntea, parapetul`);
    assert.equal(caramizi.length, 3, ce);
    const punte = caramizi.find(i => g.piese[i]!.def.placi === 1)!, parapet = caramizi.filter(i => i !== punte);
    assert.equal((g.piese[punte]!.def.celule as unknown[]).length, lung * lat, `${ce}: puntea ${lung} × ${lat}`);
    for (const i of parapet) {
      assert.equal((g.piese[i]!.def.celule as unknown[]).length, lung, `${ce}: parapetul 1 × ${lung}`);
      assert.equal(g.piese[i]!.def.placi, undefined, `${ce}: parapetul e din cărămizi`);
    }
    // așezarea: față de primul arc (pe grilă)
    const [a0] = cutie(T[arce[0]!]!, fa(g.piese[arce[0]!]!.def).tri);
    arce.forEach((i, j) => {
      const [lo, hi] = cutie(T[i]!, fa(g.piese[i]!.def).tri);
      aproape(lo[0], a0[0], 1e-6, `${ce}: arcul ${j}, x`);
      aproape(lo[1] - a0[1], 8 * j, 1e-6, `${ce}: arcul ${j}, pe rândul ${j}`);
      aproape(lo[2], 0, 1e-6, `${ce}: arcul ${j}, pe masă`);
      aproape(hi[0] - lo[0], 8 * lung - 0.2, 1e-6, `${ce}: arcul ${j}, lung`);
    });
    const [pLo, pHi] = cutie(T[punte]!, fa(g.piese[punte]!.def).tri);
    aproape(pLo[0], a0[0], 1e-6, `${ce}: puntea, x`);
    aproape(pLo[1], a0[1], 1e-6, `${ce}: puntea, y`);
    aproape(pLo[2], h.H, 1e-6, `${ce}: puntea, pe arce`);
    aproape(pHi[1] - pLo[1], 8 * lat - 0.2, 1e-6, `${ce}: puntea, lată cât arcele`);
    const rand = parapet.map(i => cutie(T[i]!, fa(g.piese[i]!.def).tri)).sort((a, b) => a[0][1] - b[0][1]);
    aproape(rand[0]![0][1], a0[1], 1e-6, `${ce}: parapetul din față`);
    aproape(rand[1]![0][1] - a0[1], 8 * (lat - 1), 1e-6, `${ce}: parapetul din spate`);
    for (const [lo] of rand) { aproape(lo[2], h.punte, 1e-6, `${ce}: parapetul, pe punte`); aproape(lo[0], a0[0], 1e-6, `${ce}: parapetul, x`); }
  }
});

test('podul: lungimea, lățimea, înălțimea și bolta ies în margini, cu un avertisment fiecare', () => {
  for (const [d, cheie, x] of [[{ lung: 3 }, 'lung', 4], [{ lung: 17 }, 'lung', 16], [{ lat: 2 }, 'lat', 3], [{ lat: 9 }, 'lat', 8],
    [{ inalt: 0 }, 'inalt', 1], [{ inalt: 5 }, 'inalt', 4]] as const) {
    const g = Lm.constructieGata('pod', d), arc = g.piese.find(p => p.def.tip === 'arc')!.def;
    assert.equal(g.avert.length, 1, JSON.stringify(d));
    if (cheie === 'lat') assert.equal(g.piese.filter(p => p.def.tip === 'arc').length, x, JSON.stringify(d));
    else assert.equal(arc[cheie], x, JSON.stringify(d));
  }
  const g = Lm.constructieGata('pod', { bolta: 'turtita' });
  assert.equal(g.avert.length, 1);
  assert.equal(g.piese.find(p => p.def.tip === 'arc')!.def.bolta, 'inalta');
});
