/**
 * Aplecarea bucăților care stau doar pe alte piese (ADR 0410, felia 3.Cg-7): o bucată de pe piese care ar cădea (ADR 0347)
 * se apleacă întâi, ca una de pe masă (ADR 0349): peste marginea contactelor ei cea mai apropiată de centru, la cota
 * vârfului ei cel mai de jos, cu cel mult 15°, până atinge o piesă vecină; stă dacă centrul cade în învelitoarea
 * contactelor și a punctelor în care atinge vecina. Nu e masă la înălțimea ei. Valorile sunt pe hârtie, din cutii: un bloc
 * pe masă (x 0 … 20, înalt de 10) și o scândură pusă pe el (fața de jos la 10, groasă de 4); scândura se apleacă peste
 * x = 20, la cota 10. Un punct al feței ei de jos, la s de margine, coboară cu s·sin φ după o aplecare cu φ.
 * Tot aici: piesele care stau pe o bucată (sarcinile ei, ADR 0348) se apleacă odată cu ea, deci nu sunt vecine.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly unknown[]; cheie?: string };
type Stare = { rastoarna: boolean; cade: boolean; greutate?: boolean; intra: number[]; staPe: number[] };
const Lm = L as unknown as {
  verificaModel(piese: readonly DeVerificat[]): { piese: Stare[]; bucati: number };
};

const UNITATE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mutare = (x: number, y: number, z: number): Transf => ({ m: [...UNITATE], t: [x, y, z] });
function cutie(a: P3, b: P3): Tri[] {
  const v = (k: number): P3 => [k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  const tri: Tri[] = [];
  for (const [p, q, r, s] of fete) tri.push([v(p!), v(q!), v(r!)], [v(p!), v(r!), v(s!)]);
  return tri;
}
const pusa = (a: P3, b: P3): DeVerificat => ({ T: mutare(0, 0, 0), tri: cutie(a, b), prinderi: [], cheie: `cutie|${a.join(',')}|${b.join(',')}` });
/** Piesa în L: piciorul de 10 × 10 × 20 și brațul de `lung` × 10 × `gros` pe el (o singură plasă). */
const inL = (lung: number, gros: number): DeVerificat => ({ T: mutare(0, 0, 0), tri: [...cutie([0, 0, 0], [10, 10, 20]), ...cutie([0, 0, 20], [lung, 10, 20 + gros])], prinderi: [], cheie: `L${lung}x${gros}` });
/** Ce spune verificarea despre fiecare piesă: stă (`''`), stă pe alta (`'pe'`), ar cădea (`'cade'`, `'cade+g'` sub greutate), se răstoarnă. */
const verifica = (piese: readonly DeVerificat[]) => Lm.verificaModel(piese).piese.map((p) =>
  p.rastoarna ? 'rastoarna' : p.cade ? (p.greutate ? 'cade+g' : 'cade') : p.staPe.length ? 'pe' : '');
const BLOC = pusa([0, 0, 0], [20, 10, 10]);
/** Unghiul (în grade) după care punctul feței de jos de la s de margine coboară cu h: s·sin φ = h. */
const unghi = (s: number, h: number) => Math.asin(h / s) * 180 / Math.PI;

test('scândura care ar cădea de pe bloc se apleacă și se sprijină pe un stâlp de alături: stă (ADR 0410, decizia 1)', () => {
  // scândura 0 … 50: centrul la 25, în afara blocului (0 … 20): fără nimic alături, ar cădea
  const SC = pusa([0, 0, 10], [50, 10, 14]);
  assert.deepEqual(verifica([BLOC, SC]), ['', 'cade']);
  // un stâlp pe masă, x 30 … 40, înalt de 8: fața de jos a scândurii e la 2 deasupra lui; colțul lui de la x = 40 (s = 20)
  // e atins după ~unghi(20, 2) = 5,7°, iar centrul (aplecat, ~25,2) cade între bloc și stâlp: stă, pe bloc
  assert.ok(unghi(20, 2) < 15 && unghi(20, 2.25) < 7);
  assert.deepEqual(verifica([BLOC, SC, pusa([30, 0, 0], [40, 10, 8])]), ['', 'pe', '']);
  // martorul: același stâlp, înalt de 4: ar trebui o aplecare de unghi(20, 6) = 17,5°, peste cele 15°: ar cădea
  assert.ok(unghi(20, 6) > 15);
  assert.deepEqual(verifica([BLOC, SC, pusa([30, 0, 0], [40, 10, 4])]), ['', 'cade', '']);
});

test('oprită pe o vecină, stă doar dacă centrul cade în noul loc; altfel ar cădea (ADR 0410, decizia 1)', () => {
  // un stâlp îngust lângă bloc, x 21 … 23, înalt de 9,7: scândura îl atinge după ~unghi(3, 0,55) = 10,6°, dar centrul
  // (aplecat, ~25,3) iese și din noul loc (0 … 23): ar cădea
  const SC = pusa([0, 0, 10], [50, 10, 14]);
  assert.ok(unghi(3, 0.55) < 12);
  assert.deepEqual(verifica([BLOC, SC, pusa([21, 0, 0], [23, 10, 9.7])]), ['', 'cade', '']);
  // martorul: același stâlp, lat până la 40: centrul cade în noul loc (0 … 40): stă
  assert.deepEqual(verifica([BLOC, SC, pusa([21, 0, 0], [40, 10, 9.7])]), ['', 'pe', '']);
});

test('nu e masă la înălțimea ei: fața de jos a scândurii nu e un loc de sprijin (ADR 0410, decizia 2)', () => {
  // scândura pe două blocuri de înălțimi diferite, fără nimic altceva: fața ei de jos (la cota 10) nu ține nimic de una
  // singură; pe blocul de 0 … 20, cu centrul la 25 și un al doilea bloc mai jos (x 40 … 50, înalt de 2, la 8 sub ea):
  // ar trebui o aplecare de unghi(30, 8) = 15,5°: ar cădea, deși toată fața de jos e „la cota 10”
  const SC = pusa([0, 0, 10], [50, 10, 14]);
  assert.ok(unghi(30, 8) > 15);
  assert.deepEqual(verifica([BLOC, SC, pusa([40, 0, 0], [50, 10, 2])]), ['', 'cade', '']);
});

test('cu greutatea de deasupra (ADR 0410, decizia 4): sub o cutie pusă pe capăt, scândura se apleacă pe stâlp și stă', () => {
  // scândura 0 … 36 (1 440 mm³, x = 18) stă singură pe bloc; cu o cutie pe capăt (x 30 … 36, înaltă de 10: 600 mm³,
  // x = 33), centrul comun, la 22,4, iese din bloc: ar cădea sub greutatea ei
  const SC = pusa([0, 0, 10], [36, 10, 14]), CUTIE = pusa([30, 0, 14], [36, 10, 24]);
  assert.ok((1440 * 18 + 600 * 33) / 2040 > 22);
  // (din 3.Cg-16 (ADR 0415): cutia cade odată cu scândura)
  assert.deepEqual(verifica([BLOC, SC, CUTIE]), ['', 'cade+g', 'cade']);
  // un stâlp sub capăt, x 24 … 34, înalt de 8: atins după ~unghi(14, 2,25) = 9,2°; centrul comun cade în noul loc: stă
  assert.ok(unghi(14, 2.25) < 15);
  assert.deepEqual(verifica([BLOC, SC, CUTIE, pusa([24, 0, 0], [34, 10, 8])]), ['', 'pe', 'pe', '']);
});

test('sarcinile se apleacă odată cu bucata, deci nu sunt vecine: o cutie pe partea care urcă nu oprește aplecarea', () => {
  // L60 (centrul la 18,64, în afara piciorului) se oprește pe stâlpul de după capătul brațului (x 61 … 70, înalt de 10)
  // după ~11°, și stă (ADR 0349). Cu o cutie mică pusă pe braț, la stânga piciorului (x 0 … 4, peste fața de sus, 24): la
  // aplecare, partea aceea a brațului urcă; dacă cutia ar fi o vecină nemișcată, brațul ar atinge-o după ~2° și s-ar opri
  // acolo, cu centrul în afara locului: s-ar răsturna. Cutia se apleacă odată cu L60: stă
  const L60 = inL(60, 4), STALP = pusa([61, 0, 0], [70, 10, 10]), CUTIE = pusa([0, 0, 24], [4, 10, 26]);
  assert.ok((4400 * 18.64 + 80 * 2) / 4480 > 10);
  assert.deepEqual(verifica([L60, STALP]), ['', '']);
  assert.deepEqual(verifica([L60, STALP, CUTIE]), ['', '', 'pe']);
  // martorul: fără stâlp, L60 cu cutia se răstoarnă (din 3.Cg-16 (ADR 0415): iar cutia cade odată cu el)
  assert.deepEqual(verifica([L60, CUTIE]), ['rastoarna', 'cade']);
});

test('și sarcinile sarcinilor se apleacă odată cu bucata: o scândură pusă pe o cutie de pe braț nu oprește aplecarea', () => {
  // pe brațul lui L60, la stânga piciorului: o cutie joasă (x 0 … 4, de la 24 la 24,5) și, pe ea, o scândură (x 0 … 9, de la
  // 24,5 la 25,5), la 0,5 deasupra brațului de la x = 4 încolo. La aplecare, brațul urcă spre scândură: la x = 4 (s = −6) o
  // atinge după asin(0,75 / 6) = 7,2°, înaintea stâlpului (~11°). Scândura stă pe cutie, nu pe L60, dar se apleacă și ea
  // odată cu el: L60 stă pe stâlp
  const L60 = inL(60, 4), STALP = pusa([61, 0, 0], [70, 10, 10]);
  const CUTIE = pusa([0, 0, 24], [4, 10, 24.5]), SCANDURA = pusa([0, 0, 24.5], [9, 10, 25.5]);
  assert.ok(Math.asin(0.75 / 6) * 180 / Math.PI < 10);
  assert.deepEqual(verifica([L60, STALP, CUTIE, SCANDURA]), ['', '', 'pe', 'pe']);
  // martorul: fără stâlp, L60 se răstoarnă (din 3.Cg-16 (ADR 0415): iar cutia și scândura cad odată cu el)
  assert.deepEqual(verifica([L60, CUTIE, SCANDURA]), ['rastoarna', 'cade', 'cade']);
});

test('axa e la cota vârfului celui mai de jos (ADR 0410, decizia 3): capătul scândurii se apleacă spre bloc, nu peste stâlpul de după el', () => {
  // scândura 0 … 50, aplecată în jurul muchiei de jos de la x = 20 (cota 10): colțul de jos al capătului (s = 30, la cota
  // axei) ajunge la x = 20 + 30·cos φ ≤ 50, deci se trage spre bloc. Un stâlp lipit de capăt, de la x = 50 (înalt de 8),
  // nu e atins: ar cădea. Cu axa mai jos (la cota 5), colțul ar ieși peste 50 (până la 20 + √(30² + 5²) = 50,41) și ar
  // atinge stâlpul după ~5°: ar sta, fals
  const SC = pusa([0, 0, 10], [50, 10, 14]);
  assert.ok(20 + Math.hypot(30, 5) > 50.25);
  assert.deepEqual(verifica([BLOC, SC, pusa([50, 0, 0], [60, 10, 8])]), ['', 'cade', '']);
});
