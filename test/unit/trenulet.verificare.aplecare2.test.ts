/**
 * A doua aplecare, după contactul cu o vecină (ADR 0411, felia 3.Cg-8): o bucată care se apleacă (ADR 0347, decizia 8;
 * ADR 0349) și atinge o vecină, dacă centrul ei iese din noul loc, se mai apleacă: peste marginea noului loc cea mai
 * apropiată de centru, în jurul axei prin cele două puncte de sprijin ale marginii, la înălțimea lor (deci poate fi
 * înclinată), până pe masă sau pe o altă vecină; înclinarea totală, de cel mult 15°.
 * Valorile sunt pe hârtie, din cutii: o piesă în L cu brațul lat (piciorul 0 … 10 × 0 … 10, brațul până la y = 20), al cărei
 * centru, văzut de sus, e spre partea lată; un stâlp îngust sub colțul brațului de la y = 0 o oprește întâi.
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
/** Piesa în L cu brațul lat: piciorul 0 … 10 × 0 … 10 × 0 … `h`, brațul 0 … 60 × 0 … 20, gros de `g`, pe picior. */
const latL = (h: number, g: number): DeVerificat => ({ T: mutare(0, 0, 0), tri: [...cutie([0, 0, 0], [10, 10, h]), ...cutie([0, 0, h], [60, 20, h + g])], prinderi: [], cheie: `latL${h}x${g}` });
/** Ce spune verificarea despre fiecare piesă: stă (`''`), stă pe alta (`'pe'`), ar cădea, se răstoarnă. */
const verifica = (piese: readonly DeVerificat[]) => Lm.verificaModel(piese).piese.map((p) =>
  p.rastoarna ? 'rastoarna' : p.cade ? 'cade' : p.staPe.length ? 'pe' : '');
/** Centrul de greutate al L-ului lat, din volume: piciorul 10 × 10 × h, brațul 60 × 20 × g. */
const centru = (h: number, g: number): [number, number] => {
  const p = 100 * h, b = 1200 * g;
  return [(p * 5 + b * 30) / (p + b), (p * 5 + b * 10) / (p + b)];
};
/** De ce parte a dreptei prin a și b e c (pozitiv: la stânga lui a → b). */
const parte = (a: [number, number], b: [number, number], c: [number, number]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

test('după un stâlp, pe al doilea: brațul lat se rotește în jurul liniei picior–stâlp și ajunge pe stâlpul de sub celălalt colț', () => {
  // L lat (piciorul înalt de 20, brațul gros de 4): centrul la (22,6; 8,5), în afara piciorului: se apleacă peste x = 10.
  // Stâlpul A (x 55 … 60, y 0 … 3, înalt de 19,5) e atins după sub un grad; noul loc e marginea piciorului (y 0 … 10) și
  // vârful lui A: centrul e de partea cealaltă a liniei de la (10, 10) la (60, 3), deci iese din el
  const L1 = latL(20, 4), A = pusa([55, 0, 0], [60, 3, 19.5]), B = pusa([55, 15, 0], [60, 20, 18]);
  const c = centru(20, 4);
  assert.ok(c[0] > 10 && parte([10, 10], [60, 3], c) > 0);
  // singur, se răstoarnă; doar cu A, se răstoarnă (de pe A nu ajunge nicăieri în 15°)
  assert.deepEqual(verifica([L1]), ['rastoarna']);
  assert.deepEqual(verifica([L1, A]), ['rastoarna', '']);
  // doar cu B (sub colțul de la y = 20, înalt de 18), stă: B e atins de la prima aplecare
  assert.deepEqual(verifica([L1, B]), ['', '']);
  // cu A și B: A e atins întâi; a doua aplecare, în jurul axei de la marginea piciorului (pe masă) la vârful lui A (la
  // 19,5), coboară partea lată până pe B: stă (până la 3.Cg-8, aici se oprea pe A și se răstoarna)
  assert.deepEqual(verifica([L1, A, B]), ['', '', '']);
  // axa a doua aplecări trece prin vârful lui A (ADR 0411, decizia 2): cu B la 15,9 tot stă, cu B la 15,23 se răstoarnă.
  // Pragul, măsurat pe motor, e între 15,25 și 15,26; în jurul unei axe orizontale la cota mesei (alternativa deciziei 2)
  // ar fi peste 16,07, iar în jurul uneia orizontale prin capătul de pe masă, sub 15,21. Până la 3.Cg-10 (ADR 0413) pragul
  // era între 15,70 și 15,75: limita de 15° oprea căutarea prea devreme și aici, iar B de 15,6 nu mai era găsit
  assert.deepEqual(verifica([L1, A, pusa([55, 15, 0], [60, 20, 15.9])]), ['', '', '']);
  assert.deepEqual(verifica([L1, A, pusa([55, 15, 0], [60, 20, 15.26])]), ['', '', '']);
  assert.deepEqual(verifica([L1, A, pusa([55, 15, 0], [60, 20, 15.23])]), ['rastoarna', '', '']);
});

test('vecina atinsă la începutul aplecării n-o oprește (ADR 0411, decizia 4): un singur stâlp sub colțul din spate, apoi masa', () => {
  // L lat (piciorul 0 … 10 × 0 … 8, înalt de 15; brațul 45 × 25, gros de 3), cu centrul spre colțul din spate: se apleacă
  // peste colțul piciorului și atinge stâlpul de sub colțul din spate al brațului (x 35 … 40, y 20 … 25, înalt de 10). Centrul
  // tot iese din noul loc, deci se apleacă din nou, în jurul liniei de la colțul piciorului la vârful stâlpului; stâlpul e
  // chiar pe axă, iar lemnul lui de lângă ea coboară, dar nu oprește aplecarea, care ajunge pe masă: stă
  const L3: DeVerificat = { T: mutare(0, 0, 0), tri: [...cutie([0, 0, 0], [10, 8, 15]), ...cutie([0, 0, 15], [45, 25, 18])], prinderi: [], cheie: 'L3' };
  assert.deepEqual(verifica([L3]), ['rastoarna']);
  assert.deepEqual(verifica([L3, pusa([35, 20, 0], [40, 25, 10])]), ['', '']);
});

test('un loc de numai două puncte (colțul piciorului și colțul unui stâlp): axa coboară partea centrului (ADR 0411, decizia 2)', () => {
  // L lat, jos (piciorul 0 … 8 × 0 … 8, înalt de 9; brațul 35 × 26, gros de 1): se apleacă peste colțul piciorului și atinge
  // doar colțul unui stâlp scund de sub spatele brațului (x 25 … 30, y 25 … 28, înalt de 4). Noul loc are două puncte, deci
  // muchia lui e în ambele sensuri: axa se orientează după centru, ca partea lui să coboare, iar a doua aplecare ajunge pe
  // masă: stă. Singur, se răstoarnă
  const L4: DeVerificat = { T: mutare(0, 0, 0), tri: [...cutie([0, 0, 0], [8, 8, 9]), ...cutie([0, 0, 9], [35, 26, 10])], prinderi: [], cheie: 'L4' };
  assert.deepEqual(verifica([L4]), ['rastoarna']);
  assert.deepEqual(verifica([L4, pusa([25, 25, 0], [30, 28, 4])]), ['', '']);
});

test('după un stâlp, pe masă: a doua aplecare ajunge pe masă în cele 15°', () => {
  // L lat jos (piciorul înalt de 4, brațul gros de 2): singur, se apleacă peste x = 10 și ajunge cu capătul brațului pe
  // masă după atan(4 / 50) = 4,6°: stă
  const L2 = latL(4, 2), A = pusa([55, 0, 0], [60, 3, 3.5]);
  const c = centru(4, 2);
  assert.ok(Math.atan2(4, 50) * 180 / Math.PI < 15);
  assert.deepEqual(verifica([L2]), ['']);
  // cu un stâlp scund sub colțul de la y = 0 (înalt de 3,5), atins după sub un grad: centrul iese din noul loc (marginea
  // piciorului și vârful stâlpului), deci se mai apleacă, în jurul liniei dintre ele, spre partea lată, până pe masă: stă
  assert.ok(parte([10, 10], [60, 3], c) > 0);
  assert.deepEqual(verifica([L2, A]), ['', '']);
});

test('înclinarea totală e de cel mult 15°, oricare ar fi axele (ADR 0411, decizia 3)', () => {
  // cu B coborât la 10 (sub colțul de la y = 20, la 10 sub braț), a doua aplecare l-ar atinge abia după mult peste 15°:
  // cu A și B, se răstoarnă
  const L1 = latL(20, 4), A = pusa([55, 0, 0], [60, 3, 19.5]), Bjos = pusa([55, 15, 0], [60, 20, 10]);
  assert.deepEqual(verifica([L1, A, Bjos]), ['rastoarna', '', '']);
});

test('și pentru o bucată care stă doar pe piese (ADR 0411, decizia 5): pe un bloc, același L lat se oprește pe al doilea stâlp', () => {
  // același L lat, ridicat cu 10 pe un bloc înalt de 10, cu marginea la x = 10, sub picior: nu e masă la cota lui (ADR
  // 0410), iar stâlpii sunt cu 10 mai înalți. Blocul e lat spre x negativ, ca să nu se răstoarne el sub greutatea L-ului
  // (ADR 0410, decizia 5: greutatea merge tot la sprijin)
  const sus = (p: DeVerificat): DeVerificat => ({ ...p, T: mutare(0, 0, 10), cheie: `${p.cheie}|sus` });
  const L1 = sus(latL(20, 4)), bloc = pusa([-40, -40, 0], [10, 40, 10]);
  const A = pusa([55, 0, 0], [60, 3, 29.5]), B = pusa([55, 15, 0], [60, 20, 28]);
  assert.deepEqual(verifica([L1, bloc]), ['cade', '']);
  assert.deepEqual(verifica([L1, bloc, A]), ['cade', '', '']);
  assert.deepEqual(verifica([L1, bloc, B]), ['pe', '', '']);
  // cu amândoi: întâi pe A, apoi, a doua oară, pe B (până la 3.Cg-8 ar fi căzut)
  assert.deepEqual(verifica([L1, bloc, A, B]), ['pe', '', '', '']);
});
