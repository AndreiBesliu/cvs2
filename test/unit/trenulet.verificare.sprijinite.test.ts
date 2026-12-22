/**
 * Greutatea dată vecinelor în verificarea din vederea „Modelul” (ADR 0414; felia 3.Cg-12), pe funcția pură a motorului,
 * `verificaModel`. O bucată care stă doar fiindcă s-a aplecat până s-a sprijinit de o piesă vecină (ADR 0349, ADR 0410) îi
 * dă vecinei o parte din greutatea ei, cu tot ce poartă: împărțită ca o pârghie (ADR 0348) între locul pe care stă
 * (masa sau contactele de la început, la un loc) și locurile în care atinge fiecare vecină, în mijlocul fiecăruia. Vecina e
 * judecată din nou cu partea primită, pe lângă sarcinile ei de deasupra; dacă nu mai stă, are `sprijinita`, iar bucata
 * sprijinită de ea cade și ea, cu `vecinaCade` (felia 3.Cg-13). Pieselor pe care stă bucata nu le dă nimic lateral: le
 * dă deja toată greutatea ei (ADR 0348), deci un suport atins de bucata aplecată nu primește aceeași greutate de două ori.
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
type Stare = { cade: boolean; rastoarna: boolean; greutate: boolean; sprijinita: boolean; vecinaCade: boolean };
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
  return Lm.verificaModel(piese).piese.map((p) => ({ cade: p.cade, rastoarna: p.rastoarna, greutate: p.greutate, sprijinita: p.sprijinita, vecinaCade: p.vecinaCade }));
}
const bine = (): Stare => ({ cade: false, rastoarna: false, greutate: false, sprijinita: false, vecinaCade: false });
const rastoarna = (sprijinita = false): Stare => ({ ...bine(), rastoarna: true, sprijinita });
const cade = (sprijinita = false): Stare => ({ ...bine(), cade: true, sprijinita });
/** Bucata sprijinită de o vecină care nu mai ține (3.Cg-13): cade și ea, cu felul ei (de pe masă se răstoarnă, de pe piese
 *  ar cădea). */
const odata = (fel: 'cade' | 'rastoarna'): Stare => ({ ...bine(), [fel]: true, vecinaCade: true });

test('greutatea dată vecinelor: piesa sprijinită de consola unui stâlp îi dă o parte din greutate, iar stâlpul se răstoarnă', () => {
  // fiecare singur: stâlpul stă, piesa cu brațul se răstoarnă
  assert.deepEqual(verifica([stalp(4)]), [bine()]);
  assert.deepEqual(verifica([brat(4)]), [rastoarna()]);
  // împreună: piesa se sprijină de consolă; stâlpul primește 244,5 mm³ la x = 8,13 și se răstoarnă, din cauza ei (până la
  // 3.Cg-12, stâlpul „stătea”: vecina nu primea nimic), iar piesa, care stătea doar sprijinită de el, se răstoarnă odată cu
  // el (până la 3.Cg-13, „stătea”)
  assert.deepEqual(verifica([stalp(4), brat(4)]), [rastoarna(true), odata('rastoarna')]);
});

test('greutatea dată vecinelor: un stâlp mai lat, sau o piesă mai ușoară, ține; mai grea, nu', () => {
  // stâlpul de 5 (1 000 mm³ la x = 2,5) cu consola de 7 (280 mm³ la x = 8,5): centrul la 4 880 / 1 280 = 3,81; cu cei
  // 244,5 mm³ la x = 8,13, la (4 880 + 1 987) / 1 524,5 = 4,50 (pe motor, 4,54), în talpa lui (0 … 5): stă. Toată
  // greutatea pe consolă (900) sau partea pusă în centrul piesei l-ar răsturna
  assert.deepEqual(verifica([stalp(5), brat(4)]), [bine(), bine()]);
  // stâlpul de 4,2 (840 mm³ la x = 2,1) cu consola de 7,8 (312 mm³ la x = 8,1): centrul la 4 291 / 1 152 = 3,72; pragul,
  // (4,2 · 1 152 − 4 291) / (8,13 − 4,2) = 139 mm³. Brațul gros de 4 îi dă 244,5 (pe motor, 272 la 7,95): se răstoarnă
  assert.deepEqual(verifica([stalp(4.2), brat(4)]), [rastoarna(true), odata('rastoarna')]);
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
  // piesa, de pe bloc, ar cădea odată cu stâlpul
  assert.deepEqual(verifica([stalp(4, 25), bloc, brat(4, 5)]), [rastoarna(true), bine(), odata('cade')]);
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
  assert.deepEqual(verifica([blocLat, stalp(4, 20, 5), brat(4, 5)]), [bine(), cade(true), odata('cade')]);
  // singur, stâlpul stă pe bloc; cu stâlpul lat de 5, ține
  assert.deepEqual(verifica([blocLat, stalp(4, 20, 5)]), [bine(), bine()]);
  assert.deepEqual(verifica([blocLat, stalp(5, 20, 5), brat(4, 5)]), [bine(), bine(), bine()]);
});

test('greutatea dată vecinelor: contează cum stă piesa la judecata ei cu sarcinile, nu cum stătea singură', () => {
  // brațul gros de 1,6: talpa 2 × 22,6 (452 mm³ la x = 21, z = 11,3), brațul 160 mm³ la x = 15, z = 21,8; V = 612, centrul
  // la x = 19,43, z = 14,04: singură se apleacă pe consolă, iar consola primește (0,567·cos φ + 14,04·sin φ) / 11,87 =
  // 0,155 din 612, adică 95 mm³, peste pragul de 77,5: stâlpul se răstoarnă
  assert.deepEqual(verifica([stalp(4), brat(1.6)]), [rastoarna(true), odata('rastoarna')]);
  // cu o cutie de 2 × 30 (600 mm³ la x = 21) pe vârful tălpii, centrul comun ajunge la (11 892 + 12 600) / 1 212 = 20,21, în
  // talpă: cu sarcina ei, piesa stă dreaptă, fără să se aplece, deci nu se sprijină de consolă și nu-i dă nimic
  const cutiePeTalpa = piesa('cutie-pe-talpa', [[20, 0, 22.6], [22, 10, 52.6]]);
  assert.deepEqual(verifica([stalp(4), brat(1.6), cutiePeTalpa]), [bine(), bine(), bine()]);
  // la fel pentru o bucată de pe piese, pe blocul lat: brațul gros de 2 (V = 660, centrul la 19,18, z = 14,68) dă consolei
  // (0,818·cos φ + 14,68·sin φ) / 11,87 = 0,181 din 660, adică 120 mm³, iar stâlpul de pe bloc ar cădea (4,14); cu o cutie
  // de 2 × 40 (800 mm³ la x = 21) pe talpă, centrul comun ajunge la (12 660 + 16 800) / 1 460 = 20,18, în contact: stă drept
  const blocLat = piesa('bloc-lat', [[-10, 0, 0], [24, 10, 5]]);
  assert.deepEqual(verifica([blocLat, stalp(4, 20, 5), brat(2, 5)]), [bine(), cade(true), odata('cade')]);
  const cutieSus = piesa('cutie-pe-talpa-sus', [[20, 0, 28], [22, 10, 68]]);
  assert.deepEqual(verifica([blocLat, stalp(4, 20, 5), brat(2, 5), cutieSus]), [bine(), bine(), bine(), bine()]);
});

// --- Suportul atins de bucata aplecată (felia 3.Cg-13, după recenzia lui 3.Cg-12): nu primește aceeași greutate de două ori
/** S, o piesă în L pe masă: talpa x −10 … 10 (z 0 … 12; 2 400 mm³ la x = 0), puntea x −10 … 30 (z 12 … 16; 1 600 la x = 10)
 *  și turnul x 26 … 30 (z 16 … 36; 800 la x = 28). V = 4 800, centrul la x = 38 400 / 4 800 = 8, în talpă. */
const suportL = (sus = 0) => piesa(`suportL|${sus}`, [[-10, 0, sus], [10, 10, sus + 12]], [[-10, 0, sus + 12], [30, 10, sus + 16]], [[26, 0, sus + 16], [30, 10, sus + 36]]);
/** B, pe puntea lui S: talpa x 12 … 14 (z 16 … 16 + 21 + g) și brațul x 14 … 28, gros de g, deasupra turnului. */
const peL = (g: number, sus = 0) => piesa(`peL|${g}|${sus}`, [[12, 0, sus + 16], [14, 10, sus + 37 + g]], [[14, 0, sus + 37], [28, 10, sus + 37 + g]]);

test('suportul atins de bucata aplecată nu primește aceeași greutate de două ori: piesa în L ține', () => {
  // B, cu brațul gros de 3: talpa 2 × 24 (480 mm³ la x = 13), brațul 14 × 3 (420 la x = 21); V = 900, centrul la x = 16,73,
  // în afara tălpii (12 … 14): se apleacă peste x = 14 până când colțul (28, 37) al brațului coboară pe turn (z = 36):
  // 21·cos φ − 14·sin φ = 20, deci φ = 3,90°, la x = 29,40 (pe turn, 26 … 30); centrul ajunge la 17,87, între 14 și 29,40:
  // stă. Toată greutatea lui merge în S (și talpa, și locul atins sunt pe S), deci S o primește o singură dată: centrul
  // comun, (38 400 + 900 · 16,73) / 5 700 = 9,38, în talpă: stă. Până la 3.Cg-13, S primea și partea de pe turn (0,251 din
  // 900, la x = 29,40), centrul ajungea la 10,14, iar S „se răstoarna sub greutatea pieselor sprijinite de ea”
  assert.deepEqual(verifica([suportL(), peL(3)]), [bine(), bine()]);
  // martorii: S singur stă; fără turn, B ar cădea de pe punte; cu brațul gros de 6 (V = 1 380, centrul la 17,57), centrul
  // comun ajunge la (38 400 + 1 380 · 17,57) / 6 180 = 10,14, iar S se răstoarnă sub greutatea pieselor de deasupra: suportul
  // primește tot ce primea (ADR 0414, decizia 4)
  assert.deepEqual(verifica([suportL()]), [bine()]);
  const faraTurn = piesa('suportL-fara-turn', [[-10, 0, 0], [10, 10, 12]], [[-10, 0, 12], [30, 10, 16]]);
  assert.deepEqual(verifica([faraTurn, peL(3)]), [bine(), cade()]);
  // (din 3.Cg-16 (ADR 0415): B cade odată cu S)
  assert.deepEqual(verifica([suportL(), peL(6)]), [{ ...rastoarna(), greutate: true }, cade()]);
});

test('suportul atins de bucata aplecată, pe alte piese: nici el nu primește greutatea de două ori', () => {
  // aceeași scenă, ridicată cu 5 pe un bloc sub talpa lui S (x −10 … 10, z 0 … 5): S stă pe bloc, B pe S. Cu partea de pe
  // turn primită a doua oară, S ar fi căzut de pe bloc
  const sub = piesa('sub-L', [[-10, 0, 0], [10, 10, 5]]);
  assert.deepEqual(verifica([sub, suportL(5), peL(3, 5)]), [bine(), bine(), bine()]);
  // (din 3.Cg-16 (ADR 0415): B cade odată cu S)
  assert.deepEqual(verifica([sub, suportL(5), peL(6, 5)]), [bine(), { ...cade(), greutate: true }, cade()]);
});

// --- Suportul indirect (felia 3.Cg-14, după recenzia lui 3.Cg-12 și 3.Cg-13): nici suportul suportului nu primește aceeași
// greutate de două ori
/** S, o piesă în L cu turnul mai înalt: talpa x −12 … 10 (z 0 … 12; 2 640 mm³ la x = −1), puntea x −12 … 30 (z 12 … 16;
 *  1 680 la x = 9) și turnul x 26 … 30 (z 16 … 40; 960 la x = 28). V = 5 280, centrul la x = 39 360 / 5 280 = 7,45, în
 *  talpă (−12 … 10). */
const suportLInalt = (sus = 0, turn = true) => piesa(`suportLInalt|${sus}|${turn}`, [[-12, 0, sus], [10, 10, sus + 12]], [[-12, 0, sus + 12], [30, 10, sus + 16]], ...(turn ? [[[26, 0, sus + 16], [30, 10, sus + 40]] as [P3, P3]] : []));
/** X, o cărămidă pe puntea lui S: x 11 … 25, z 16 … 20 (560 mm³ la x = 18). */
const caramida = (sus = 0) => piesa(`caramida|${sus}`, [[11, 0, sus + 16], [25, 10, sus + 20]]);
/** B, pe cărămidă: talpa x 12 … 14 (z 20 … 41 + g) și brațul x 14 … 28, gros de g, deasupra turnului. */
const peCaramida = (g: number, sus = 0) => piesa(`peCaramida|${g}|${sus}`, [[12, 0, sus + 20], [14, 10, sus + 41 + g]], [[14, 0, sus + 41], [28, 10, sus + 41 + g]]);

test('suportul indirect al bucății aplecate nu primește aceeași greutate de două ori: piesa în L de sub cărămidă ține', () => {
  // B, cu brațul gros de 4: talpa 2 × 25 (500 mm³ la x = 13, z = 32,5), brațul 14 × 4 (560 la x = 21, z = 43); V = 1 060,
  // centrul la x = 17,23, z = 38,05, în afara tălpii (12 … 14): se apleacă peste x = 14 (la cota 20, pe cărămidă) până când
  // colțul (28, 41) al brațului coboară pe turn (z = 40): 21·cos φ − 14·sin φ = 20, deci φ = 3,90°, la x = 29,40; centrul
  // ajunge la 14 + 3,23·cos φ + 18,05·sin φ = 18,45, între 14 și 29,40: stă. B stă pe X, iar X pe S: toată greutatea lui B
  // ajunge în S prin X (X cu B: (10 080 + 18 260) / 1 620 = 17,49, în contactul cu puntea, 11 … 25: stă și dă lui S 1 620
  // la x = 17,49). S cu ele: (39 360 + 28 340) / 6 900 = 9,81, în talpă: stă; pragul, (69 000 − 67 700) / (29,40 − 10) =
  // 67 mm³ în plus pe turn. Până la 3.Cg-14, S primea și partea de pe turn (0,289 din 1 060, adică 306 mm³ la x = 29,40),
  // centrul ajungea la (67 700 + 8 996) / 7 206 = 10,64, S „se răstoarna” fiindcă „nu ține greutatea piesei sprijinite de
  // ea”, iar B cădea odată cu el
  assert.deepEqual(verifica([suportLInalt(), caramida(), peCaramida(4)]), [bine(), bine(), bine()]);
  // martorii: S singur, și cu cărămida, stă; fără turn, B ar cădea de pe cărămidă; cu brațul gros de 6 (talpa 540 la x = 13,
  // brațul 840 la x = 21; V = 1 380), S primește prin X 1 940 la x = 34 740 / 1 940 = 17,91, centrul comun ajunge la
  // (39 360 + 34 740) / 7 220 = 10,26, iar S se răstoarnă sub greutatea pieselor de deasupra: greutatea lui B ajunge la S
  assert.deepEqual(verifica([suportLInalt()]), [bine()]);
  assert.deepEqual(verifica([suportLInalt(), caramida()]), [bine(), bine()]);
  assert.deepEqual(verifica([suportLInalt(0, false), caramida(), peCaramida(4)]), [bine(), bine(), cade()]);
  // (din 3.Cg-16 (ADR 0415): cărămida și B cad odată cu S)
  assert.deepEqual(verifica([suportLInalt(), caramida(), peCaramida(6)]), [{ ...rastoarna(), greutate: true }, cade(), cade()]);
});

test('suportul indirect, pe trei niveluri: nici suportul de pe un bloc nu primește greutatea de două ori', () => {
  // aceeași scenă, ridicată cu 5 pe un bloc sub talpa lui S (x −12 … 10, z 0 … 5): B pe X, X pe S, S pe bloc. Cu partea de
  // pe turn primită a doua oară, S ar fi căzut de pe bloc (10,64, în afara contactului), iar B odată cu el
  const sub = piesa('sub-L-inalt', [[-12, 0, 0], [10, 10, 5]]);
  assert.deepEqual(verifica([sub, suportLInalt(5), caramida(5), peCaramida(4, 5)]), [bine(), bine(), bine(), bine()]);
  assert.deepEqual(verifica([sub, suportLInalt(5)]), [bine(), bine()]);
  // (din 3.Cg-16 (ADR 0415): cărămida și B cad odată cu S)
  assert.deepEqual(verifica([sub, suportLInalt(5), caramida(5), peCaramida(6, 5)]), [bine(), { ...cade(), greutate: true }, cade(), cade()]);
});

// --- Suportul care primește doar o parte prin lanț (felia 3.Cg-15, după recenzia lui 3.Cg-12…3.Cg-14): partea laterală
// e w·V·(1 − f), unde f e partea din greutatea bucății care ajunge chiar în vecină pe lanțul de suporturi (ADR 0414,
// decizia 4). Cu un singur suport pe fiecare nivel, f = 1 (scenele de mai sus); fără legătură, f = 0 (stâlpul cu consolă).
/** T, un bloc pe masă în spatele punții lui S (pe y, deci nu-l atinge): x 11 … 25, y 10,5 … `Y`, z 0 … 16. */
const blocSpate = (Y: number) => piesa(`blocSpate|${Y}`, [[11, 10.5, 0], [25, Y, 16]]);
/** X, o cărămidă pe puntea lui S și pe T: x 11 … 25, y 0 … `Y`, z 16 … 20 (14 · `Y` · 4 mm³, la x = 18, y = `Y` / 2). */
const caramidaLata = (Y: number) => piesa(`caramidaLata|${Y}`, [[11, 0, 16], [25, Y, 20]]);

test('suportul care primește prin cărămidă doar o parte din bucata aplecată îi primește restul pe turn: piesa în L se răstoarnă', () => {
  // X (1 120 mm³ la x = 18, y = 10) stă pe puntea lui S (contactul y 0 … 10, mijlocul (18, 5)) și pe T (y 10,5 … 20,
  // mijlocul (18, 15,25)); B (V = 1 060 la x = 17,23, y = 5, ca mai sus) stă pe X și se apleacă pe turnul lui S. X cu B:
  // V = 2 180, la x = (20 160 + 18 264) / 2 180 = 17,63, y = (11 200 + 5 300) / 2 180 = 7,569, în contacte: stă și se
  // împarte ca o pârghie pe dreapta celor două mijloace: S primește (15,25 − 7,569) / (15,25 − 5) = 0,7494 (1 633,7 la
  // (18, 5)), T restul (546,3). Deci doar 0,7494 din B ajunge în S prin lanț, iar restul de 0,2506 din partea de pe turn
  // (0,289 din 1 060, 306 mm³ la x = 29,40; pe motor 0,306, 325 mm³) vine lateral: 76,8 mm³ (pe motor 81,4). S cu
  // sarcina de pe punte: (39 360 + 1 633,7 · 18) / 6 913,7 = 9,946, în talpă; cu partea laterală, (68 766,6 + 76,8 ·
  // 29,40) / 6 990,5 = 10,16 (pe motor 10,17), dincolo de talpă (10) și de toleranța ei (0,05): S se răstoarnă din cauza
  // piesei sprijinite de el, iar B, care stătea doar sprijinită de el, cade odată cu el. Până la 3.Cg-15, S, fiind sub B,
  // nu primea nimic lateral și „stătea”. din 3.Cg-16 (ADR 0415): X rămâne doar pe T, cu centrul (y = 10) în afara lui (10,5 … 20), și cade
  // odată cu S
  assert.deepEqual(verifica([suportLInalt(), blocSpate(20), caramidaLata(20), peCaramida(4)]), [rastoarna(true), bine(), cade(), odata('cade')]);
  // martorii: fără B, toate stau; fără turn, B ar cădea de pe cărămidă
  assert.deepEqual(verifica([suportLInalt(), blocSpate(20), caramidaLata(20)]), [bine(), bine(), bine()]);
  assert.deepEqual(verifica([suportLInalt(0, false), blocSpate(20), caramidaLata(20), peCaramida(4)]), [bine(), bine(), bine(), cade()]);
});

test('suportul care primește prin cărămidă aproape toată bucata primește lateral doar restul: piesa în L ține', () => {
  // cu T îngust (y 10,5 … 12): X (672 mm³ la y = 6) cu B, V = 1 732 la y = (4 032 + 5 300) / 1 732 = 5,388; S primește
  // (11,25 − 5,388) / (11,25 − 5) = 0,9379 (1 624,5 la (18, 5)), deci lateral doar 0,0621 din cei 306 (19,0 mm³; pe motor
  // 20,2). S: (39 360 + 1 624,5 · 18 + 19,0 · 29,40) / 6 923,5 = 9,99, în talpă: stă. Cu toată partea de pe turn (306 mm³,
  // cum o dădea 3.Cg-12 oricărei vecine) S ar ajunge la (68 601 + 8 996) / 7 210,5 = 10,76 și s-ar răsturna
  assert.deepEqual(verifica([suportLInalt(), blocSpate(12), caramidaLata(12), peCaramida(4)]), [bine(), bine(), bine(), bine()]);
});

test('și pe un singur nivel: bucata pe punte și pe T dă suportului lateral doar ce nu-i dă prin talpă', () => {
  // S cu talpa până la x = 9 (talpa 2 520 mm³ la x = −1,5, puntea 1 680 la 9, turnul 960 la 28; V = 5 160 la x = 7,407);
  // B direct pe punte și pe T: talpa x 12 … 14, y 0 … 20, z 16 … 49 (1 320 mm³ la (13, 10, 32,5)) și brațul x 14 … 28,
  // y 0 … 10, z 41 … 49 (1 120 la (21, 5, 45)); V = 2 440, la x = 16,67, y = 7,705, z = 38,24. Pe contactele de la
  // început (mijloacele (13, 5) pe S și (13, 15,25) pe T), S primește (15,25 − 7,705) / 10,25 = 0,7361 (1 796,1 la (13, 5))
  // și T restul (643,9). Centrul e dincolo de muchia x = 14: B se apleacă peste ea până când colțul (28, 41) atinge turnul
  // (z = 40): 25·cos φ − 14·sin φ = 24, φ = 3,86°, la x = 29,65; centrul ajunge la (18,16, 7,705), iar pârghia dintre locul
  // rămas ((14, 10), pe muchie) și turn ((29,65, 5)) dă turnului 0,284 din 2 440 (692,7 mm³; pe motor 0,304, 742,7). Lui S îi
  // vine lateral (1 − 0,7361) din ea: 182,8 mm³ (pe motor 196,0). S cu sarcina din talpa lui B: (38 220 + 1 796,1 · 13) /
  // 6 956,1 = 8,85, în talpă (9); cu partea laterală, (61 569,3 + 182,8 · 29,65) / 7 138,9 = 9,38: se răstoarnă, iar B cade
  // odată cu el. Până la 3.Cg-15, S, suportul direct al lui B, nu primea nimic lateral și „stătea”
  const S9 = piesa('suportL-talpa-9', [[-12, 0, 0], [9, 10, 12]], [[-12, 0, 12], [30, 10, 16]], [[26, 0, 16], [30, 10, 40]]);
  const B20 = piesa('pe-punte-si-T', [[12, 0, 16], [14, 20, 49]], [[14, 0, 41], [28, 10, 49]]);
  assert.deepEqual(verifica([S9, blocSpate(20), B20]), [rastoarna(true), bine(), odata('cade')]);
  // martorul: S singur stă
  assert.deepEqual(verifica([S9]), [bine()]);
});
