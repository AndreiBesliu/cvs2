/**
 * Greutatea dată vecinelor în verificarea din vederea „Modelul” (ADR 0414; felia 3.Cg-12), pe funcția pură a motorului,
 * `verificaModel`. O bucată care stă doar fiindcă s-a aplecat până s-a sprijinit de o piesă vecină (ADR 0349, ADR 0410) îi
 * dă vecinei o parte din greutatea ei, cu tot ce poartă: împărțită ca o pârghie (ADR 0348) între locul pe care stă
 * (masa sau contactele de la început, la un loc) și locurile în care atinge fiecare vecină, în mijlocul fiecăruia. Vecina e
 * judecată din nou cu partea primită, pe lângă sarcinile ei de deasupra; dacă nu mai stă, are `sprijinita`.
 *
 * Valorile sunt pe hârtie (lemnul are aceeași densitate peste tot, deci greutatea e volumul; totul e lat de 10 pe y, deci
 * pe hârtie e o secțiune pe x și z):
 * - **N4**, un stâlp cu o consolă sus: stâlpul 4 × 20 (x 0 … 4; 800 mm³ la x = 2) și consola 8 × 4 (x 4 … 12, z 16 … 20;
 *   320 mm³ la x = 8). Centrul la x = 4 160 / 1 120 = 3,71, în talpa lui (0 … 4): stă singur.
 * - **U4**, o piesă cu talpa îngustă și un braț greu spre stâlp: talpa 2 × 25 (x 20 … 22; 500 mm³ la x = 21, z = 12,5) și
 *   brațul 10 × 4 (x 10 … 20, z 21 … 25; 400 mm³ la x = 15, z = 23). V = 900, centrul la x = 18,33, z = 17,17, în afara
 *   tălpii: singură se răstoarnă (se apleacă peste muchia x = 20 și nu ajunge pe masă în 15°).
 * - Lângă N4, U4 se apleacă peste x = 20 până când colțul de jos din stânga al brațului, (10, 21), atinge consola (z = 20):
 *   21·cos φ − 10·sin φ = 20, deci φ = 5,23°, la x = 20 − (10·cos φ + 21·sin φ) = 8,13 (pe consolă, 4 … 12). Centrul ajunge
 *   la x = 20 − (1,667·cos φ + 17,17·sin φ) = 16,77, între 8,13 și 20: stă.
 * - Pârghia: consola primește (20 − 16,77) / (20 − 8,13) = 0,272 din 900, adică 244,5 mm³, la x = 8,13. Cu ea, centrul
 *   stâlpului ajunge la (4 160 + 244,5 · 8,13) / (1 120 + 244,5) = 4,51, în afara tălpii: se răstoarnă. Pragul: N4 stă cât
 *   primește cel mult (4 480 − 4 160) / (8,13 − 4) = 77,5 mm³.
 * - Pe motor, aplecarea merge până la sfertul de milimetru al ciocnirii (ADR 0349, decizia 3), cu vreo 1,4° mai departe:
 *   centrul ajunge la 16,35, locul atins e la 7,95, iar consola primește 0,303 din 900 (272 mm³). Verdictele sunt aceleași;
 *   martorii de mai jos au loc de ambele cifre.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Stare = { cade: boolean; rastoarna: boolean; greutate: boolean; sprijinita: boolean };
const Lm = L as unknown as {
  verificaModel(piese: readonly DeVerificat[]): { piese: (Stare & { pluteste: boolean; staPe: number[] })[]; bucati: number };
};

/** Cutia de la `a` la `b`, ca plasă închisă cu fețele spre afară (12 triunghiuri). */
function cutie(a: P3, b: P3): Tri[] {
  const v = (k: number): P3 => [k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  const tri: Tri[] = [];
  for (const [p, q, r, s] of fete) tri.push([v(p!), v(q!), v(r!)], [v(p!), v(r!), v(s!)]);
  return tri;
}
/** O piesă din câteva cutii lipite (o singură plasă, fără lemn comun), pusă pe loc, cu cheia ei. */
const piesa = (cheie: string, ...cutii: [P3, P3][]): DeVerificat => ({
  T: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, tri: cutii.flatMap(([a, b]) => cutie(a, b)), prinderi: [], cheie,
});
/** Stâlpul cu consolă: stâlpul de lățime `lat` (x 0 … lat), înalt de `h`, de la z = `sus`; consola de la x = lat la 12,
 *  groasă de 4. */
const stalp = (lat: number, h = 20, sus = 0) => piesa(`stalp|${lat}|${h}|${sus}`, [[0, 0, sus], [lat, 10, sus + h]], [[lat, 0, sus + h - 4], [12, 10, sus + h]]);
/** Piesa cu talpa îngustă (x 20 … 22) și brațul spre stâlp (x 10 … 20), gros de `gros`, de la z = 21 + `sus`. */
const brat = (gros: number, sus = 0) => piesa(`brat|${gros}|${sus}`, [[20, 0, sus], [22, 10, sus + 21 + gros]], [[10, 0, sus + 21], [20, 10, sus + 21 + gros]]);

function verifica(piese: readonly DeVerificat[]): Stare[] {
  return Lm.verificaModel(piese).piese.map((p) => ({ cade: p.cade, rastoarna: p.rastoarna, greutate: p.greutate, sprijinita: p.sprijinita }));
}
const bine = (): Stare => ({ cade: false, rastoarna: false, greutate: false, sprijinita: false });
const rastoarna = (sprijinita = false): Stare => ({ cade: false, rastoarna: true, greutate: false, sprijinita });
const cade = (sprijinita = false): Stare => ({ cade: true, rastoarna: false, greutate: false, sprijinita });

test('greutatea dată vecinelor: piesa sprijinită de consola unui stâlp îi dă o parte din greutate, iar stâlpul se răstoarnă', () => {
  // fiecare singur: stâlpul stă, piesa cu brațul se răstoarnă
  assert.deepEqual(verifica([stalp(4)]), [bine()]);
  assert.deepEqual(verifica([brat(4)]), [rastoarna()]);
  // împreună: piesa stă, sprijinită de consolă; stâlpul primește 244,5 mm³ la x = 8,13 și se răstoarnă, din cauza ei
  // (până la 3.Cg-12, stâlpul „stătea”: vecina nu primea nimic)
  assert.deepEqual(verifica([stalp(4), brat(4)]), [rastoarna(true), bine()]);
});

test('greutatea dată vecinelor: un stâlp mai lat, sau o piesă mai ușoară, ține; mai grea, nu', () => {
  // stâlpul de 5 (1 000 mm³ la x = 2,5) cu consola de 7 (280 mm³ la x = 8,5): centrul la 4 880 / 1 280 = 3,81; cu cei
  // 244,5 mm³ la x = 8,13, la (4 880 + 1 987) / 1 524,5 = 4,50 (pe motor, 4,54), în talpa lui (0 … 5): stă. Toată
  // greutatea pe consolă (900) sau partea pusă în centrul piesei l-ar răsturna
  assert.deepEqual(verifica([stalp(5), brat(4)]), [bine(), bine()]);
  // stâlpul de 4,2 (840 mm³ la x = 2,1) cu consola de 7,8 (312 mm³ la x = 8,1): centrul la 4 291 / 1 152 = 3,72; pragul,
  // (4,2 · 1 152 − 4 291) / (8,13 − 4,2) = 139 mm³. Brațul gros de 4 îi dă 244,5 (pe motor, 272 la 7,95): se răstoarnă
  assert.deepEqual(verifica([stalp(4.2), brat(4)]), [rastoarna(true), bine()]);
  // brațul gros de 1: talpa 2 × 22 (440 mm³ la z = 11), brațul 100 mm³ la z = 21,5; V = 540, centrul la x = 19,89, z = 12,94
  // (tot în afara tălpii, deci se apleacă la fel, φ = 5,23°); ajunge la x = 20 − (0,111·cos φ + 12,94·sin φ) = 18,71, iar
  // consola primește 1,293 / 11,87 = 0,109 din 540, adică 58,8 mm³ (pe motor, 70,7 la 7,83): centrul stâlpului, la
  // (4 291 + 58,8 · 8,13) / 1 210,8 = 3,94 (pe motor 3,96), în talpă: stă. Toată greutatea pe consolă (540), părți egale
  // (270) sau partea pusă în centrul piesei, nu în locul atins (la 18,71), l-ar răsturna (5,0, 4,5, 4,5)
  assert.deepEqual(verifica([stalp(4.2), brat(1)]), [bine(), bine()]);
});

test('greutatea dată vecinelor: și o bucată care stă pe alte piese, aplecată până pe consolă, îi dă o parte', () => {
  // aceeași piesă, ridicată cu 5 pe un bloc (x 16 … 24, z 0 … 5): stă pe bloc doar pe talpă (x 20 … 22), centrul (18,33)
  // iese din contact, deci se apleacă peste x = 20, la cota tălpii (ADR 0410): aceeași aplecare, aceeași parte, 244,5 mm³
  // la x = 8,13. Stâlpul, înalt acum de 25 (1 000 mm³ la x = 2) cu consola sus (320 mm³ la x = 8): centrul la 4 560 / 1 320
  // = 3,45; cu partea primită, la (4 560 + 1 987) / 1 564,5 = 4,18, în afara tălpii: se răstoarnă
  const bloc = piesa('bloc', [[16, 0, 0], [24, 10, 5]]);
  assert.deepEqual(verifica([stalp(4, 25), bloc, brat(4, 5)]), [rastoarna(true), bine(), bine()]);
  assert.deepEqual([...Lm.verificaModel([stalp(4, 25), bloc, brat(4, 5)]).piese[2]!.staPe], [1]);
  // fără stâlp, piesa ar cădea de pe bloc; cu stâlpul lat de 5 (1 250 mm³ la x = 2,5, consola 280 la x = 8,5: 5 505 /
  // 1 530 = 3,60; cu partea primită, (5 505 + 1 987) / 1 774,5 = 4,22, în talpă): stă
  assert.equal(Lm.verificaModel([bloc, brat(4, 5)]).piese[1]!.cade, true);
  assert.deepEqual(verifica([stalp(5, 25), bloc, brat(4, 5)]), [bine(), bine(), bine()]);
});

test('greutatea dată vecinelor: vecina e judecată cu partea primită și cu sarcinile ei de deasupra', () => {
  // o cutie de 2 × 20 (400 mm³ la x = 1) pe vârful stâlpului (x 0 … 2) îl ține: (4 160 + 400 + 1 987) / (1 120 + 400 +
  // 244,5) = 3,71, în talpă. Fără sarcina ei de deasupra, partea primită l-ar răsturna (4,51)
  const cutieSus = piesa('cutie-sus', [[0, 0, 20], [2, 10, 40]]);
  assert.deepEqual(verifica([stalp(4), brat(4), cutieSus]), [bine(), bine(), bine()]);
});

test('greutatea dată vecinelor: o vecină care stă pe alte piese ar cădea, din cauza piesei sprijinite de ea', () => {
  // stâlpul și piesa cu brațul, ridicate amândouă cu 5 pe un bloc lat (x −10 … 24): stâlpul stă pe bloc pe talpa lui
  // (0 … 4), cu centrul la 3,71; piesa stă pe bloc pe talpă (20 … 22) și se apleacă până pe consolă, la fel ca pe masă. Cu
  // partea primită (244,5 mm³ la 8,13), centrul stâlpului ajunge la 4,51, în afara contactului: ar cădea, iar aplecat peste
  // x = 4 nu se sprijină pe nimic în 15°
  const blocLat = piesa('bloc-lat', [[-10, 0, 0], [24, 10, 5]]);
  assert.deepEqual(verifica([blocLat, stalp(4, 20, 5), brat(4, 5)]), [bine(), cade(true), bine()]);
  // singur, stâlpul stă pe bloc; cu stâlpul lat de 5, ține
  assert.deepEqual(verifica([blocLat, stalp(4, 20, 5)]), [bine(), bine()]);
  assert.deepEqual(verifica([blocLat, stalp(5, 20, 5), brat(4, 5)]), [bine(), bine(), bine()]);
});

test('greutatea dată vecinelor: contează cum stă piesa la judecata ei cu sarcinile, nu cum stătea singură', () => {
  // brațul gros de 1,6: talpa 2 × 22,6 (452 mm³ la x = 21, z = 11,3), brațul 160 mm³ la x = 15, z = 21,8; V = 612, centrul
  // la x = 19,43, z = 14,04: singură se apleacă pe consolă, iar consola primește (0,567·cos φ + 14,04·sin φ) / 11,87 =
  // 0,155 din 612, adică 95 mm³, peste pragul de 77,5: stâlpul se răstoarnă
  assert.deepEqual(verifica([stalp(4), brat(1.6)]), [rastoarna(true), bine()]);
  // cu o cutie de 2 × 30 (600 mm³ la x = 21) pe vârful tălpii, centrul comun ajunge la (11 892 + 12 600) / 1 212 = 20,21, în
  // talpă: cu sarcina ei, piesa stă dreaptă, fără să se aplece, deci nu se sprijină de consolă și nu-i dă nimic
  const cutiePeTalpa = piesa('cutie-pe-talpa', [[20, 0, 22.6], [22, 10, 52.6]]);
  assert.deepEqual(verifica([stalp(4), brat(1.6), cutiePeTalpa]), [bine(), bine(), bine()]);
  // la fel pentru o bucată de pe piese, pe blocul lat: brațul gros de 2 (V = 660, centrul la 19,18, z = 14,68) dă consolei
  // (0,818·cos φ + 14,68·sin φ) / 11,87 = 0,181 din 660, adică 120 mm³, iar stâlpul de pe bloc ar cădea (4,14); cu o cutie
  // de 2 × 40 (800 mm³ la x = 21) pe talpă, centrul comun ajunge la (12 660 + 16 800) / 1 460 = 20,18, în contact: stă drept
  const blocLat = piesa('bloc-lat', [[-10, 0, 0], [24, 10, 5]]);
  assert.deepEqual(verifica([blocLat, stalp(4, 20, 5), brat(2, 5)]), [bine(), cade(true), bine()]);
  const cutieSus = piesa('cutie-pe-talpa-sus', [[20, 0, 28], [22, 10, 68]]);
  assert.deepEqual(verifica([blocLat, stalp(4, 20, 5), brat(2, 5), cutieSus]), [bine(), bine(), bine(), bine()]);
});
