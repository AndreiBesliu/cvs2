/**
 * „Se răstoarnă” în verificarea din vederea „Modelul” (completarea lui ADR 0347; felia 3.Cg-4), pe funcția pură a
 * motorului, `verificaModel`. O bucată (o piesă cu piesele prinse de ea) care stă pe masă, judecată singură, fără ce stă pe
 * ea: centrul ei de greutate (al lemnului, din plase), văzut de sus, față de locul pe care stă: învelitoarea convexă a
 * vârfurilor plaselor ei care ating masa (la cel mult PE_MASA, 0,05 mm; nu doar a fețelor: o roată atinge masa pe o
 * muchie) și, când centrul iese din ea, și a contactelor cu piesele pe care se mai sprijină. Când tot iese, bucata se
 * înclină peste marginea cea mai apropiată de centru până atinge masa cu alt vârf, din nou, cât e nevoie: dacă ajunge așa
 * la un loc care o ține înclinată cu cel mult 15° față de cum a fost pusă, stă (strâmbă); altfel se răstoarnă. Nu schimbă
 * „ar cădea”, „stă pe” sau „plutește”.
 * Valorile sunt pe hârtie. Piesa în L de bază are piciorul de 10 × 10 × H (100 · H mm³, centrul la x = 5) și brațul de
 * l × 10 × 2 pe el (20 · l mm³, centrul la x = l / 2), deci centrul comun e la (500 · H + 10 · l²) / (100 · H + 20 · l);
 * înclinată peste marginea piciorului (x = 10), atinge masa cu capătul brațului după atan(H / (l − 10)).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Def = Record<string, unknown> & { tip: string };
type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type Asezare = { gw: number; gd: number; pivot: number[]; ax: boolean };
type Corp = { tri: Tri[]; prinderi: Prindere[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Stare = { prinsa: number[]; intra: number[]; pluteste: boolean; staPe: number[]; cade: boolean; rastoarna: boolean };
const Lm = L as unknown as {
  construieste(d: Def): Corp;
  asezareModel(d: Def, corp?: Corp): Asezare;
  transfGrila(a: Asezare, x: number, y: number, z: number, rot: number): Transf;
  verificaModel(piese: readonly DeVerificat[], memo?: Map<string, boolean>, memoPe?: Map<string, boolean>, memoSprijin?: Map<string, number[]>, memoMasa?: Map<string, number[]>): { piese: Stare[]; bucati: number };
};

const UNITATE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mutare = (x: number, y: number, z: number): Transf => ({ m: [...UNITATE], t: [x, y, z] });
/** Cutia de la `a` la `b`, ca plasă închisă cu fețele spre afară (12 triunghiuri). */
function cutie(a: P3, b: P3): Tri[] {
  const v = (k: number): P3 => [k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  const tri: Tri[] = [];
  for (const [p, q, r, s] of fete) tri.push([v(p!), v(q!), v(r!)], [v(p!), v(r!), v(s!)]);
  return tri;
}
const pusa = (tri: Tri[], T: Transf, cheie: string, prinderi: readonly Prindere[] = []): DeVerificat => ({ T, tri, prinderi, cheie });
/** Ce spune verificarea, copiat în tărâmul probei (tablourile motorului vin din alt tărâm). */
function verifica(piese: readonly DeVerificat[], memoPe?: Map<string, boolean>, memoSprijin?: Map<string, number[]>, memoMasa?: Map<string, number[]>): Stare[] {
  return Lm.verificaModel(piese, undefined, memoPe, memoSprijin, memoMasa).piese.map((p) => ({ prinsa: [...p.prinsa], intra: [...p.intra], pluteste: p.pluteste, staPe: [...p.staPe], cade: p.cade, rastoarna: p.rastoarna }));
}
const stare = (o: Partial<Stare> = {}): Stare => ({ prinsa: [], intra: [], pluteste: false, staPe: [], cade: false, rastoarna: false, ...o });
/** O piesă în L, întinsă de-a lungul lui x: piciorul de 10 × 10 × `H` pe masă și brațul de `l` × 10 × 2 pe el (două cutii
 *  care se ating, fără să se suprapună). */
const inL = (l: number, H = 20): Tri[] => [...cutie([0, 0, 0], [10, 10, H]), ...cutie([0, 0, H], [l, 10, H + 2])];
const centruL = (l: number, H = 20) => (500 * H + 10 * l * l) / (100 * H + 20 * l);
const unghiL = (l: number, H = 20) => Math.atan(H / (l - 10)) * 180 / Math.PI;

test('se răstoarnă: o piesă în L stă cât centrul ei e deasupra piciorului și se răstoarnă când iese din el', () => {
  // brațul de 30: centrul la 7,31, deasupra piciorului (0 … 10): stă
  assert.ok(centruL(30) < 10);
  assert.deepEqual(verifica([pusa(inL(30), mutare(0, 0, 0), 'L30')]), [stare()]);
  // brațul de 50: centrul la 11,67, cu 1,67 mm în afară, iar capătul brațului ar atinge masa abia după 26,6°: se răstoarnă;
  // nu „ar cădea” (stă pe masă) și nu plutește
  assert.ok(centruL(50) > 11.6 && centruL(50) < 11.7 && unghiL(50) > 26.5);
  assert.deepEqual(verifica([pusa(inL(50), mutare(0, 0, 0), 'L50')]), [stare({ rastoarna: true })]);
  // la margine: brațul de l = 10 + √1 100 ≈ 43,17 (rădăcina lui l² − 20 · l − 1 000 = 0) are centrul comun chiar la 10
  const l0 = 10 + Math.sqrt(1100);
  assert.ok(Math.abs(centruL(l0) - 10) < 1e-9);
  assert.deepEqual(verifica([pusa(inL(l0), mutare(0, 0, 0), 'L-margine')]), [stare()]);
  // puțin peste margine (centrul la ~10,07): se răstoarnă; sub marginea socotelii (~10,02): încă stă
  assert.ok(centruL(l0 + 0.3) - 10 > 0.06);
  assert.deepEqual(verifica([pusa(inL(l0 + 0.3), mutare(0, 0, 0), 'L-peste')]), [stare({ rastoarna: true })]);
  assert.ok(centruL(l0 + 0.1) - 10 < 0.05);
  assert.deepEqual(verifica([pusa(inL(l0 + 0.1), mutare(0, 0, 0), 'L-sub')]), [stare()]);
  // mutată oriunde pe masă și rotită în jurul verticalei, la fel: locul de sprijin merge cu ea
  assert.deepEqual(verifica([pusa(inL(50), mutare(-73, 41, 0), 'L50')]), [stare({ rastoarna: true })]);
  assert.deepEqual(verifica([pusa(inL(50), { m: [0, -1, 0, 1, 0, 0, 0, 0, 1], t: [30, 5, 0] }, 'L50')]), [stare({ rastoarna: true })]);
});

test('se răstoarnă: o piesă care se înclină cel mult 15° până se sprijină pe alt vârf stă; una care s-ar înclina mai mult, nu', () => {
  // piciorul de 5 și brațul de 40: centrul la 14,23, dar capătul brațului atinge masa după atan(5 / 30) = 9,46°: stă,
  // sprijinită pe picior și pe capătul brațului
  assert.ok(centruL(40, 5) > 14.2 && Math.abs(unghiL(40, 5) - 9.46) < 0.01);
  assert.deepEqual(verifica([pusa(inL(40, 5), mutare(0, 0, 0), 'L40-5')]), [stare()]);
  // piciorul de 12: centrul la 11, iar capătul brațului atinge masa abia după atan(12 / 30) = 21,8°: se răstoarnă
  assert.ok(centruL(40, 12) > 10.9 && unghiL(40, 12) > 21.7);
  assert.deepEqual(verifica([pusa(inL(40, 12), mutare(0, 0, 0), 'L40-12')]), [stare({ rastoarna: true })]);
  // la 15°: piciorul de H = 30 · tan 15° ≈ 8,04 (centrul tot afară); puțin sub, stă; puțin peste, se răstoarnă
  const H15 = 30 * Math.tan(15 * Math.PI / 180);
  assert.ok(centruL(40, H15 + 0.1) > 10.5);
  assert.deepEqual(verifica([pusa(inL(40, H15 - 0.1), mutare(0, 0, 0), 'L40-sub15')]), [stare()]);
  assert.deepEqual(verifica([pusa(inL(40, H15 + 0.1), mutare(0, 0, 0), 'L40-peste15')]), [stare({ rastoarna: true })]);
});

/** O prismă lată de `w` (pe y), cu secțiunea `P` în planul xz, dată în sens trigonometric privită din față (x spre dreapta,
 *  z în sus): plasă închisă, cu fețele spre afară. */
function prisma(P: readonly (readonly [number, number])[], w = 10): Tri[] {
  const tri: Tri[] = [], n = P.length, f = (k: number, y: number): P3 => [P[k % n]![0], y, P[k % n]![1]];
  for (let k = 1; k + 1 < n; k++) tri.push([f(0, 0), f(k, 0), f(k + 1, 0)], [f(0, w), f(k + 1, w), f(k, w)]);
  for (let k = 0; k < n; k++) tri.push([f(k, 0), f(k, w), f(k + 1, w)], [f(k, 0), f(k + 1, w), f(k + 1, 0)]);
  return tri;
}
/** Leagănul: talpa de 10 pe masă (0 … 10), apoi, spre dreapta, o față de `L1` urcată cu `a` grade și una de 20 urcată cu
 *  2 · `a`, iar sus, până la (30, `H`) și (0, `H`). Secțiunea e convexă, deci se rostogolește din față în față. */
function leagan(a: number, L1: number, H: number): [number, number][] {
  const r = a * Math.PI / 180, v2: [number, number] = [10 + L1 * Math.cos(r), L1 * Math.sin(r)];
  return [[0, 0], [10, 0], v2, [v2[0] + 20 * Math.cos(2 * r), v2[1] + 20 * Math.sin(2 * r)], [30, H], [0, H]];
}
/** Centrul secțiunii (al ariei; la o prismă, și al lemnului), pe hârtie. */
function centruSectiune(P: readonly (readonly [number, number])[]): [number, number] {
  let A = 0, cx = 0, cz = 0;
  for (let k = 0; k < P.length; k++) {
    const [x0, z0] = P[k]!, [x1, z1] = P[(k + 1) % P.length]!, c = x0 * z1 - x1 * z0;
    A += c; cx += (x0 + x1) * c; cz += (z0 + z1) * c;
  }
  return [cx / (3 * A), cz / (3 * A)];
}
/** Cât de departe e centrul `c` de începutul `o` al feței urcate cu `t` grade, de-a lungul ei, după ce bucata s-a înclinat
 *  până fața aceea stă pe masă. */
const pe = (c: [number, number], o: readonly [number, number], t: number) =>
  (c[0] - o[0]) * Math.cos(t * Math.PI / 180) + (c[1] - o[1]) * Math.sin(t * Math.PI / 180);

test('se răstoarnă: o bucată se poate înclina de mai multe ori până se sprijină, iar contează înclinarea toată', () => {
  // urcată cu 7° și cu 14°, înaltă de 20: centrul iese din talpă (cu 5,62 > 0); înclinată cu 7° pe fața de 6, iese și din ea
  // (6,86 > 6); înclinată încă 7°, cade pe fața de 20 (2,04 de la începutul ei): stă, strâmbă cu 14°
  const P7 = leagan(7, 6, 20), c7 = centruSectiune(P7);
  assert.ok(c7[0] - 10 > 5.5 && pe(c7, P7[1]!, 7) > 6.8 && pe(c7, P7[2]!, 14) > 2 && pe(c7, P7[2]!, 14) < 2.1);
  assert.deepEqual(verifica([pusa(prisma(P7), mutare(0, 0, 0), 'leagan-7')]), [stare()]);
  // urcată cu 8° și cu 16°, înaltă de 25: în talpă, centrul ar fi în fața de 6 (5,64 < 6), dar înclinat cu bucata iese din
  // ea (7,41 > 6), deci se mai înclină o dată: 16° în total, peste 15°: se răstoarnă
  const P8 = leagan(8, 6, 25), c8 = centruSectiune(P8);
  assert.ok(c8[0] - 10 > 5.6 && c8[0] - 10 < 5.7 && pe(c8, P8[1]!, 8) > 7.4 && pe(c8, P8[2]!, 16) > 3);
  assert.deepEqual(verifica([pusa(prisma(P8), mutare(0, 0, 0), 'leagan-8')]), [stare({ rastoarna: true })]);
  // aceeași, rotită în jurul verticalei și mutată: la fel
  assert.deepEqual(verifica([pusa(prisma(P7), { m: [0, -1, 0, 1, 0, 0, 0, 0, 1], t: [40, -20, 0] }, 'leagan-7')]), [stare()]);
  assert.deepEqual(verifica([pusa(prisma(P8), { m: [0, -1, 0, 1, 0, 0, 0, 0, 1], t: [40, -20, 0] }, 'leagan-8')]), [stare({ rastoarna: true })]);
});

test('se răstoarnă: locul de pe masă e al vârfurilor care o ating, deci și o piesă care stă pe o muchie (ca o roată) stă', () => {
  // un cub de 10 rotit cu 45° în jurul lui x: atinge masa doar pe muchia de jos (y = 0), fără nicio față orizontală acolo;
  // centrul lui e chiar deasupra muchiei: stă
  const c = Math.SQRT1_2, rotit: Transf = { m: [1, 0, 0, 0, c, -c, 0, c, c], t: [0, 0, 5 * Math.SQRT2] };
  assert.deepEqual(verifica([pusa(cutie([-5, -5, -5], [5, 5, 5]), rotit, 'cub-pe-muchie')]), [stare()]);
  // același cub, cu un braț lipit pe o față (spre +y): centrul iese de pe muchie: se răstoarnă
  const cuBrat = [...cutie([-5, -5, -5], [5, 5, 5]), ...cutie([-5, 5, -5], [5, 25, 5])];
  assert.deepEqual(verifica([pusa(cuBrat, rotit, 'cub-cu-brat')]), [stare({ rastoarna: true })]);
});

test('se răstoarnă se judecă pe bucată: un braț de cărămizi prinse una de alta, scăpat spre dreapta, se răstoarnă tot', () => {
  const caramida: Def = { tip: 'caramida', celule: [0, 1, 2, 3].flatMap((i) => [[i, 0], [i, 1]]) }, c = Lm.construieste(caramida);
  const g = (x: number, z: number) => Lm.transfGrila(Lm.asezareModel(caramida, c), x, 0, z, 0);
  // o scară de trei cărămizi 2 × 4, fiecare cu trei știfturi spre dreapta: centrul lor comun, la ~40, iese din amprenta
  // celei de jos (0,1 … 31,9): se răstoarnă toate trei
  const brat = [pusa(c.tri, g(0, 0), 'caramida', c.prinderi), pusa(c.tri, g(3, 3), 'caramida', c.prinderi), pusa(c.tri, g(6, 6), 'caramida', c.prinderi)];
  assert.deepEqual(verifica(brat).map((s) => s.rastoarna), [true, true, true]);
  // două, cu o singură treaptă de trei știfturi: centrul comun e la 28, deasupra cărămizii de jos: stau
  assert.deepEqual(verifica(brat.slice(0, 2)).map((s) => s.rastoarna), [false, false]);
  // treptele într-o parte și în alta (+3, apoi −3): centrul comun, la ~24, rămâne deasupra: stau
  const zigzag = [brat[0]!, brat[1]!, pusa(c.tri, g(0, 6), 'caramida', c.prinderi)];
  assert.deepEqual(verifica(zigzag).map((s) => s.rastoarna), [false, false, false]);
  // nimic nu se schimbă la celelalte stări: prinse între ele, niciuna nu plutește, nu „ar cădea”, nu „stă pe” alta
  assert.deepEqual(verifica(brat).map((s) => [s.prinsa.length > 0, s.pluteste, s.cade, s.staPe.length]), [[true, false, false, 0], [true, false, false, 0], [true, false, false, 0]]);
});

test('se răstoarnă ține seama și de piesele pe care se mai sprijină bucata: brațul lăsat pe un stâlp stă', () => {
  // piesa în L cu piciorul de 20 și brațul de 50 (centrul la 11,67), cu capătul brațului (45 … 50) pe un stâlp de
  // 5 × 10 × 20: stă
  const L50 = pusa(inL(50), mutare(0, 0, 0), 'L50'), stalp = pusa(cutie([0, 0, 0], [5, 10, 20]), mutare(45, 0, 0), 'stalp');
  assert.deepEqual(verifica([L50, stalp]), [stare(), stare()]);
  // stâlpul de 10: brațul nu-l atinge, iar până la el s-ar înclina atan(10 / 35) = 15,9°: se răstoarnă (înclinarea se
  // socotește doar până la masă; și peste stâlp, ar trece de 15°)
  assert.deepEqual(verifica([L50, pusa(cutie([0, 0, 0], [5, 10, 10]), mutare(45, 0, 0), 'stalp-scund')]), [stare({ rastoarna: true }), stare()]);
  // ce stă deasupra nu ține: un cub pus peste picior nu oprește răsturnarea (bucata e judecată fără ce stă pe ea); din 3.Cg-16 (ADR 0415),
  // cubul cade odată cu ea
  const cub = pusa(cutie([0, 0, 0], [10, 10, 10]), mutare(0, 0, 22), 'cub');
  assert.deepEqual(verifica([L50, cub]), [stare({ rastoarna: true }), stare({ staPe: [0], cade: true })]);
});

test('se răstoarnă ține minte locul de pe masă al fiecărei piese (memoMasa), față de locul ei, și dă același răspuns', () => {
  const memoPe = new Map<string, boolean>(), memoSprijin = new Map<string, number[]>(), memoMasa = new Map<string, number[]>();
  const piese = [pusa(inL(50), mutare(0, 0, 0), 'L50'), pusa(inL(30), mutare(30, 30, 0), 'L30'), pusa(inL(50), mutare(0, 60, 0), 'L50')];
  const fara = verifica(piese);
  assert.deepEqual(fara.map((s) => s.rastoarna), [true, false, true]);
  for (let k = 0; k < 3; k++) assert.deepEqual(verifica(piese, memoPe, memoSprijin, memoMasa), fara);
  // două piese, aceeași rotire și aceeași înălțime: cât de jos ajunge fiecare și locul ei pe masă (piciorul, 0 … 10 × 0 … 10,
  // față de locul piesei), câte o dată
  assert.deepEqual([...memoMasa.keys()].map((k) => k.split('|')[0]).sort(), ['jos', 'jos', 'masa', 'masa']);
  const loc = [...memoMasa].find(([k]) => k.startsWith('masa|L50|'))![1], colturi = [];
  for (let k = 0; k < loc.length; k += 2) colturi.push([loc[k]!, loc[k + 1]!].map((x) => Math.round(x * 1e6) / 1e6 + 0).join(','));
  assert.deepEqual(colturi.sort(), ['0,0', '0,10', '10,0', '10,10']);
  // mutată în altă parte, cu aceeași ținere de minte: tot se răstoarnă, fără nimic nou ținut minte
  assert.deepEqual(verifica([pusa(inL(50), mutare(91, -12, 0), 'L50')], memoPe, memoSprijin, memoMasa), [stare({ rastoarna: true })]);
  assert.equal(memoMasa.size, 4);
  // un loc ținut minte mai lat (tot lungul brațului) schimbă judecata: e chiar el cel folosit
  for (const k of memoMasa.keys()) if (k.startsWith('masa|L50|')) memoMasa.set(k, [0, 0, 50, 0, 50, 10, 0, 10]);
  assert.deepEqual(verifica([piese[0]!], memoPe, memoSprijin, memoMasa), [stare()]);
  // rotită cu 90° în jurul verticalei, locul ei pe masă se ține minte rotit, față de locul ei: piciorul, la −10 … 0 × 0 … 10
  const rotit = new Map<string, number[]>();
  assert.deepEqual(verifica([pusa(inL(30), { m: [0, -1, 0, 1, 0, 0, 0, 0, 1], t: [30, 5, 0] }, 'L30')], undefined, undefined, rotit), [stare()]);
  const locR = [...rotit].find(([k]) => k.startsWith('masa|L30|'))![1], colturiR = [];
  for (let k = 0; k < locR.length; k += 2) colturiR.push([locR[k]!, locR[k + 1]!].map((x) => Math.round(x * 1e6) / 1e6 + 0).join(','));
  assert.deepEqual(colturiR.sort(), ['-10,0', '-10,10', '0,0', '0,10']);
  // fără cheia piesei, nu se ține minte nimic
  const gol = new Map<string, number[]>();
  assert.deepEqual(verifica([{ T: mutare(0, 0, 0), tri: inL(50), prinderi: [] }], undefined, undefined, gol), [stare({ rastoarna: true })]);
  assert.equal(gol.size, 0);
});
