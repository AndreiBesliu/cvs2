/**
 * Greutatea pieselor de deasupra în verificarea din vederea „Modelul” (ADR 0348; felia 3.Cg-5), pe funcția pură a
 * motorului, `verificaModel`. O bucată (o piesă cu piesele prinse de ea) care stă pe alte piese, fără prindere, și care
 * stă (nu plutește, nu ar cădea, nu se răstoarnă), își dă greutatea, cu tot ce poartă, bucăților pe care stă: pe un singur
 * suport, toată, în centrul ei de greutate; pe mai multe locuri de contact, împărțită ca o pârghie (normă minimă, fără părți
 * negative), în mijlocul fiecărui contact. Bucata de dedesubt e judecată („ar cădea” sau „se răstoarnă”) cu sarcinile
 * primite; când ar sta singură, dar nu cu ele, are și `greutate`. O sarcină care cade ea însăși nu apasă.
 * Valorile sunt pe hârtie: lemnul are aceeași densitate peste tot, deci greutatea e volumul. Consola de bază, pe un stâlp de
 * 10 × 10 × 20 (x 0 … 10), e cutia de la x −10 la 20, groasă de 2 (600 mm³, centrul la x = 5, deasupra stâlpului).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Stare = { cade: boolean; rastoarna: boolean; greutate: boolean };
const Lm = L as unknown as {
  verificaModel(piese: readonly DeVerificat[], memo?: Map<string, boolean>, memoPe?: Map<string, boolean>, memoSprijin?: Map<string, number[]>, memoMasa?: Map<string, number[]>): { piese: (Stare & { pluteste: boolean; staPe: number[] })[]; bucati: number };
  imparteSarcina(c: readonly number[], puncte: readonly (readonly number[])[]): number[];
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
/** O cutie, așezată pe loc (plasa ei e chiar în lume), cu cheia după mărime (ca să se poată ține minte). */
const pusa = (a: P3, b: P3): DeVerificat => ({ T: mutare(0, 0, 0), tri: cutie(a, b), prinderi: [], cheie: `cutie|${a.join(',')}|${b.join(',')}` });
/** Ce spune verificarea despre fiecare piesă: ar cădea, se răstoarnă, din cauza greutății de deasupra. */
function verifica(piese: readonly DeVerificat[], memoPe?: Map<string, boolean>, memoSprijin?: Map<string, number[]>, memoMasa?: Map<string, number[]>): Stare[] {
  return Lm.verificaModel(piese, undefined, memoPe, memoSprijin, memoMasa).piese.map((p) => ({ cade: p.cade, rastoarna: p.rastoarna, greutate: p.greutate }));
}
const bine = (): Stare => ({ cade: false, rastoarna: false, greutate: false });
const cade = (greutate = false): Stare => ({ cade: true, rastoarna: false, greutate });
const rastoarna = (greutate = false): Stare => ({ cade: false, rastoarna: true, greutate });

const STALP = pusa([0, 0, 0], [10, 10, 20]);
const CONSOLA = pusa([-10, 0, 20], [20, 10, 22]);

test('greutatea de deasupra: o cutie grea pe capătul consolei o face să cadă; mai ușoară, sau spre stâlp, nu', () => {
  // cutia de 6 × 10 × 10 (600 mm³), cu centrul la x = 17, pe capătul consolei (x 14 … 20): centrul comun la
  // (600 · 5 + 600 · 17) / 1 200 = 11, în afara stâlpului (0 … 10): consola ar cădea, sub greutatea cutiei; cutia stă
  // (centrul ei e deasupra contactului, 14 … 20), iar stâlpul nu primește nimic de la o consolă care cade
  assert.deepEqual(verifica([STALP, CONSOLA, pusa([14, 0, 22], [20, 10, 32])]), [bine(), cade(true), bine()]);
  // cutia de 6 × 10 × 6 (360 mm³): centrul comun la (3 000 + 6 120) / 960 = 9,5, deasupra stâlpului: stă
  assert.deepEqual(verifica([STALP, CONSOLA, pusa([14, 0, 22], [20, 10, 28])]), [bine(), bine(), bine()]);
  // aceeași cutie grea, spre stâlp (centrul la x = 3): centrul comun la (3 000 + 1 800) / 1 200 = 4: stă
  assert.deepEqual(verifica([STALP, CONSOLA, pusa([0, 0, 22], [6, 10, 32])]), [bine(), bine(), bine()]);
  // fără cutie, consola stă (centrul ei, la 5)
  assert.deepEqual(verifica([STALP, CONSOLA]), [bine(), bine()]);
});

test('greutatea de deasupra: o sarcină care cade ea însăși nu apasă (avertismentul rămâne pe ea)', () => {
  // cutia de la x 16 la 26, cu centrul la 21, dincolo de capătul consolei (contactul, 16 … 20): ar cădea ea; consola,
  // fără sarcina ei, stă
  assert.deepEqual(verifica([STALP, CONSOLA, pusa([16, 0, 22], [26, 10, 32])]), [bine(), bine(), cade()]);
});

test('greutatea de deasupra: se adună din aproape în aproape, de sus în jos', () => {
  // două cutii de 6 × 10 × 5 (câte 300 mm³), una peste alta pe capătul consolei: consola primește 600 la x = 17, deci ar
  // cădea, sub greutatea lor; cele două stau
  const jos = pusa([14, 0, 22], [20, 10, 27]), sus = pusa([14, 0, 27], [20, 10, 32]);
  assert.deepEqual(verifica([STALP, CONSOLA, jos, sus]), [bine(), cade(true), bine(), bine()]);
  // martorul: doar cea de jos (300 la 17): centrul comun la (3 000 + 5 100) / 900 = 9: stă
  assert.deepEqual(verifica([STALP, CONSOLA, jos]), [bine(), bine(), bine()]);
  // în altă ordine a listei, la fel
  assert.deepEqual(verifica([sus, jos, CONSOLA, STALP]), [bine(), bine(), cade(true), bine()]);
});

test('greutatea de deasupra: pe masă, o sarcină pe capătul brațului răstoarnă piesa', () => {
  // piesa în L: piciorul de 10 × 10 × 20 și brațul de 30 × 10 × 2 pe el, prinse (o singură plasă): 2 600 mm³, centrul la
  // 7,31, deasupra piciorului: stă. Cu o cutie de 600 mm³ pe capătul brațului (x 24 … 30, centrul la 27): centrul comun la
  // (19 000 + 16 200) / 3 200 = 11, iar capătul brațului ar atinge masa abia după atan(22 / 20) = 47,7°: se răstoarnă,
  // sub greutatea cutiei
  const inL: DeVerificat = { T: mutare(0, 0, 0), tri: [...cutie([0, 0, 0], [10, 10, 20]), ...cutie([0, 0, 20], [30, 10, 22])], prinderi: [], cheie: 'L30' };
  assert.deepEqual(verifica([inL, pusa([24, 0, 22], [30, 10, 32])]), [rastoarna(true), bine()]);
  assert.deepEqual(verifica([inL]), [bine()]);
  // o cutie de 120 mm³ (6 × 10 × 2) pe capăt: (19 000 + 3 240) / 2 720 = 8,18: stă
  assert.deepEqual(verifica([inL, pusa([24, 0, 22], [30, 10, 24])]), [bine(), bine()]);
});

test('greutatea de deasupra: o punte pe două suporturi se împarte ca o pârghie, nu apasă toată pe fiecare', () => {
  // piesa în L cu brațul de 20 (2 400 mm³, centrul la 5,83) și un stâlp de 10 × 10 × 22 la x 50 … 60; puntea, de 40 × 10 × 4
  // (1 600 mm³, centrul la 35), stă pe capătul brațului (x 15 … 20, mijlocul la 17,5) și pe stâlp (x 50 … 55, la 52,5):
  // fiecare primește 1 600 · 17,5 / 35 = 800. Piesa în L: (14 000 + 800 · 17,5) / 3 200 = 8,75: stă. Martorul: cu toată
  // puntea pe capătul brațului, în punctul lui cel mai apropiat de centrul punții (x = 20), (14 000 + 32 000) / 4 000 = 11,5:
  // s-ar răsturna (alternativa b din ADR 0348)
  const inL: DeVerificat = { T: mutare(0, 0, 0), tri: [...cutie([0, 0, 0], [10, 10, 20]), ...cutie([0, 0, 20], [20, 10, 22])], prinderi: [], cheie: 'L20' };
  const stalp = pusa([50, 0, 0], [60, 10, 22]), puntea = pusa([15, 0, 22], [55, 10, 26]);
  assert.ok((14000 + 800 * 17.5) / 3200 < 9.9 && (14000 + 1600 * 20) / 4000 > 10.1);
  assert.deepEqual(verifica([inL, stalp, puntea]), [bine(), bine(), bine()]);
  // puntea mutată spre piesa în L (de la x 11 la 51; centrul la 31, contactele la 11 … 20 și 50 … 51, mijloacele la 15,5 și
  // 50,5): piesa în L primește 1 600 · 19,5 / 35 = 891,4 la 15,5: (14 000 + 13 817) / 3 291 = 8,45: tot stă
  assert.deepEqual(verifica([inL, stalp, pusa([11, 0, 22], [51, 10, 26])]), [bine(), bine(), bine()]);
});

test('împărțirea sarcinii: normă minimă, echilibrul în centru, fără părți negative; pe hârtie', () => {
  const aproape = (a: readonly number[], b: readonly number[], ce: string) => {
    assert.equal(a.length, b.length, ce);
    a.forEach((x, k) => assert.ok(Math.abs(x - b[k]!) < 1e-9, `${ce}: ${a.join(', ')} în loc de ${b.join(', ')}`));
  };
  // un singur loc: tot
  aproape(Lm.imparteSarcina([3, 4], [[1, 1]]), [1], 'un loc');
  // două locuri: pârghia, cu centrul proiectat pe segment (și dus la capăt, când iese din el)
  aproape(Lm.imparteSarcina([2.5, 3], [[0, 0], [10, 0]]), [0.75, 0.25], 'pârghia');
  aproape(Lm.imparteSarcina([14, 0], [[0, 0], [10, 0]]), [0, 1], 'dincolo de capăt');
  // trei locuri: chiar coordonatele baricentrice
  aproape(Lm.imparteSarcina([2, 3], [[0, 0], [10, 0], [0, 10]]), [0.5, 0.2, 0.3], 'triunghiul');
  // un pătrat, cu centrul în mijloc: părți egale; cu centrul la (7,5; 5): 1/8, 3/8, 3/8, 1/8 (normă minimă)
  aproape(Lm.imparteSarcina([5, 5], [[0, 0], [10, 0], [10, 10], [0, 10]]), [0.25, 0.25, 0.25, 0.25], 'pătratul, la mijloc');
  aproape(Lm.imparteSarcina([7.5, 5], [[0, 0], [10, 0], [10, 10], [0, 10]]), [0.125, 0.375, 0.375, 0.125], 'pătratul, spre dreapta');
  // centrul în afara pătratului (x = 15): latura cea mai apropiată, câte o jumătate
  aproape(Lm.imparteSarcina([15, 5], [[0, 0], [10, 0], [10, 10], [0, 10]]), [0, 0.5, 0.5, 0], 'pătratul, centrul în afară');
  // trei locuri pe o dreaptă, centrul lângă ea: normă minimă pe dreaptă (q = −4, 1, 6: 13/30, 1/3, 7/30)
  aproape(Lm.imparteSarcina([4, 3], [[0, 0], [5, 0], [10, 0]]), [13 / 30, 1 / 3, 7 / 30], 'pe o dreaptă');
  // același loc de două ori: părți egale
  aproape(Lm.imparteSarcina([0, 0], [[0, 0], [0, 0]]), [0.5, 0.5], 'același loc');
});

test('greutatea de deasupra: ținerea de minte nu schimbă nimic, iar construcțiile fără sarcini rămân cum erau', () => {
  const memoPe = new Map<string, boolean>(), memoSprijin = new Map<string, number[]>(), memoMasa = new Map<string, number[]>();
  const model = [STALP, CONSOLA, pusa([14, 0, 22], [20, 10, 32])];
  for (let k = 0; k < 2; k++) assert.deepEqual(verifica(model, memoPe, memoSprijin, memoMasa), [bine(), cade(true), bine()], `trecerea ${k + 1}`);
  // o piesă care plutește nu apasă și nu e judecată
  assert.deepEqual(verifica([STALP, CONSOLA, pusa([14, 0, 40], [20, 10, 50])]).map(s => s.greutate), [false, false, false]);
});
