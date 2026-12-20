/**
 * Greutatea cu care e judecată fiecare piesă în verificarea din vederea „Modelul” (ADR 0414; felia 3.Cg-14), ca proprietate,
 * pe scene din sămânță. O bucată își dă toată greutatea, cu ce poartă, pieselor pe care stă (ADR 0348), iar acestea o duc mai
 * departe, în jos; o bucată aplecată până pe o vecină îi dă vecinei și o parte laterală (ADR 0414). Regula: **nicio piesă nu
 * e judecată cu mai mult decât greutatea pieselor care chiar apasă pe ea**: suma greutăților a tot ce stă pe ea, direct sau
 * prin alții, plus părțile laterale doar de la bucăți care nu stau deja pe ea. Până la 3.Cg-14, o bucată aplecată pe
 * suportul suportului ei (B pe X, X pe S, B sprijinită de turnul lui S) îi dădea lui S și o parte laterală, pe lângă
 * greutatea ajunsă prin X; până la 3.Cg-13, la fel și suportului direct.
 *
 * Judecățile le spune motorul prin al șaselea argument al lui `verificaModel` (`jurnal`): grupul judecat, sarcinile de
 * deasupra și părțile laterale, fiecare cu bucata care a dat-o. Restul îl socotește proba singură, din ce întoarce
 * verificarea: grupurile (piesele prinse între ele), cine stă pe cine (`staPe`, între piesele care nu plutesc) și greutatea
 * fiecărei piese (volumul plasei, lemnul are aceeași densitate peste tot).
 *
 * Scenele (totul lat de 10 pe y, deci pe hârtie o secțiune pe x și z): o piesă în L (talpa, puntea, uneori turnul), pe masă
 * sau pe un bloc; pe punte, 0–2 cărămizi una peste alta; deasupra, o bucată cu talpa îngustă și brațul spre dreapta, care se
 * apleacă până pe turn sau, fără turn, până pe consola unui stâlp vecin; uneori, un al doilea stâlp cu consolă lângă talpa
 * piesei în L.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Judecata = { g: number; sus: readonly { v: number }[]; lat: readonly { v: number; de: number }[] };
type Iesire = { piese: { prinsa: number[]; staPe: number[]; pluteste: boolean; cade: boolean; rastoarna: boolean }[]; bucati: number };
const Lm = L as unknown as {
  verificaModel(piese: readonly DeVerificat[], memo?: undefined, memoPe?: undefined, memoSprijin?: undefined, memoMasa?: undefined, jurnal?: (j: Judecata) => void): Iesire;
};

function cutie(a: P3, b: P3): Tri[] {
  const v = (k: number): P3 => [k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  const tri: Tri[] = [];
  for (const [p, q, r, s] of fete) tri.push([v(p!), v(q!), v(r!)], [v(p!), v(r!), v(s!)]);
  return tri;
}
const piesa = (cheie: string, ...cutii: [P3, P3][]): DeVerificat => ({
  T: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, tri: cutii.flatMap(([a, b]) => cutie(a, b)), prinderi: [], cheie,
});
/** Volumul plasei închise (greutatea piesei), din teorema divergenței. */
function volum(tri: readonly Tri[]): number {
  let v = 0;
  for (const [a, b, c] of tri) v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  return v / 6;
}
/** Un generator de numere din sămânță (mulberry32). */
function aleator(samanta: number): (a: number, b: number) => number {
  let s = samanta >>> 0;
  return (a, b) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
}
const r1 = (x: number) => Math.round(x * 10) / 10;

/** O scenă din sămânță; `turn` cere turnul (ținta aplecării e chiar suportul de jos al bucății) sau stâlpul vecin. */
function scena(samanta: number): DeVerificat[] {
  const r = aleator(samanta), piese: DeVerificat[] = [];
  const bloc = r(0, 1) < 0.4, z0 = bloc ? r1(r(3, 6)) : 0, t = r1(r(10, 16)), turn = r(0, 1) < 0.65;
  if (bloc) piese.push(piesa(`bloc|${samanta}`, [[-t, 0, 0], [10, 10, z0]]));
  // cărămizile de pe punte, una peste alta, fiecare cu talpa bucății (12 … 14) pe ea
  const nc = Math.floor(r(0, 3)), caramizi: [P3, P3][] = [];
  let z = z0 + 16;
  for (let k = 0; k < nc; k++) {
    const h = r1(r(3, 6)), x0 = r1(r(10.5, 11.8)), x1 = r1(r(16, 25 - 2 * k));
    caramizi.push([[x0, 0, z], [x1, 10, z + h]]);
    z += h;
  }
  // bucata: talpa x 12 … 14, brațul x 14 … capăt, gros de g
  const hB = r1(r(18, 24)), g = r1(r(2, 6)), capat = turn ? 28 : r1(r(32, 40)), dedesubt = r1(r(0.3, 3));
  const jos = z + hB, punte: [P3, P3] = [[-t, 0, z0 + 12], [30, 10, z0 + 16]], talpa: [P3, P3] = [[-t, 0, z0], [10, 10, z0 + 12]];
  piese.push(turn ? piesa(`L|${samanta}`, talpa, punte, [[26, 0, z0 + 16], [30, 10, jos - dedesubt]]) : piesa(`L|${samanta}`, talpa, punte));
  caramizi.forEach((c, k) => piese.push(piesa(`c${k}|${samanta}`, c)));
  piese.push(piesa(`B|${samanta}`, [[12, 0, z], [14, 10, jos + g]], [[14, 0, jos], [capat, 10, jos + g]]));
  // fără turn, stâlpul vecin cu consola sub capătul brațului (stâlpul la dreapta punții, x ≥ 31)
  if (!turn) {
    const x = Math.max(31, capat + 1), sus = jos - dedesubt;
    piese.push(piesa(`N|${samanta}`, [[x, 0, 0], [x + r1(r(3, 6)), 10, sus]], [[capat - r1(r(3, 6)), 0, sus - 4], [x, 10, sus]]));
  }
  // uneori, un al doilea stâlp cu consolă la stânga tălpii (o vecină în plus, pentru o bucată care s-ar apleca spre ea)
  if (r(0, 1) < 0.3) {
    const x = -t - r1(r(8, 12)), h = r1(r(20, 40));
    piese.push(piesa(`M|${samanta}`, [[x, 0, 0], [x + 4, 10, h]], [[x + 4, 0, h - 4], [-t - 0.5, 10, h]]));
  }
  return piese;
}

/** Centrul pe x al unei plase închise (volumul ca greutate). */
function centruX(tri: readonly Tri[]): number {
  let v = 0, x = 0;
  for (const [a, b, c] of tri) {
    const d = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    v += d; x += d * (a[0] + b[0] + c[0]) / 4;
  }
  return x / v;
}

/** Judecățile unei scene, cu greutatea care apasă pe fiecare grup judecat, socotită din ce întoarce verificarea; `peTurn`:
 *  bucata stă doar sprijinită de turnul suportului ei de jos (centrul ei e dincolo de talpă, x > 14, și totuși nu cade),
 *  iar piesa în L e judecată cu sarcini. */
function judecati(piese: readonly DeVerificat[]): { incalcari: string[]; judecate: number; laterale: number; peTurn: boolean } {
  const jur: Judecata[] = [];
  const out = Lm.verificaModel(piese, undefined, undefined, undefined, undefined, j => jur.push(j)).piese;
  // grupurile: piesele prinse între ele
  const grup = piese.map((_, i) => i), rad = (i: number): number => (grup[i] === i ? i : (grup[i] = rad(grup[i]!)));
  out.forEach((p, i) => p.prinsa.forEach(j => { grup[rad(i)] = rad(j); }));
  const W = new Map<number, number>();
  piese.forEach((p, i) => W.set(rad(i), (W.get(rad(i)) ?? 0) + volum(p.tri)));
  // cine stă pe cine, între piesele care nu plutesc; apoi tot ce stă pe un grup, direct sau prin alții
  const pe = new Map<number, Set<number>>();
  out.forEach((p, i) => { if (!p.pluteste) for (const j of p.staPe) if (!out[j]!.pluteste && rad(j) !== rad(i)) { const s = pe.get(rad(j)) ?? new Set(); s.add(rad(i)); pe.set(rad(j), s); } });
  const deasupra = (g: number) => {
    const vazut = new Set<number>(), stiva = [g];
    while (stiva.length) for (const x of pe.get(stiva.pop()!) ?? []) if (!vazut.has(x)) { vazut.add(x); stiva.push(x); }
    return vazut;
  };
  const incalcari: string[] = [];
  let laterale = 0;
  for (const j of jur) {
    const g = rad(j.g), sus = deasupra(g), totul = [...j.sus, ...j.lat].reduce((s, x) => s + x.v, 0);
    let voie = [...sus].reduce((s, x) => s + W.get(x)!, 0);
    for (const l of j.lat) {
      laterale++;
      // o bucată nu se sprijină de ea însăși (nici de o piesă prinsă de ea)
      if (rad(l.de) === g) incalcari.push(`grupul ${g} își dă singur o parte laterală`);
      if (!sus.has(rad(l.de))) voie += l.v;
    }
    if (totul > voie + 1e-6) incalcari.push(`grupul ${g} judecat cu ${totul.toFixed(1)} mm³, voie ${voie.toFixed(1)}`);
  }
  const iL = piese.findIndex(p => p.cheie!.startsWith('L|')), iB = piese.findIndex(p => p.cheie!.startsWith('B|'));
  const peTurn = piese[iL]!.tri.length === 36 && centruX(piese[iB]!.tri) > 14 && !out[iB]!.cade && !out[iB]!.rastoarna && jur.some(j => rad(j.g) === rad(iL));
  return { incalcari, judecate: jur.length, laterale, peTurn };
}

test('nicio piesă nu e judecată cu mai mult decât greutatea pieselor care chiar apasă pe ea (scene din sămânță)', () => {
  let judecate = 0, laterale = 0, cuTurn = 0;
  const rele: string[] = [];
  for (let s = 1; s <= 400; s++) {
    const piese = scena(s), j = judecati(piese);
    judecate += j.judecate; laterale += j.laterale;
    if (j.peTurn) cuTurn++;
    for (const m of j.incalcari) rele.push(`sămânța ${s}: ${m}`);
  }
  // scenele chiar ajung la judecăți cu sarcini și cu părți laterale (date stâlpilor vecini) și la bucăți care stau doar
  // sprijinite de turnul suportului lor de jos, cu piesa în L judecată cu sarcini (acolo, până la 3.Cg-14, S primea a doua oară)
  assert.ok(judecate >= 400, `judecăți cu sarcini: ${judecate}`);
  assert.ok(laterale >= 50, `părți laterale: ${laterale}`);
  assert.ok(cuTurn >= 50, `bucăți sprijinite de turnul suportului lor: ${cuTurn}`);
  assert.deepEqual(rele, []);
});
