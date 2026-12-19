/**
 * Contactele „stă pe” de la început care se ridică la aplecare (ADR 0412, felia 3.Cg-9): un punct al bucății care stătea pe
 * o piesă rămâne în locul ei doar cât e la cel mult PE_MASA deasupra cotei la care stătea; ridicat, iese din loc și se
 * întoarce în el abia când punctul coboară înapoi la cota aceea. Până la 3.Cg-9 rămâneau în loc la orice aplecare.
 * Valorile sunt pe hârtie, din cutii: un bloc de 50 × 50 × 10, cu colțul la (10, 10); pe el, o piesă în L cu piciorul
 * 0 … 10 × 0 … 10 chiar pe colțul blocului și brațul 0 … 50 × 0 … 30, gros de 2; un stâlp sub capătul brațului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly unknown[]; cheie?: string };
type Stare = { rastoarna: boolean; cade: boolean; intra: number[]; staPe: number[] };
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
/** Blocul de sub picior: 50 × 50 × 10, cu colțul de sus la (10, 10, 10). */
const BLOC = pusa([-40, -40, 0], [10, 10, 10]);
/** Piesa în L, pe bloc: piciorul 0 … 10 × 0 … 10 × 0 … `h`, brațul 0 … 50 × 0 … 30, gros de 2, pe picior; mutată cu 10 în
 *  sus (cota contactelor se socotește și din locul piesei). */
const peBloc = (h: number): DeVerificat => ({
  T: mutare(0, 0, 10), tri: [...cutie([0, 0, 0], [10, 10, h]), ...cutie([0, 0, h], [50, 30, h + 2])], prinderi: [], cheie: `peBloc${h}`,
});
/** Ce spune verificarea despre fiecare piesă: stă (`''`), stă pe alta (`'pe'`), ar cădea, se răstoarnă. */
const verifica = (piese: readonly DeVerificat[]) => Lm.verificaModel(piese).piese.map((p) =>
  p.rastoarna ? 'rastoarna' : p.cade ? 'cade' : p.staPe.length ? 'pe' : '');
/** Centrul de greutate al L-ului, văzut de sus, din volume: piciorul 10 × 10 × h, brațul 50 × 30 × 2. */
const centru = (h: number): [number, number] => {
  const p = 100 * h, b = 3000;
  return [(p * 5 + b * 25) / (p + b), (p * 5 + b * 15) / (p + b)];
};
/** De ce parte a dreptei prin a și b e c (pozitiv: la stânga lui a → b). */
const parte = (a: [number, number], b: [number, number], c: [number, number]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Distanța de la c la dreapta prin a și b. */
const departe = (a: [number, number], b: [number, number], c: [number, number]) => Math.abs(parte(a, b, c)) / Math.hypot(b[0] - a[0], b[1] - a[1]);

test('aplecat peste colțul blocului pe un stâlp, colțul din spate al piciorului se ridică: L-ul se răstoarnă lateral', () => {
  // L cu piciorul înalt de 15: centrul la (18,33; 11,67), dincolo de colțul (10, 10) al piciorului, deci se apleacă peste
  // el, de-a curmezișul spre centru, până pe colțul (50, 16) al stâlpului (vârful la 24, brațul la 25)
  const L1 = peBloc(15), P = pusa([46, 12, 0], [50, 16, 24]), c = centru(15);
  assert.ok(Math.abs(c[0] - 55 / 3) < 1e-9 && Math.abs(c[1] - 35 / 3) < 1e-9 && c[0] > 10 && c[1] > 10);
  // singur, cade de pe bloc (nimic nu-l oprește)
  assert.deepEqual(verifica([BLOC, L1]), ['', 'cade']);
  // după aplecare, stă pe colțul (10, 10) și pe stâlp: centrul e la stânga liniei de la (10, 10) la (50, 16), la 0,41 mm,
  // deci iese din loc. Colțul din spate al piciorului, (0, 10), ridicat de aplecare, e de partea centrului: până la 3.Cg-9
  // locul îl ținea, iar centrul cădea în el („stă pe”)
  assert.ok(parte([10, 10], [50, 16], c) > 0 && departe([10, 10], [50, 16], c) > 0.4);
  assert.ok(parte([50, 16], [0, 10], c) > 0);
  // din 3.Cg-9 (ADR 0412), colțul din spate iese din loc; se rotește în jurul liniei colț–stâlp, iar colțul din spate,
  // la 1,48 mm de linie, ajunge înapoi pe bloc după vreo 9°: atunci centrul, la 13 mm deasupra, s-a mutat lateral cu peste
  // 2 mm, iar latura nouă, de la (0, 10) la stâlp, trece la doar 0,53 mm de el (la x = 18,33, pe y = 12,2): iese și din
  // ea, deci se răstoarnă lateral
  assert.ok(Math.abs(departe([10, 10], [50, 16], [0, 10]) - 60 / Math.hypot(40, 6)) < 1e-9);
  assert.ok(10 + 6 * c[0] / 50 - c[1] < 0.6);
  assert.deepEqual(verifica([BLOC, L1, P]), ['', 'cade', '']);
  // martorul: cu stâlpul mai departe în lateral (colțul la (50, 24)), centrul e în loc de la prima aplecare: stă
  const P2 = pusa([46, 20, 0], [50, 24, 24]);
  assert.ok(parte([10, 10], [50, 24], c) < 0);
  assert.deepEqual(verifica([BLOC, L1, P2]), ['', 'pe', '']);
});

test('colțul din spate al piciorului coboară înapoi pe bloc și îl ține: L-ul jos stă, strâmb', () => {
  // L cu piciorul înalt de 3: centrul la (23,18; 14,09), tot dincolo de colțul (10, 10); stâlpul, cu colțul la (50, 20,5),
  // înalt de 11,5 (brațul la 13)
  const L2 = peBloc(3), P = pusa([46, 16.5, 0], [50, 20.5, 11.5]), c = centru(3);
  assert.ok(Math.abs(c[0] - 765 / 33) < 1e-9 && Math.abs(c[1] - 465 / 33) < 1e-9);
  assert.deepEqual(verifica([BLOC, L2]), ['', 'cade']);
  // după prima aplecare, centrul iese din linia colț–stâlp, cu 0,61 mm; colțul din spate, (0, 10), e la 2,54 mm de ea,
  // de partea centrului: rotit în jurul liniei, coboară înapoi pe bloc după vreo 8°, cât centrul, jos (3,8 mm), se mută
  // lateral cu jumătate de milimetru; latura de la (0, 10) la stâlp trece la x = 23,18 pe y = 14,87, deci îl cuprinde
  assert.ok(parte([10, 10], [50, 20.5], c) > 0 && departe([10, 10], [50, 20.5], c) > 0.6);
  assert.ok(Math.abs(departe([10, 10], [50, 20.5], [0, 10]) - 105 / Math.hypot(40, 10.5)) < 1e-9);
  assert.ok(10 + 10.5 * c[0] / 50 - c[1] > 0.75);
  // stă (fără întoarcerea colțului pe bloc, ar cădea)
  assert.deepEqual(verifica([BLOC, L2, P]), ['', 'pe', '']);
});

test('pe masă, cu brațul pe un stâlp: colțurile din spate ale stâlpului se ridică la aplecare, deci nu mai țin; se răstoarnă', () => {
  // L pe masă: piciorul 0 … 10 × 0 … 8, înalt de 11; brațul 0 … 60 × 0 … 27, gros de 3, stă și pe un stâlp de 13 … 18 × 3 … 7,
  // înalt cât piciorul. Centrul, din volume (piciorul 880 la (5, 4), brațul 4 860 la (30, 13,5)): (26,17; 12,04), în afara
  // locului (piciorul și vârful stâlpului): cel mai aproape e colțul (18, 7) al stâlpului, deci se apleacă peste el, până
  // când capătul brațului, (60, 27), ajunge pe masă
  const L3: DeVerificat = { T: mutare(0, 0, 0), tri: [...cutie([0, 0, 0], [10, 8, 11]), ...cutie([0, 0, 11], [60, 27, 14])], prinderi: [], cheie: 'L3' };
  const S = pusa([13, 3, 0], [18, 7, 11]);
  const c: [number, number] = [(880 * 5 + 4860 * 30) / 5740, (880 * 4 + 4860 * 13.5) / 5740];
  assert.ok(Math.abs(c[0] - 26.1672) < 1e-4 && Math.abs(c[1] - 12.0436) < 1e-4);
  // centrul e dincolo de colțul (18, 7): proiectat pe ambele margini care pleacă din el, cade în afara lor
  assert.ok(c[1] > 7 && (c[0] - 18) * -8 + (c[1] - 7) * 1 < 0);
  // după aplecare stă pe colțul stâlpului și pe capătul brațului: centrul, la stânga liniei de la (18, 7) la (60, 27), la
  // aproape un milimetru, iese din loc. Celelalte colțuri ale vârfului stâlpului, ridicate, sunt de partea cealaltă; până
  // la 3.Cg-9 rămâneau în loc și îl țineau, cu piciorul (stătea, aplecat cu vreo 13°)
  assert.ok(parte([18, 7], [60, 27], c) > 0 && departe([18, 7], [60, 27], c) > 0.9);
  // din 3.Cg-9 (ADR 0412) ies din loc: se mai apleacă, peste linie, și trece de 15°: se răstoarnă
  assert.deepEqual(verifica([L3, S]), ['rastoarna', '']);
});

test('pe masă, cu brațul pe un stâlp scund: colțul ridicat al stâlpului coboară înapoi pe el și îl ține; stă', () => {
  // L pe masă: piciorul 0 … 10 × 0 … 6,5, înalt de 5; brațul 0 … 48 × 0 … 27, gros de 4, stă și pe un stâlp de 16 … 20 ×
  // 6 … 10, înalt de 5. Centrul (piciorul 325 la (5; 3,25), brațul 5 184 la (24; 13,5)): (22,88; 12,90), dincolo de colțul
  // (20, 10) al stâlpului: se apleacă peste el până când colțul (48, 27) al brațului ajunge pe masă
  const L4: DeVerificat = { T: mutare(0, 0, 0), tri: [...cutie([0, 0, 0], [10, 6.5, 5]), ...cutie([0, 0, 5], [48, 27, 9])], prinderi: [], cheie: 'L4' };
  const S = pusa([16, 6, 0], [20, 10, 5]);
  const c: [number, number] = [(325 * 5 + 5184 * 24) / 5509, (325 * 3.25 + 5184 * 13.5) / 5509];
  assert.ok(Math.abs(c[0] - 22.8791) < 1e-4 && Math.abs(c[1] - 12.8953) < 1e-4);
  // după prima aplecare stă pe colțul (20, 10) al stâlpului și pe colțul brațului: centrul iese din linia lor; celălalt
  // colț de sus al stâlpului, (16, 10), ridicat de aplecare, e de aceeași parte cu centrul, deci coboară înapoi pe stâlp
  // când se mai apleacă, peste linie
  assert.ok(parte([20, 10], [48, 27], c) > 0 && parte([20, 10], [48, 27], [16, 10]) > 0);
  // atunci stă pe triunghiul (16, 10), (20, 10), (48, 27), care cuprinde centrul
  for (const [a, b] of [[[16, 10], [20, 10]], [[20, 10], [48, 27]], [[48, 27], [16, 10]]] as [[number, number], [number, number]][]) assert.ok(parte(a, b, c) > 0);
  // stă (fără întoarcerea colțului pe stâlp, la cota lui, sau cu contactele socotite unde erau înainte de aplecare, s-ar
  // răsturna)
  assert.deepEqual(verifica([L4, S]), ['', '']);
});
