/**
 * Cabina rotitoare a macaralelor (ADR 0346, felia 3.Yc): la „Braț de macara” și la „Macara pe șenile”, câmpul „cabina”
 * („fixa”, implicit, sau „rotitoare”) și, cu cabina rotitoare, „rotire” (în grade, 0–359):
 * - sub stâlp, placa turnantă din 3.Ck-1, de 2 × 2: baza pe placă, pe știfturile (ci, cj), (ci + 1, cj), (ci, cj + 1),
 *   (ci + 1, cj + 1), iar partea de sus pe pivotul ei, rotită cu „rotire” în jurul lui (în sens invers acelor de ceasornic,
 *   privit de sus, ca orice unghi al unei prinderi cu axa în sus);
 * - la „Braț de macara”, baza stă pe știfturile (1…2, 1…2), în mijlocul plăcii, iar stâlpul pe primul rând al părții de sus,
 *   deci la rotirea 0 macaraua e cea fixă, ridicată cu cele două plăci ale plăcii turnante (2 · 3,2 = 6,4 mm);
 * - la „Macara pe șenile”, baza stă pe știfturile (1…2, W − 4…W − 3), cu pivotul la trei știfturi de marginea din spate
 *   (la pinioane, șenila trece peste marginea plăcii), iar stâlpul pe al doilea rând al părții de sus: la rotirea 0, cu un
 *   rând (8 mm) mai spre mijloc decât cel fix; stâlpul are cel puțin 3 cărămizi, ca brațul culcat să treacă peste șenile;
 * - la rotirea r, macaraua e cea de la rotirea 0, rotită cu r în jurul axei pivotului;
 * - fără cabina rotitoare (lipsă sau „fixa”), construcțiile ies octet cu octet ca înainte.
 * Totul se măsoară pe plasă: axa pivotului, gaura părții de sus, prima și ultima gaură a brațului.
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
function jos(T: Transf, tri: readonly Tri[]): number {
  let z = Infinity;
  for (const t of tri) for (const q of t) z = Math.min(z, aplica(T, q)[2]);
  return z;
}
/** Ce se cere oricărei construcții gata: totul prins, nimic în altă piesă, un singur grup, cea mai de jos piesă pe masă. */
function buna(g: Gata, ce: string): Transf[] {
  assert.equal(g.piese[0]!.prins, undefined, `${ce}: prima piesă stă pe grilă`);
  g.piese.slice(1).forEach((p, k) => assert.ok(p.prins && p.prins.de >= 0 && p.prins.de <= k, `${ce}: piesa ${k + 1} e prinsă de una de dinaintea ei`));
  const T = asezari(g), v = Lm.verificaModel(g.piese.map((p, i) => ({ T: T[i]!, tri: fa(p.def).tri, prinderi: fa(p.def).prinderi, cheie: JSON.stringify(p.def) })), memo);
  v.piese.forEach((p, i) => {
    const t = `${ce}: piesa ${i} (${g.piese[i]!.def.tip}${g.piese[i]!.def.piesa ? ' ' + String(g.piese[i]!.def.piesa) : ''})`;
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
/** Ce se măsoară pe plasă: axa pivotului plăcii turnante (din prinderea lui), prima și ultima gaură a brațului, solul. */
function masoara(g: Gata, brat: number) {
  const T = asezari(g), sol = Math.min(...g.piese.map((p, i) => jos(T[i]!, fa(p.def).tri)));
  const ig = g.piese.findIndex(p => p.def.tip === 'grinda'), guri = fa(g.piese[ig]!.def).prinderi.filter(p => p.fel === 'gauraStift');
  const ib = g.piese.findIndex(p => p.def.tip === 'turnanta' && p.def.piesa !== 'sus');
  const pivot = ib < 0 ? null : aplica(T[ib]!, fa(g.piese[ib]!.def).prinderi.find(c => c.fel === 'stiftTechnic')!.p);
  return { T, sol, pivot, prima: aplica(T[ig]!, guri[0]!.p), ultima: aplica(T[ig]!, guri[2 * (brat - 1)]!.p) };
}
/** Vectorul (x, y) rotit cu `grade` în sens invers acelor de ceasornic. */
const roteste = ([x, y]: readonly number[], grade: number): [number, number] => {
  const u = (grade * Math.PI) / 180;
  return [x! * Math.cos(u) - y! * Math.sin(u), x! * Math.sin(u) + y! * Math.cos(u)];
};
const amp = (fel: string, d: Record<string, unknown>) => createHash('sha256').update(JSON.stringify(Lm.constructieGata(fel, d))).digest('hex').slice(0, 16);
const PLACA = 3.2;

test('fără cabina rotitoare (lipsă sau „fixa”), macaralele ies octet cu octet ca înainte, iar „rotire” nu schimbă nimic', () => {
  // amprentele luate înaintea feliei (Easy 3Draw 18.69.0); ale lui „macara” sunt și în proba macaralei pe șenile. Macaraua
  // 2 / 15 / 0° are, din 3.Cg-4 (18.76.0), placa de 4 × 8: pe cea de 4 × 4 se răstoarnă (trenulet.sabloane.placa.test.ts)
  assert.deepEqual([amp('macara', {}), amp('macara', { inalt: 2, brat: 15, unghi: 0 }), amp('macara', { inalt: 8, brat: 5, unghi: 80 })],
    ['a6f1e1954167ca51', '2901d61d891b52c7', '26e19bd9c590608d']);
  assert.deepEqual([amp('senile', {}), amp('senile', { lung: 8, lat: 6, inalt: 2, brat: 5, unghi: 0 }), amp('senile', { lung: 17, lat: 10, inalt: 8, brat: 15, unghi: 80 })],
    ['1c47d9b55363af92', '6105b9c8220170ff', '6dcb01a9b740f5cc']);
  for (const fel of ['macara', 'senile'])
    for (const d of [{ cabina: 'fixa' }, { cabina: 'fixa', rotire: 90 }, { rotire: 135 }])
      assert.equal(JSON.stringify(Lm.constructieGata(fel, d)), JSON.stringify(Lm.constructieGata(fel)), `${fel} ${JSON.stringify(d)}`);
});

test('cu cabina rotitoare: placa turnantă de 2 × 2 sub stâlp, baza pe placă, partea de sus pe pivot, rotită cu „rotire”', () => {
  for (const fel of ['macara', 'senile'])
    for (const rotire of [0, 30, 135, 270]) {
      const ce = `${fel}, rotirea ${rotire}°`, f = Lm.constructieGata(fel), g = Lm.constructieGata(fel, { cabina: 'rotitoare', rotire });
      assert.deepEqual([...g.avert], [], ce);
      assert.equal(g.piese.length, f.piese.length + 2, `${ce}: două piese în plus`);
      const ib = g.piese.findIndex(p => p.def.tip === 'turnanta'), baza = g.piese[ib]!, sus = g.piese[ib + 1]!;
      // (definițiile vin din tărâmul motorului: se compară ca text)
      assert.equal(JSON.stringify(baza.def), JSON.stringify({ tip: 'turnanta' }), `${ce}: baza, de 2 × 2`);
      assert.equal(JSON.stringify(sus.def), JSON.stringify({ tip: 'turnanta', piesa: 'sus' }), `${ce}: partea de sus, de 2 × 2`);
      assert.equal(baza.prins!.de, 0, `${ce}: baza stă pe placă`);
      assert.equal(sus.prins!.de, ib, `${ce}: partea de sus stă pe bază`);
      assert.equal(fa(baza.def).prinderi[sus.prins!.a]!.fel, 'stiftTechnic', `${ce}: pe pivot`);
      assert.equal(sus.prins!.unghi, rotire, `${ce}: rotită cu „rotire”`);
      assert.equal(g.piese[ib + 2]!.prins!.de, ib + 1, `${ce}: stâlpul stă pe partea de sus`);
      assert.equal(g.cote.rotire, rotire, `${ce}: cota rotirii`);
      // pe plasă: gaura de jos a părții de sus e pe axa pivotului, la fața bazei
      const T = asezari(g), C = aplica(T[ib]!, fa(baza.def).prinderi.find(c => c.fel === 'stiftTechnic')!.p);
      const gura = aplica(T[ib + 1]!, fa(sus.def).prinderi.find(c => c.fel === 'gauraStift' && c.d[2]! < 0)!.p);
      aproape(Math.hypot(gura[0] - C[0], gura[1] - C[1], gura[2] - C[2]), 0, 1e-6, `${ce}: gaura părții de sus, pe pivot`);
    }
  assert.equal(Lm.constructieGata('macara').cote.rotire, undefined, 'fără cabină, nicio cotă a rotirii');
});

test('cu cabina rotitoare: macaraua e cea fixă, ridicată cu 6,4 mm (pe șenile, și cu un rând spre mijloc) și rotită cu „rotire” în jurul pivotului (pe plasă)', () => {
  for (const fel of ['macara', 'senile'])
    for (const [inalt, brat, unghi] of [[4, 9, 45], [3, 15, 0], [8, 5, 80]] as const) {
      const v = { inalt, brat, unghi }, f = Lm.constructieGata(fel, v), mf = masoara(f, brat);
      const g0 = Lm.constructieGata(fel, { ...v, cabina: 'rotitoare', rotire: 0 }), m0 = masoara(g0, brat), C = m0.pivot!;
      const ce0 = `${fel} ${inalt} / ${brat} / ${unghi}°`;
      // cotele: pivotul și vârful urcă cu cele două plăci ale plăcii turnante; raza rămâne
      aproape(g0.cote.pivot!, f.cote.pivot! + 2 * PLACA, 1e-9, `${ce0}: pivotul`);
      aproape(g0.cote.varf!, f.cote.varf! + 2 * PLACA, 1e-9, `${ce0}: vârful`);
      aproape(g0.cote.raza!, f.cote.raza!, 1e-9, `${ce0}: raza`);
      // la rotirea 0, brațul e deasupra celui fix: aceleași x, y (pe șenile, cu un rând spre mijloc, −y), cu 6,4 mm mai sus,
      // față de sol. La „Braț de macara”, placa turnantă stă în mijlocul plăcii; când placa crește ca macaraua să nu se
      // răstoarne (3.Cg-4), n × n, mijlocul se mută cu 8 · (n / 2 − 2) pe x și pe y, iar placa celei fixe crește doar pe x
      const dm = fel === 'macara' ? 8 * ((g0.cote.placa ?? 4) / 2 - 2) : 0, dy = fel === 'senile' ? -8 : dm;
      for (const k of ['prima', 'ultima'] as const) {
        aproape(m0[k][0], mf[k][0] + dm, 1e-6, `${ce0}: ${k} gaură, x`);
        aproape(m0[k][1], mf[k][1] + dy, 1e-6, `${ce0}: ${k} gaură, y`);
        aproape(m0[k][2] - m0.sol, mf[k][2] - mf.sol + 2 * PLACA, 1e-6, `${ce0}: ${k} gaură, înălțimea`);
      }
      aproape(m0.prima[2] - m0.sol, g0.cote.pivot!, 1e-6, `${ce0}: pivotul pe plasă`);
      aproape(m0.ultima[2] - m0.sol, g0.cote.varf!, 1e-6, `${ce0}: vârful pe plasă`);
      for (const rotire of [45, 90, 180, 315]) {
        const ce = `${ce0}, rotirea ${rotire}°`, m = masoara(Lm.constructieGata(fel, { ...v, cabina: 'rotitoare', rotire }), brat);
        aproape(Math.hypot(m.pivot![0] - C[0], m.pivot![1] - C[1], m.pivot![2] - C[2]), 0, 1e-9, `${ce}: pivotul plăcii turnante nu se mută`);
        for (const k of ['prima', 'ultima'] as const) {
          const [x, y] = roteste([m0[k][0] - C[0], m0[k][1] - C[1]], rotire);
          aproape(m[k][0] - C[0], x, 1e-6, `${ce}: ${k} gaură, x, rotită în jurul pivotului`);
          aproape(m[k][1] - C[1], y, 1e-6, `${ce}: ${k} gaură, y, rotită în jurul pivotului`);
          aproape(m[k][2], m0[k][2], 1e-6, `${ce}: ${k} gaură, la aceeași înălțime`);
        }
      }
      // sensul: la 90°, brațul (întins spre +x la 0°) e spre +y
      const m90 = masoara(Lm.constructieGata(fel, { ...v, cabina: 'rotitoare', rotire: 90 }), brat);
      assert.ok(m90.ultima[1] - m90.prima[1] > 0.99 * f.cote.raza! - 1e-6, `${ce0}: la 90°, vârful e spre +y`);
    }
});

test('cu cabina rotitoare: totul prins, fără ciocniri, la orice rotire din 45 în 45 de grade', () => {
  for (const fel of ['macara', 'senile'])
    for (let rotire = 0; rotire < 360; rotire += 45) buna(Lm.constructieGata(fel, { cabina: 'rotitoare', rotire }), `${fel}, rotirea ${rotire}°`);
});

test('pe șenile, cu cabina rotitoare, la marginile câmpurilor: totul prins, fără ciocniri, la orice rotire din 60 în 60 de grade', () => {
  for (const d of [{ lung: 8, lat: 6, inalt: 3, brat: 5, unghi: 0 }, { lung: 17, lat: 10, inalt: 3, brat: 15, unghi: 0 }, { lung: 14, lat: 8, inalt: 8, brat: 15, unghi: 80 },
    // cu pinioanele de 14 (3.Ye), stâlpul are cel puțin 4 cărămizi; brațul cel mai lung, culcat, pe șasiul cel mai scurt
    { lung: 11, lat: 6, inalt: 4, brat: 15, unghi: 0, dinti: 14 }])
    for (let rotire = 0; rotire < 360; rotire += 60) buna(Lm.constructieGata('senile', { ...d, cabina: 'rotitoare', rotire }), `senile ${JSON.stringify(d)}, rotirea ${rotire}°`);
});

test('pe șenile, cu cabina rotitoare, brațul trece peste șenile la orice rotire: grinda, axul, fulia și bucșa, mai sus decât orice zală', () => {
  // înălțimile nu depind de rotire, deci ajunge rotirea 0: cel mai de jos punct al pieselor din vârful stâlpului încolo,
  // peste cel mai de sus punct al zalelor (cu stâlpul de 3 cărămizi și brațul culcat, fulia, cu 0,79 mm; cu 2, ar fi cu 8,4 mm
  // sub ele)
  // cu pinioanele de 14 (3.Ye), șenila urcă cu R(14) − R(10) = 7,55 mm: cu stâlpul de 3, fulia ar fi cu 6,76 mm sub zale,
  // deci stâlpul are cel puțin 4 cărămizi (cu 2,84 mm deasupra); cu o cărămidă mai puțin, brațul ar coborî cu 9,6 mm
  for (const [lung, lat, brat, unghi, dinti, inalt] of [[11, 6, 5, 0, 10, 3], [8, 6, 15, 0, 10, 3], [17, 10, 9, 0, 10, 3], [11, 6, 9, 45, 10, 3],
    [11, 6, 5, 0, 14, 4], [17, 10, 15, 0, 14, 4], [11, 6, 9, 45, 14, 4]] as const) {
    const ce = `${lung} × ${lat}, pinioanele de ${dinti}, brațul de ${brat} la ${unghi}°`;
    const g = Lm.constructieGata('senile', { lung, lat, inalt, brat, unghi, cabina: 'rotitoare', ...(dinti === 10 ? {} : { dinti }) }), T = asezari(g);
    assert.deepEqual([...g.avert], [], ce);
    const sus = (p: PiesaSablon) => ['grinda', 'ax', 'fulie', 'bucsa'].includes(p.def.tip) && g.piese.indexOf(p) > g.piese.findIndex(q => q.def.tip === 'turnanta');
    const zMin = Math.min(...g.piese.flatMap((p, i) => (sus(p) ? [jos(T[i]!, fa(p.def).tri)] : [])));
    let zMax = -Infinity;
    g.piese.forEach((p, i) => { if (p.def.tip === 'senila' && !p.def.piesa) for (const t of fa(p.def).tri) for (const q of t) zMax = Math.max(zMax, aplica(T[i]!, q)[2]); });
    assert.ok(zMin - zMax > 0.5, `${ce}: brațul, la ${(zMin - zMax).toFixed(3)} mm deasupra șenilelor`);
    // martorul: cu o cărămidă mai puțin în stâlp, brațul culcat ar intra în șenile
    if (unghi === 0) assert.ok(zMin - 9.6 - zMax < 0, `${ce}: cu o cărămidă mai puțin, brațul ar fi la ${(zMin - 9.6 - zMax).toFixed(3)} mm deasupra șenilelor`);
  }
});

test('cabina și rotirea ies în margini, cu un avertisment', () => {
  for (const [d, rotire] of [[{ rotire: 360 }, 0], [{ rotire: -30 }, 330], [{ rotire: 400 }, 40], [{ rotire: 12.6 }, 13]] as const) {
    const g = Lm.constructieGata('macara', { cabina: 'rotitoare', ...d });
    assert.equal(g.avert.length, 1, JSON.stringify(d));
    assert.match(g.avert[0]!, /între 0° și 359°/, JSON.stringify(d));
    assert.equal(g.cote.rotire, rotire, JSON.stringify(d));
  }
  // pe șenile, cu cabina rotitoare, stâlpul are cel puțin 3 cărămizi; la „Braț de macara”, 2 ajung (n-are șenile)
  for (const inalt of [1, 2]) {
    const s = Lm.constructieGata('senile', { cabina: 'rotitoare', inalt });
    assert.equal(s.avert.length, 1, `șenile, stâlpul de ${inalt}`);
    assert.match(s.avert[0]!, /cel puțin|între 3 și 8/, `șenile, stâlpul de ${inalt}`);
    aproape(s.cote.pivot!, Lm.constructieGata('senile', { cabina: 'rotitoare', inalt: 3 }).cote.pivot!, 1e-9, `șenile, stâlpul de ${inalt} devine de 3`);
  }
  // cu pinioanele de 14 (3.Ye), cel puțin 4; fără cabina rotitoare, tot 2
  for (const inalt of [2, 3]) {
    const s = Lm.constructieGata('senile', { cabina: 'rotitoare', inalt, dinti: 14 });
    assert.equal(s.avert.length, 1, `șenile de 14, stâlpul de ${inalt}`);
    assert.match(s.avert[0]!, /între 4 și 8/, `șenile de 14, stâlpul de ${inalt}`);
    aproape(s.cote.pivot!, Lm.constructieGata('senile', { cabina: 'rotitoare', inalt: 4, dinti: 14 }).cote.pivot!, 1e-9, `șenile de 14, stâlpul de ${inalt} devine de 4`);
  }
  assert.deepEqual([...Lm.constructieGata('senile', { inalt: 2, dinti: 14 }).avert], [], 'șenile de 14, stâlpul de 2, fără cabină');
  assert.deepEqual([...Lm.constructieGata('macara', { cabina: 'rotitoare', inalt: 2 }).avert], [], 'macaraua, stâlpul de 2, cu cabină');
  assert.deepEqual([...Lm.constructieGata('senile', { inalt: 2 }).avert], [], 'șenile, stâlpul de 2, fără cabină');
  const g = Lm.constructieGata('senile', { cabina: 'da', rotire: 90 });
  assert.equal(g.avert.length, 1);
  assert.match(g.avert[0]!, /fixă/);
  assert.equal(g.cote.rotire, undefined, 'o cabină necunoscută rămâne fixă');
  assert.equal(g.piese.length, Lm.constructieGata('senile').piese.length);
});
