/**
 * Căderea trage după ea piesele care se țin de piesa care cade (ADR 0415; felia 3.Cg-16), pe funcția pură a motorului,
 * `verificaModel`. După judecata obișnuită, ce cade se scoate din scenă, iar restul se judecă din nou, cu aceeași masă,
 * până nu mai cade nimic nou. O piesă care cade așa are `trasa`, iar `odataCu` spune piesele cu care cade (căzute înainte
 * sau odată cu ea, pe care stătea sau de care se sprijinea), când judecata din nou nu-i dă o cauză a ei. O sarcină care cade
 * nu e o cauză: o piesă se judecă întâi singură (ADR 0347), deci o sarcină doar o poate face să cadă, nu s-o țină.
 *
 * Valorile sunt pe hârtie (lemnul are aceeași densitate peste tot, deci greutatea e volumul; totul e lat de 10 pe y, deci
 * pe hârtie e o secțiune pe x și z):
 * - **U4** (`brat(4)`, ca în proba lui 3.Cg-12): talpa 2 × 25 (x 20 … 22; 500 mm³ la x = 21) și brațul 10 × 4 (x 10 … 20,
 *   z 21 … 25; 400 mm³ la x = 15). V = 900 la x = 18,33, în afara tălpii: singură se răstoarnă. Fața ei de sus e la z = 25,
 *   de la x = 10 la 22.
 * - **T**, un cub 4 × 4 pe U4 (x 18 … 22, z 25 … 29; 160 mm³ la x = 20): centrul lui e în locul pe care stă (18 … 22), deci
 *   stă pe U4. Cu U4 scoasă, T nu mai are niciun sprijin spre masă: cade odată cu U4. Martorul: pe o piesă cu talpa lată
 *   (x 20 … 26: 1 500 mm³ la 23, cu brațul, 1 900 la 21,26, în talpă), care stă, T stă.
 * - **N2** (`stalp(2)`): stâlpul 2 × 20 (x 0 … 2; 400 mm³ la x = 1) și consola 10 × 4 (x 2 … 12, z 16 … 20; 400 mm³ la x = 7).
 *   V = 800 la x = 4, în afara tălpii (0 … 2): se răstoarnă singur, spre dreapta, peste muchia x = 2; consola coboară și nu
 *   ajunge la masă (16·cos φ = 10·sin φ abia la 58°) nici la U4 (în 15°, colțul ei de sus ajunge la x = 16,8, z = 16,7).
 *   Lângă N2, U4 se apleacă pe consolă, ca pe a lui N4 (ADR 0414: φ = 5,23°, locul atins la x = 8,13) și stă: N2 a căzut
 *   deja, deci nu mai e judecat cu partea primită (ADR 0414, „Ce nu face”). Cu N2 scoasă, U4 nu mai are de ce să se
 *   sprijine: se răstoarnă odată cu N2.
 * - **Placa pe un stâlp, cu o sarcină:** stâlpul P (x 0 … 10, z 0 … 10), placa C (x 0 … 18, z 10 … 12; 360 mm³ la x = 9, în
 *   locul ei, 0 … 10: stă singură) și sarcina H (x 14 … 18, z 12 … 20; 320 mm³ la x = 16, în locul ei pe C). Cu H, C are
 *   680 mm³ la x = 12,29, cu 2,29 în afara stâlpului: ar cădea sub greutatea pieselor de deasupra (ADR 0348). Cu C scoasă,
 *   H nu mai are niciun sprijin: cade odată cu C.
 * - **Placa pe un stâlp și pe U4:** stâlpul Q (x −10 … 0, z 0 … 25) și placa X (x −6 … 12, z 25 … 27; 360 mm³ la x = 3):
 *   locul ei e pe Q (−6 … 0) și pe U4 (10 … 12), cu învelitoarea −6 … 12, care cuprinde 3: stă. U4 se răstoarnă singură
 *   (judecată întâi fără sarcină, ADR 0347). Cu U4 scoasă, X rămâne pe Q, cu centrul cu 3 în afara lui: ar cădea, odată cu
 *   U4. Martorul: placa (x −14 … 12; 520 mm³ la x = −1), cu centrul pe Q (−10 … 0), stă și fără U4: nu se marchează orice
 *   piesă care atinge una care cade.
 * - **K pe masă și pe U4:** talpa x 30 … 32, z 0 … 27 (540 mm³ la x = 31) și brațul x 12 … 30, z 25 … 27 (360 mm³ la x = 21):
 *   900 mm³ la x = 27, în afara tălpii; brațul stă și pe fața de sus a lui U4 (x 12 … 22), deci locul lui e 12 … 32 și K stă.
 *   Cu U4 scoasă, K se apleacă spre stânga peste muchia x = 30: în 15°, capătul brațului (x = 12) coboară cu 18 · sin 15° =
 *   4,66 mm, la z = 20,3, fără să ajungă la masă sau la altă piesă: se răstoarnă odată cu U4. Martorul: pe o piesă cu talpa
 *   lată, care stă, K stă. Pe masă, K nu are `staPe`: piesele pe care se mai sprijină le ține minte judecata lui pe masă.
 * - **Cubul de pe U4 sprijinită de N2:** U4 se răstoarnă odată cu N2 (mai sus), iar cubul C (x 14 … 20, z 25 … 27) pe brațul
 *   ei cade odată cu U4; cubul nu e o cauză a lui U4 (cade abia după ea).
 * - **Z pe N2 și pe U4:** talpa lui Z pe consola lui N2 (x 4 … 7, z 20 … 27; 210 mm³ la x = 5,5) și placa ei pe U4 (x 7 … 22,
 *   z 25 … 27; 300 mm³ la x = 14,5): 510 mm³ la x = 10,79, în locul ei pe amândouă (4 … 22): stă. Fără N2, stă doar pe U4
 *   (10 … 22), tot cu centrul înăuntru: stă și acolo, până se răstoarnă U4 (fără consolă). Z cade odată cu amândouă, pe
 *   care stătea, deși la judecata fără N2 cade doar odată cu U4.
 * - **Placa aplecată, adusă pe stâlp de o sarcină (3.Cg-17, din recenzia lui 3.Cg-16):** stâlpul S (x 0 … 10, z 0 … 20) și
 *   placa P (x 0 … 24, z 20 … 22; 48 mm² la x = 12, în afara lui S): singură, P se apleacă spre dreapta peste muchia x = 10,
 *   la z = 20 (ADR 0410). Vecina N: stâlpul x 26 … 28, z 0 … 18 (36 la x = 27) cu consola x 18 … 26, z 14 … 18 (32 la x = 22):
 *   68 la x = 24,65, în afara stâlpului: se răstoarnă singură, spre stânga, cu consola în jos (colțul stâlpului urcă cel
 *   mult la z = 18,1, sub P). Capătul lui P (14 mm de muchie) coboară cu 2 mm, pe consolă, la 14 · sin φ = 2, φ = 8,2°: P stă,
 *   sprijinită de N; fără N cade. Sarcina H (x 2 … 8, z 22 … 30; 48 la x = 5, în locul ei pe P) aduce centrul comun la
 *   x = 8,5, pe S: cu H, P stă pe S fără să se aplece, dar tot se judecă întâi singură (ADR 0347), deci cade odată cu N, iar
 *   H odată cu P.
 * - **Același lucru pe masă:** K, talpa x 30 … 36, z 0 … 20 (120 la x = 33) și brațul x 36 … 60, z 18 … 20 (48 la x = 48):
 *   168 la x = 37,29, în afara tălpii; se apleacă spre dreapta peste x = 36 și se oprește pe consola lui N2 (stâlpul x 62 … 64,
 *   z 0 … 16, cu consola x 54 … 62, z 12 … 16: 64 la x = 60,5, se răstoarnă singură): capătul brațului atinge consola la
 *   18 cos φ − 24 sin φ = 16, φ = 4,7°. Sarcina H2 pe talpă (x 30 … 34, z 20 … 40; 80 la x = 32) aduce centrul comun la
 *   x = 35,58, în talpă. K se răstoarnă odată cu N2, iar H2 cade odată cu K.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Verdict = { cade: boolean; rastoarna: boolean; greutate: boolean; sprijinita: boolean; vecinaCade: boolean; trasa: boolean; odataCu: number[]; pluteste: boolean; staPe: number[] };
const Lm = L as unknown as { verificaModel(piese: readonly DeVerificat[]): { piese: Verdict[]; bucati: number } };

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
const bloc = (x0: number, z0: number, x1: number, z1: number) => piesa(`bloc|${x0}|${z0}|${x1}|${z1}`, [[x0, 0, z0], [x1, 10, z1]]);
/** Stâlpul cu consolă: stâlpul de lățime `lat` (x 0 … lat), înalt de 20; consola de la x = lat la 12, groasă de 4. */
const stalp = (lat: number) => piesa(`stalp|${lat}`, [[0, 0, 0], [lat, 10, 20]], [[lat, 0, 16], [12, 10, 20]]);
/** Piesa cu talpa (x 20 … `talpa`) și brațul spre stânga (x 10 … 20, z 21 … 25). */
const brat = (talpa = 22) => piesa(`brat|${talpa}`, [[20, 0, 0], [talpa, 10, 25]], [[10, 0, 21], [20, 10, 25]]);

type Stare = { cade: boolean; rastoarna: boolean; greutate: boolean; sprijinita: boolean; vecinaCade: boolean; trasa: boolean; odataCu: number[] };
function verifica(piese: readonly DeVerificat[]): Stare[] {
  return Lm.verificaModel(piese).piese.map((p) => ({ cade: p.cade, rastoarna: p.rastoarna, greutate: p.greutate, sprijinita: p.sprijinita, vecinaCade: p.vecinaCade, trasa: !!p.trasa, odataCu: [...(p.odataCu ?? [])] }));
}
const bine = (): Stare => ({ cade: false, rastoarna: false, greutate: false, sprijinita: false, vecinaCade: false, trasa: false, odataCu: [] });
const rastoarna = (): Stare => ({ ...bine(), rastoarna: true });
const cadeGreutate = (): Stare => ({ ...bine(), cade: true, greutate: true });
/** Cade abia după altele (3.Cg-16), cu felul ei și cu piesele cu care cade. */
const trasa = (fel: 'cade' | 'rastoarna', ...odataCu: number[]): Stare => ({ ...bine(), [fel]: true, trasa: true, odataCu });

test('3.Cg-16: cubul de pe o piesă care se răstoarnă singură cade odată cu ea; pe o piesă care stă, stă', () => {
  const T = bloc(18, 25, 22, 29);
  assert.deepEqual(verifica([brat()]), [rastoarna()]);
  assert.deepEqual(verifica([brat(), T]), [rastoarna(), trasa('cade', 0)]);
  // ordinea din listă nu contează
  assert.deepEqual(verifica([T, brat()]), [trasa('cade', 1), rastoarna()]);
  // martorul: pe talpa lată, piesa stă, iar cubul cu ea
  assert.deepEqual(verifica([brat(26), T]), [bine(), bine()]);
});

test('3.Cg-16: lanțul: cubul de pe cubul de pe o piesă care se răstoarnă cade și el, odată cu cubul de sub el', () => {
  const T = bloc(18, 25, 22, 29), T2 = bloc(19, 29, 21, 33);
  assert.deepEqual(verifica([brat(), T, T2]), [rastoarna(), trasa('cade', 0), trasa('cade', 1)]);
  assert.deepEqual(verifica([brat(26), T, T2]), [bine(), bine(), bine()]);
});

test('3.Cg-16: sarcina de pe o placă care ar cădea sub greutatea ei cade odată cu placa', () => {
  const P = bloc(0, 0, 10, 10), C = bloc(0, 10, 18, 12), H = bloc(14, 12, 18, 20);
  // martorii: placa singură stă (centrul la 9, pe stâlp); cu sarcina, ar cădea (ADR 0348)
  assert.deepEqual(verifica([P, C]), [bine(), bine()]);
  assert.deepEqual(verifica([P, C, H]), [bine(), cadeGreutate(), trasa('cade', 1)]);
  // sarcina mutată spre stâlp (x 8 … 12, la 10): centrul comun la 9,47, pe stâlp; stau toate
  assert.deepEqual(verifica([P, C, bloc(8, 12, 12, 20)]), [bine(), bine(), bine()]);
});

test('3.Cg-16: piesa sprijinită de un stâlp care se răstoarnă singur se răstoarnă odată cu el', () => {
  assert.deepEqual(verifica([stalp(2)]), [rastoarna()]);
  assert.deepEqual(verifica([stalp(2), brat()]), [rastoarna(), trasa('rastoarna', 0)]);
  // martorii de la 3.Cg-12 și 3.Cg-13 rămân: stâlpul care stă singur, dar nu cu partea primită (vecina care nu ține), și
  // stâlpul care ține
  assert.deepEqual(verifica([stalp(4), brat()]), [{ ...rastoarna(), sprijinita: true }, { ...rastoarna(), vecinaCade: true }]);
  assert.deepEqual(verifica([stalp(5), brat()]), [bine(), bine()]);
});

test('3.Cg-16: o piesă pe masă care se mai sprijină de o piesă care se răstoarnă se răstoarnă odată cu ea', () => {
  const K = piesa('K', [[30, 0, 0], [32, 10, 27]], [[12, 0, 25], [30, 10, 27]]);
  assert.deepEqual(verifica([brat(), K]), [rastoarna(), trasa('rastoarna', 0)]);
  // martorul: pe talpa lată, piesa stă, iar K cu ea
  assert.deepEqual(verifica([brat(26), K]), [bine(), bine()]);
});

test('3.Cg-16: o piesă care cade abia după alta nu e cauza ei; una care stătea pe două căzute cade odată cu amândouă', () => {
  // cubul de pe U4 cade odată cu ea, dar U4 cade doar odată cu N2
  assert.deepEqual(verifica([stalp(2), brat(), bloc(14, 25, 20, 27)]), [rastoarna(), trasa('rastoarna', 0), trasa('cade', 1)]);
  // Z stă pe N2 și pe U4; fără N2 stă pe U4, până se răstoarnă U4: cade odată cu amândouă
  const Z = piesa('Z', [[4, 0, 20], [7, 10, 27]], [[7, 0, 25], [22, 10, 27]]);
  assert.deepEqual(verifica([stalp(2), brat(), Z]), [rastoarna(), trasa('rastoarna', 0), trasa('cade', 0, 1)]);
  assert.deepEqual(verifica([brat(), Z]), [rastoarna(), trasa('cade', 0)]);
});

test('3.Cg-16: placa sprijinită și pe o piesă care cade ar cădea doar dacă fără ea nu mai stă', () => {
  const Q = bloc(-10, 0, 0, 25);
  // centrul plăcii (la 3) e între stâlp și U4: stă pe amândouă, dar fără U4 ar cădea
  assert.deepEqual(verifica([Q, brat(), bloc(-6, 25, 12, 27)]), [bine(), rastoarna(), trasa('cade', 1)]);
  // martorul: centrul plăcii (la −1) e pe stâlp: stă și fără U4
  assert.deepEqual(verifica([Q, brat(), bloc(-14, 25, 12, 27)]), [bine(), rastoarna(), bine()]);
});

test('3.Cg-17: piesa sprijinită de o vecină doar singură, adusă înapoi pe sprijin de o sarcină, cade odată cu vecina', () => {
  // pe piese: placa P pe stâlpul S, aplecată pe consola lui N; sarcina H o aduce pe S
  const S = bloc(0, 0, 10, 20), P = bloc(0, 20, 24, 22), H = bloc(2, 22, 8, 30);
  const N = piesa('N', [[26, 0, 0], [28, 10, 18]], [[18, 0, 14], [26, 10, 18]]);
  // martorii: N se răstoarnă singură; P singură cade și cu H (se judecă întâi singură, ADR 0347), iar H cu ea; lângă N, P
  // cade odată cu N
  assert.deepEqual(verifica([N]), [rastoarna()]);
  assert.deepEqual(verifica([S, P]), [bine(), { ...bine(), cade: true }]);
  assert.deepEqual(verifica([S, P, H]), [bine(), { ...bine(), cade: true }, trasa('cade', 1)]);
  assert.deepEqual(verifica([S, P, N]), [bine(), trasa('cade', 2), rastoarna()]);
  // cu H, P tot cade odată cu N, de care s-a sprijinit judecată singură; H cade odată cu P
  assert.deepEqual(verifica([S, P, N, H]), [bine(), trasa('cade', 2), rastoarna(), trasa('cade', 1)]);
  assert.deepEqual(verifica([H, N, P, S]), [trasa('cade', 2), rastoarna(), trasa('cade', 1), bine()]);
  // pe masă: K aplecată pe consola lui N2; sarcina H2 o aduce pe talpă
  const K = piesa('K', [[30, 0, 0], [36, 10, 20]], [[36, 0, 18], [60, 10, 20]]);
  const N2 = piesa('N2', [[62, 0, 0], [64, 10, 16]], [[54, 0, 12], [62, 10, 16]]), H2 = bloc(30, 20, 34, 40);
  assert.deepEqual(verifica([K]), [rastoarna()]);
  assert.deepEqual(verifica([K, H2]), [rastoarna(), trasa('cade', 0)]);
  assert.deepEqual(verifica([K, N2]), [trasa('rastoarna', 1), rastoarna()]);
  assert.deepEqual(verifica([K, N2, H2]), [trasa('rastoarna', 1), rastoarna(), trasa('cade', 0)]);
});
