/**
 * Așezarea pe piesele vecine în verificarea din „Modelul” (ADR 0349, felia 3.Cg-6): o bucată de pe masă care se apleacă
 * (ADR 0347, decizia 8) se poate opri și pe o piesă a altei bucăți, nu doar pe masă; stă dacă centrul ei de greutate cade
 * în noul loc (vârfurile de pe masă, contactele „stă pe” și locurile în care atinge vecina), aplecată cu cel mult 15°.
 * Valorile sunt pe hârtie, din cutii: piesa în L are piciorul de 10 × 10 × 20 (0 … 10 pe x) și brațul pe el; se apleacă
 * peste marginea piciorului (x = 10, pe masă). Un punct al brațului, la s de margine și la înălțimea h, ajunge la
 * înălțimea h·cos φ − s·sin φ după o aplecare cu φ.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly unknown[]; cheie?: string };
type Stare = { rastoarna: boolean; cade: boolean; intra: number[] };
const Lm = L as unknown as {
  verificaModel(piese: readonly DeVerificat[], memo?: Map<string, boolean>, memoPe?: Map<string, boolean>, memoSprijin?: Map<string, number[]>, memoMasa?: Map<string, number[]>): { piese: Stare[]; bucati: number };
  seCiocnesc(a: readonly Tri[], b: readonly Tri[], T: Transf, puncte?: number[]): boolean;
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
const verifica = (piese: readonly DeVerificat[]) => Lm.verificaModel(piese).piese.map((p) => ({ rastoarna: p.rastoarna, cade: p.cade, intra: [...p.intra] }));
const sta = { rastoarna: false, cade: false, intra: [] as number[] }, rastoarna = { ...sta, rastoarna: true };
/** Unghiul după care punctul brațului de la s de margine și la înălțimea h coboară la z: h·cos φ − s·sin φ = z. */
const unghi = (h: number, s: number, z: number) => Math.acos(z / Math.hypot(h, s)) - Math.atan2(s, h);

test('se sprijină de o vecină: brațul lung se oprește pe stâlpul de sub capătul lui, după câteva grade, și stă', () => {
  // L40: piciorul (2 000 mm³, x = 5) și brațul de 40 × 10 × 4 (1 600 mm³, x = 20): centrul la 11,67, în afara piciorului.
  // Singură, ca să atingă masa cu capătul brațului (s = 30, h = 20) s-ar apleca atan(20 / 30) = 33,7°: se răstoarnă
  const L40 = inL(40, 4);
  assert.ok((2000 * 5 + 1600 * 20) / 3600 > 10.1 && Math.atan2(20, 30) * 180 / Math.PI > 15);
  assert.deepEqual(verifica([L40]), [rastoarna]);
  // un stâlp de 16 × 10 × 18 sub capătul brațului (x 28 … 44, cu 2 mm sub el): colțul brațului (s = 30, h = 20) ajunge la
  // 18 după 3,7°; atunci centrul (aplecat) e între marginea piciorului și stâlp: stă. Stâlpul, pe masă, stă și el
  assert.ok(unghi(20, 30, 18) * 180 / Math.PI < 4);
  assert.deepEqual(verifica([L40, pusa([28, 0, 0], [44, 10, 18])]), [sta, sta]);
  // un stâlp mai scund (8): colțul ar ajunge la el abia după ~21°, peste 15°: se răstoarnă
  assert.ok(unghi(20, 30, 8) * 180 / Math.PI > 20);
  assert.deepEqual(verifica([L40, pusa([28, 0, 0], [44, 10, 8])]), [rastoarna, sta]);
  // stâlpul de 18, dar alături (y 12 … 22), nu sub braț: nu-l atinge, se răstoarnă
  assert.deepEqual(verifica([L40, pusa([28, 12, 0], [44, 22, 18])]), [rastoarna, sta]);
});

test('oprită pe o vecină, stă doar dacă centrul cade în noul loc; altfel se răstoarnă (ADR 0349, decizia 4)', () => {
  // L60: brațul de 60 × 10 × 4 (2 400 mm³, x = 30): centrul la 18,64. Un stâlp îngust sub braț, aproape de picior (x 12 …
  // 16, înalt de 19,5): brațul îl atinge după ~4°, dar centrul (aplecat, ~19,6) iese și din noul loc (10 … 16): se răstoarnă
  const L60 = inL(60, 4);
  assert.ok((2000 * 5 + 2400 * 30) / 4400 > 18.5);
  assert.deepEqual(verifica([L60, pusa([12, 0, 0], [16, 10, 19.5])]), [rastoarna, sta]);
  // martorul: același stâlp, lat (x 12 … 40): brațul îl atinge spre capătul lui, după sub un grad, iar centrul cade în noul
  // loc (10 … 40): stă
  assert.deepEqual(verifica([L60, pusa([12, 0, 0], [40, 10, 19.5])]), [sta, sta]);
  // fără stâlp, L60 se răstoarnă (capătul ar atinge masa abia după atan(20 / 50) = 21,8°)
  assert.deepEqual(verifica([L60]), [rastoarna]);
});

test('se caută și vecinele la care ajunge doar aplecată: stâlpul de după capătul brațului (cutia măturată de aplecare)', () => {
  // L60 se apleacă în jurul muchiei x = 10 a piciorului. Colțul de jos al capătului brațului (60, 20) e la 53,85 de muchie,
  // la 21,8° deasupra mesei: aplecată cu θ, ajunge la x = 10 + 53,85·cos(21,8° − θ). Un stâlp după capăt (x 61 … 70), înalt
  // de 10, e în afara cutiei lui L60 (x până la 60); colțul ajunge la 10 deasupra mesei după asin(10 / 53,85) = 10,7°, adică
  // după θ = 11,1°, la x = 62,9, pe stâlp: centrul (~21,6) cade între muchie și stâlp, deci stă
  const L60 = inL(60, 4), r = Math.hypot(50, 20), f0 = Math.atan2(20, 50) * 180 / Math.PI;
  const t10 = f0 - Math.asin(10 / r) * 180 / Math.PI;
  assert.ok(t10 > 10.5 && t10 < 11.5 && 10 + r * Math.cos((f0 - t10) * Math.PI / 180) > 61);
  assert.deepEqual(verifica([L60, pusa([61, 0, 0], [70, 10, 10])]), [sta, sta]);
  // martorul: același stâlp, înalt de 5: colțul ar ajunge la el abia după θ = 16,5°, peste cele 15°: se răstoarnă
  const t5 = f0 - Math.asin(5 / r) * 180 / Math.PI;
  assert.ok(t5 > 15);
  assert.deepEqual(verifica([L60, pusa([61, 0, 0], [70, 10, 5])]), [rastoarna, sta]);
});

test('vecine nu sunt piesele în care intră (ADR 0349, decizia 2): nu o opresc și nu-i dau loc', () => {
  // un stâlp care intră în brațul lui L40 (până la 21, peste fața de jos a brațului, 20): nu îl oprește; avertismentul de
  // ciocnire rămâne pe amândouă, iar L40 se răstoarnă ca singur
  const L40 = inL(40, 4), r = verifica([L40, pusa([28, 0, 0], [44, 10, 21])]);
  assert.deepEqual(r.map((s) => s.rastoarna), [true, false]);
  assert.deepEqual(r.map((s) => s.intra), [[1], [0]]);
  // L60 oprit pe stâlpul îngust de lângă picior (x 12 … 16, decizia 4: se răstoarnă), cu încă o piesă care intră în braț
  // mai încolo (x 30 … 35, până la 21): locurile ei nu intră în noul loc (altfel 10 … 35 ar cuprinde centrul, ~19,6)
  assert.deepEqual(verifica([inL(60, 4), pusa([12, 0, 0], [16, 10, 19.5]), pusa([30, 0, 0], [35, 10, 21])]),
    [{ ...rastoarna, intra: [2] }, sta, { ...sta, intra: [0] }]);
  // pe masă, două bucăți alăturate care se ating doar pe o față (fără lemn comun) nu se opresc una pe alta din start: L40
  // cu un bloc lipit de picior, în stânga (x −10 … 0): se apleacă spre dreapta, departe de bloc, și se răstoarnă
  assert.deepEqual(verifica([L40, pusa([-10, 0, 0], [0, 10, 20])]), [rastoarna, sta]);
});

test('și piesa pe care stă e vecină: o treaptă a ei, de sub brațul care coboară, o oprește (ADR 0349, decizia 2)', () => {
  // L60 stă pe masă cu piciorul și, cu brațul, pe vârful unui stâlp (x 14 … 16, înalt de 20): locul lui e 0 … 16, iar
  // centrul (18,64) iese din el, deci se apleacă peste x = 16. Stâlpul e al unei piese în trepte, cu o talpă mai încolo
  // (x 30 … 40, înaltă de 18), legate jos: brațul o atinge după câțiva grade (colțul de la x = 40, la 24 de margine și la
  // 20 de masă, coboară la 18 după unghi(20, 24, 18)), iar centrul cade între stâlp și talpă: stă
  const L60 = inL(60, 4);
  assert.ok(unghi(20, 24, 18) * 180 / Math.PI < 15);
  const trepte: DeVerificat = { T: mutare(0, 0, 0), tri: [...cutie([14, 0, 0], [16, 10, 20]), ...cutie([14, 0, 0], [40, 10, 2]), ...cutie([30, 0, 0], [40, 10, 18])], prinderi: [], cheie: 'trepte' };
  assert.deepEqual(verifica([L60, trepte]), [sta, sta]);
  // martorul: doar stâlpul, fără talpă: capătul brațului ar atinge masa abia după atan(20 / 44) = 24,4°: se răstoarnă
  assert.deepEqual(verifica([L60, pusa([14, 0, 0], [16, 10, 20])]), [rastoarna, sta]);
});

test('locurile în care atinge vecina sunt în lume: o vecină cu plasa dusă de transformarea ei stă ca aceeași cutie pusă direct', () => {
  // stâlpul lat (x 12 … 40, înalt de 19,5), scris în coordonatele lui, la x −988 … −960, și dus cu 1 000 pe x: L60 stă pe
  // el ca pe stâlpul pus direct (cu locurile în coordonatele stâlpului, la x ≈ −960, centrul ar ieși din loc)
  const L60 = inL(60, 4), dus: DeVerificat = { T: mutare(1000, 0, 0), tri: cutie([-988, 0, 0], [-960, 10, 19.5]), prinderi: [], cheie: 'dus' };
  assert.deepEqual(verifica([L60, dus]), [sta, sta]);
  assert.deepEqual(verifica([L60, pusa([12, 0, 0], [40, 10, 19.5])]), [sta, sta]);
});

test('ciocnirea cu `puncte`: mijloacele pătratelor cu lemn comun, în coordonatele primei plase, pe toată partea comună', () => {
  // a = 0 … 10 pe fiecare axă; b = x 6 … 20, y 2 … 8, z 3 … 7: lemnul comun e x 6 … 10, y 2 … 8, z 3 … 7. Razele merg pe y
  // (latura cea mai lungă a părții comune), deci fiecare punct are y la mijlocul bucății comune (5), iar x și z acoperă
  // partea comună, la cel mult două pase (0,5 mm) de margini
  const a = cutie([0, 0, 0], [10, 10, 10]), verif = (b: Tri[], T: Transf) => {
    const p: number[] = [];
    assert.equal(Lm.seCiocnesc(a, b, T, p), true);
    assert.ok(p.length >= 3 * 100 && p.length % 3 === 0);
    const x = p.filter((_, k) => k % 3 === 0), y = p.filter((_, k) => k % 3 === 1), z = p.filter((_, k) => k % 3 === 2);
    assert.ok(x.every((v) => v > 6 && v < 10) && z.every((v) => v > 3 && v < 7));
    assert.ok(y.every((v) => Math.abs(v - 5) < 1e-9));
    assert.ok(Math.min(...x) < 6.5 && Math.max(...x) > 9.5 && Math.min(...z) < 3.5 && Math.max(...z) > 6.5);
    // fără `puncte`, același răspuns
    assert.equal(Lm.seCiocnesc(a, b, T), true);
  };
  verif(cutie([6, 2, 3], [20, 8, 7]), mutare(0, 0, 0));
  // a doua plasă, în coordonatele ei, dusă de T: aceleași puncte, în coordonatele primei
  verif(cutie([0, 0, 0], [14, 6, 4]), mutare(6, 2, 3));
  // fără lemn comun (doar o față lipită), niciun punct
  const p: number[] = [];
  assert.equal(Lm.seCiocnesc(a, cutie([10, 0, 0], [20, 10, 10]), mutare(0, 0, 0), p), false);
  assert.equal(p.length, 0);
});

test('așezarea pe o vecină: ținerea de minte nu schimbă nimic (aceeași verificare, de două ori, cu aceleași hărți)', () => {
  const memoPe = new Map<string, boolean>(), memoSprijin = new Map<string, number[]>(), memoMasa = new Map<string, number[]>();
  const model = [inL(40, 4), pusa([28, 0, 0], [44, 10, 18])];
  for (let k = 0; k < 2; k++) assert.deepEqual(Lm.verificaModel(model, undefined, memoPe, memoSprijin, memoMasa).piese.map((p) => p.rastoarna), [false, false], `trecerea ${k + 1}`);
});
