/**
 * Placa „Brațului de macara”, care crește ca macaraua să nu se răstoarne (ADR 0347, felia 3.Cg-4), și construcțiile gata
 * care stau pe masă fără avertisment:
 * - cu cabina fixă, placa e de 4 × n (n ≥ 4, de-a lungul lui x, sub braț), cu stâlpul pe știftul (1, 1); n e cel mai mic
 *   pentru care centrul de greutate al macaralei stă la cel puțin o jumătate de știft (4 mm) înăuntrul plăcii, deci cu n − 1
 *   ar sta mai aproape de margine;
 * - cu cabina rotitoare, placa e de n × n (n par), cu placa turnantă la mijloc, iar centrul de greutate trebuie să încapă,
 *   cu 4 mm, în cercul din placă (cabina se poate roti oricum, iar centrul se rotește odată cu ea în jurul mijlocului);
 * - pe placa de 4 × 4, macaralele care o cer se răstoarnă (martorii), iar pe placa lor nu;
 * - nicio barcă (8–16 × 4–8, elicea de 24–48 mm, 3–5 palete) nu se răstoarnă: stă pe elice și se apleacă pe prora, cu cel
 *   mult 15°.
 * Centrul de greutate se socotește aici din plase (tetraedrele din origine), nu din motor.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type Piesa, type Tri } from './ajutor-plasa-lego.ts';

type Def = Record<string, unknown> & { tip: string };
type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type Asezare = { gw: number; gd: number; pivot: number[]; ax: boolean };
type Corp = Piesa & { prinderi: Prindere[] };
type PiesaSablon = { def: Def; x: number; y: number; z: number; rot: number; culoare: string; prins?: { de: number; a: number; b: number; unghi: number; alunec: number } };
type Gata = { fel: string; nume: string; piese: PiesaSablon[]; avert: string[]; cote: Record<string, number> };
type Stare = { prinsa: number[]; intra: number[]; pluteste: boolean; cade: boolean; rastoarna: boolean };
const Lm = L as unknown as {
  constructieGata(fel: string, d?: Record<string, unknown>): Gata;
  construieste(d: Def): Corp;
  asezareModel(d: Def, corp?: Corp): Asezare;
  transfGrila(a: Asezare, x: number, y: number, z: number, rot: number): Transf;
  rezolvaModel(piese: readonly { id: string; grila: Transf; prinderi: readonly Prindere[]; prins?: { de: string; a: number; b: number; unghi?: number; alunec?: number } | null; liber?: Transf | null }[]): { T: Transf; fel: string }[];
  verificaModel(piese: readonly { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string }[], memo?: Map<string, boolean>): { piese: Stare[]; bucati: number };
};

const corpuri = new Map<string, Corp>();
const fa = (d: Def): Corp => { const k = JSON.stringify(d); let c = corpuri.get(k); if (!c) { c = Lm.construieste(d); corpuri.set(k, c); } return c; };
const memo = new Map<string, boolean>();
const aplica = (T: Transf, p: readonly number[]) => [0, 1, 2].map(i => T.m[3 * i]! * p[0]! + T.m[3 * i + 1]! * p[1]! + T.m[3 * i + 2]! * p[2]! + T.t[i]!);
function asezari(g: Gata): Transf[] {
  return Lm.rezolvaModel(g.piese.map((p, i) => {
    const c = fa(p.def), q = p.prins;
    return { id: `p${i}`, grila: Lm.transfGrila(Lm.asezareModel(p.def, c), p.x, p.y, p.z, p.rot), prinderi: c.prinderi,
      prins: q ? { de: `p${q.de}`, a: q.a, b: q.b, unghi: q.unghi, alunec: q.alunec } : null, liber: null };
  })).map(a => a.T);
}
/** Centrul de greutate al construcției, văzut de sus: al fiecărei plase din tetraedrele din origine, cântărit cu volumul. */
function centru(g: Gata): [number, number] {
  const T = asezari(g);
  let V = 0, X = 0, Y = 0;
  g.piese.forEach((p, i) => {
    let v = 0, x = 0, y = 0;
    for (const t of fa(p.def).tri) {
      const [a, b, c] = t.map(q => aplica(T[i]!, q)) as [number[], number[], number[]];
      const d = (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) / 6;
      v += d; x += d * (a[0]! + b[0]! + c[0]!) / 4; y += d * (a[1]! + b[1]! + c[1]!) / 4;
    }
    V += Math.abs(v); X += Math.abs(v) * (x / v); Y += Math.abs(v) * (y / v);
  });
  return [X / V, Y / V];
}
const verifica = (g: Gata) => { const T = asezari(g); return Lm.verificaModel(g.piese.map((p, i) => ({ T: T[i]!, tri: fa(p.def).tri, prinderi: fa(p.def).prinderi, cheie: JSON.stringify(p.def) })), memo).piese; };
/** Aceeași construcție, cu placa (prima piesă) de n × m știfturi, iar piesele prinse de ea pe știftul de la același loc, mutat
 *  cu (dx, dy) (prinderile se numără altfel pe o placă de altă mărime). */
function cuPlaca(g: Gata, n: number, m: number, dx = 0, dy = 0): Gata {
  const veche = fa(g.piese[0]!.def).prinderi, def = { ...g.piese[0]!.def, celule: Array.from({ length: n * m }, (_, k) => [k % n, Math.floor(k / n)]) }, noua = fa(def).prinderi;
  return { ...g, piese: g.piese.map((p, i) => {
    if (i === 0) return { ...p, def };
    if (!p.prins || p.prins.de !== 0) return p;
    const c = veche[p.prins.a]!, a = noua.findIndex(q => q.fel === c.fel && Math.hypot(q.p[0]! - c.p[0]! - dx, q.p[1]! - c.p[1]! - dy, q.p[2]! - c.p[2]!) < 1e-9);
    assert.ok(a >= 0, `pe placa de ${n} × ${m}, știftul de la (${c.p[0]! + dx}, ${c.p[1]! + dy})`);
    return { ...p, prins: { ...p.prins, a } };
  }) };
}
/** Cât rămâne de la centrul de greutate la marginea plăcii (jocul lateral de 0,1 mm scăzut), minus jumătatea de știft. */
const marjaFixa = (g: Gata, n: number) => 8 * n - 0.1 - centru(cuPlaca(g, n, 4))[0] - 4;
/** La fel, cu placa turnantă mutată la mijlocul plăcii de n × n (placa construcției e de N × N), față de cercul din placă. */
const marjaRotitoare = (g: Gata, N: number, n: number) => { const [x, y] = centru(cuPlaca(g, n, n, 4 * (n - N), 4 * (n - N))); return 4 * n - 0.1 - Math.hypot(x - 4 * n, y - 4 * n) - 4; };

test('brațul de macara cu cabina fixă: placa de 4 × n, cea mai mică pe care centrul stă la 4 mm înăuntru, și nu se răstoarnă', () => {
  let crescute = 0;
  for (const inalt of [2, 5, 8]) for (const brat of [5, 11, 15]) for (const unghi of [0, 30, 80]) {
    const ce = `macaraua ${inalt} / ${brat} / ${unghi}°`, g = Lm.constructieGata('macara', { inalt, brat, unghi }), n = g.cote.placa ?? 4;
    assert.deepEqual([...g.avert], [], ce);
    const celule = g.piese[0]!.def.celule as [number, number][];
    assert.equal(celule.length, 4 * n, `${ce}: placa de 4 × ${n}`);
    assert.deepEqual([Math.max(...celule.map(c => c[0])), Math.max(...celule.map(c => c[1]))], [n - 1, 3], `${ce}: placa, de-a lungul lui x`);
    assert.ok(n === 4 ? g.cote.placa === undefined : n > 4, `${ce}: „placa” e în cote doar când a crescut`);
    assert.ok(marjaFixa(g, n) >= 0, `${ce}: centrul, la ${marjaFixa(g, n) + 4} mm de marginea plăcii de 4 × ${n}`);
    if (n > 4) { assert.ok(marjaFixa(g, n - 1) < 0, `${ce}: și pe placa de 4 × ${n - 1} ar fi stat`); crescute++; }
    assert.ok(verifica(g).every(p => !p.rastoarna && !p.cade), `${ce}: se răstoarnă`);
  }
  // o parte din ele chiar au nevoie de o placă mai lungă (brațele lungi și joase)
  assert.ok(crescute >= 5 && crescute < 27, `${crescute} plăci lungite`);
});

test('brațul de macara: pe placa de 4 × 4, macaralele cu placa lungită se răstoarnă (martorii); cele cu 4 × 4, nu', () => {
  // (macaraua 2 / 15 / 0° are placa de 4 × 8, dar pe cea de 4 × 4 nu se răstoarnă de tot: se apleacă sub 15° și se sprijină
  // pe capătul brațului; placa crește și pentru ea, ca macaraua să stea dreaptă)
  for (const [inalt, brat, unghi, placa] of [[4, 13, 0, 6], [5, 11, 30, 5], [2, 11, 30, 6], [8, 15, 30, 6]] as const) {
    const ce = `macaraua ${inalt} / ${brat} / ${unghi}°`, g = Lm.constructieGata('macara', { inalt, brat, unghi });
    assert.equal(g.cote.placa, placa, ce);
    assert.ok(verifica(cuPlaca(g, 4, 4)).every(p => p.rastoarna), `${ce}: pe placa de 4 × 4 stă`);
    assert.ok(verifica(g).every(p => !p.rastoarna), `${ce}: pe placa de 4 × ${placa} se răstoarnă`);
  }
  const g = Lm.constructieGata('macara', {});
  assert.equal(g.cote.placa, undefined);
  assert.ok(verifica(g).every(p => !p.rastoarna));
});

test('brațul de macara cu cabina rotitoare: placa n × n, cu placa turnantă la mijloc; centrul încape în cercul din placă', () => {
  for (const [inalt, brat, unghi] of [[3, 15, 0], [8, 15, 45], [3, 9, 0], [4, 9, 45]] as const) {
    const ce0 = `macaraua ${inalt} / ${brat} / ${unghi}°, rotitoare`, n = Lm.constructieGata('macara', { inalt, brat, unghi, cabina: 'rotitoare' }).cote.placa ?? 4;
    assert.ok(n % 2 === 0, `${ce0}: placa de ${n} × ${n}`);
    for (const rotire of [0, 225]) {
      const ce = `${ce0}, rotirea ${rotire}°`, g = Lm.constructieGata('macara', { inalt, brat, unghi, cabina: 'rotitoare', rotire });
      // placa nu ține de rotire: centrul se rotește în jurul mijlocului, la aceeași distanță
      assert.equal(g.cote.placa ?? 4, n, ce);
      assert.equal((g.piese[0]!.def.celule as unknown[]).length, n * n, ce);
      const baza = g.piese.findIndex(p => p.def.tip === 'turnanta' && p.def.piesa !== 'sus'), Tb = asezari(g)[baza]!;
      const pivot = aplica(Tb, fa(g.piese[baza]!.def).prinderi.find(c => c.fel === 'stiftTechnic')!.p);
      assert.ok(Math.hypot(pivot[0]! - 4 * n, pivot[1]! - 4 * n) < 1e-9, `${ce}: pivotul plăcii turnante, la mijlocul plăcii (${pivot})`);
      assert.ok(marjaRotitoare(g, n, n) >= 0, `${ce}: centrul iese din cercul plăcii`);
      if (n > 4) assert.ok(marjaRotitoare(g, n, n - 2) < 0, `${ce}: și pe placa de ${n - 2} × ${n - 2} ar fi stat`);
      assert.ok(verifica(g).every(p => !p.rastoarna), `${ce}: se răstoarnă`);
    }
  }
});

test('nicio barcă nu se răstoarnă: stă pe elice și se apleacă pe prora, cu cel mult 15°', () => {
  // cea mai scurtă, cu elicea cea mai mare și cele mai multe palete (8, Ø48, 5) se apleacă cel mai mult: 12,8°
  for (const lung of [8, 16]) for (const lat of [4, 8]) for (const diametru of [24, 48]) for (const palete of [3, 5]) {
    const ce = `barca ${lung} × ${lat}, Ø${diametru}, ${palete} palete`, g = Lm.constructieGata('barca', { lung, lat, diametru, palete });
    assert.ok(verifica(g).every(p => !p.rastoarna && !p.pluteste), ce);
  }
});
