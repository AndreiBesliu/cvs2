/**
 * Căderile în lanț se judecă o singură dată pe rundă (felia 3.Cg-18, din recenzia lui 3.Cg-16 și 3.Cg-17; ADR 0415,
 * „Implementarea (3.Cg-18)”), pe funcția pură a motorului, `verificaModel`. Verificarea rulează în atelier, la fiecare
 * mutare, pe firul principal: un turn în care fiecare nivel cade abia după cel de sub el, fiecare cu o sarcină, nu trebuie
 * să blocheze pagina.
 *
 * Scena e un domino spre dreapta (totul lat de 10 pe y, deci pe hârtie e o secțiune pe x și z; lemnul are aceeași
 * densitate peste tot, deci greutatea e aria):
 * - **N2**, ca în proba lui 3.Cg-17: stâlpul x 62 … 64, z 0 … 16, cu consola x 54 … 62, z 12 … 16 (32 + 32 la x = 60,5, în
 *   afara stâlpului): se răstoarnă singur.
 * - **D0** = K din proba lui 3.Cg-17: talpa x 30 … 36, z 0 … 20 și brațul x 36 … 60, z 18 … 20 (168 la x = 37,29, în afara
 *   tălpii); se apleacă spre dreapta peste x = 36 și se oprește pe consola lui N2 (φ = 4,7°): stă cât e N2.
 * - **Dk**, k ≥ 1, cu talpa x a … a + 4, z 0 … h și brațul x a + 4 … a + 28, z h − 3 … h (a₁ = 4, apoi aₖ = aₖ₋₁ − 26;
 *   h = 20 + 6k): 4h la a + 2 și 72 la a + 16, deci centrul la a + (8h + 1 152) / (4h + 72), în afara tălpii pentru orice
 *   h < 144 (la h = 26, a + 7,7). Se apleacă spre dreapta peste muchia x = a + 4, la z = 0, iar capătul brațului coboară cu
 *   3 mm pe fața de sus a lui Dk₋₁ (la z = h − 6, de la x = a + 26): (h − 3) cos φ − 24 sin φ = h − 6, la h = 26 φ = 6,9°,
 *   capătul la x = a + 30,6, pe Dk₋₁. Stă cât e Dk₋₁; fără el, în 15° capătul brațului nu mai atinge nimic: se răstoarnă.
 * - **Hk**, sarcina de pe brațul lui Dk: x a + w + 10 … a + w + 14, z h … h + 10 (w e lățimea tălpii, 6 la D0 și 4 în rest):
 *   centrul ei e pe braț, deci stă pe Dk (40 la x = a + w + 12; cu ea, Dk tot se apleacă pe vecina lui și stă). Capătul
 *   brațului lui Dk₊₁ coboară pe Dk la cel mult x = a + 2 + 12, înaintea lui Hk. Cu Dk scoasă, Hk nu mai are niciun sprijin
 *   spre masă: plutește, iar Dk₊₁ cade în aceeași judecată (Hk nu-l ține).
 *
 * Ce cade: N2 singur, apoi D0, apoi H0 și D1, apoi H1 și D2 … Fiecare Dk se răstoarnă odată cu Dk₋₁ (D0 odată cu N2), iar
 * fiecare Hk cade odată cu Dk. Înaintea lui 3.Cg-18, judecata din nou a scenei fără ce cădea își făcea singură rundele ei,
 * iar când în ea plutea o piesă, rezultatul se arunca și chemarea se relua: pe fiecare nivel se ajungea de două ori la
 * nivelul următor, deci ~2ᵏ judecăți pe k niveluri (pe 8 niveluri, 1 530 de citiri ale contactelor ținute minte, de 17 ori
 * cât pe 4).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Verdict = { cade: boolean; rastoarna: boolean; greutate: boolean; sprijinita: boolean; vecinaCade: boolean; trasa: boolean; odataCu: number[]; pluteste: boolean; staPe: number[] };
const Lm = L as unknown as {
  verificaModel(piese: readonly DeVerificat[], memo?: Map<string, boolean>, memoPe?: Map<string, boolean>, memoSprijin?: Map<string, number[]>, memoMasa?: Map<string, number[]>): { piese: Verdict[]; bucati: number };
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
const bloc = (x0: number, z0: number, x1: number, z1: number) => piesa(`bloc|${x0}|${z0}|${x1}|${z1}`, [[x0, 0, z0], [x1, 10, z1]]);

/** Dominoul cu `n` niveluri: N2, apoi D0, H0, D1, H1 … (indicii: N2 = 0, Dk = 1 + 2k, Hk = 2 + 2k). */
function domino(n: number): DeVerificat[] {
  const p = [piesa('N2', [[62, 0, 0], [64, 10, 16]], [[54, 0, 12], [62, 10, 16]])];
  for (let k = 0, a = 30, h = 20; k < n; k++, a = k === 1 ? 4 : a - 26, h += 6) {
    const w = k ? 4 : 6, t = k ? 3 : 2;
    p.push(piesa(`D${k}`, [[a, 0, 0], [a + w, 10, h]], [[a + w, 0, h - t], [a + w + 24, 10, h]]));
    p.push(bloc(a + w + 10, h, a + w + 14, h + 10));
  }
  return p;
}
/** Câte triunghiuri ale plaselor citește verificarea (măsura muncii cu plasele: ciocnirile, fețele, cutiile), oricum le-ar
 *  citi (`for … of` sau cu indice): `numarate` dă fiecărei piese plasa printr-un Proxy care le numără. */
let treceri = 0;
const numarate = (piese: readonly DeVerificat[]): DeVerificat[] => piese.map(p => ({
  ...p,
  tri: new Proxy(p.tri as Tri[], { get(t, k, r) { if (typeof k === 'string' && /^\d+$/.test(k)) treceri++; return Reflect.get(t, k, r); } }),
}));
/** Verificarea, cu ținerile de minte noi, și câte citiri face în contactele ținute minte (măsura muncii). */
function verifica(piese: readonly DeVerificat[]) {
  let citiri = 0;
  const memoPe = new (class extends Map<string, boolean> {
    override get(k: string) { citiri++; return super.get(k); }
  })();
  const r = Lm.verificaModel(piese, new Map(), memoPe, new Map(), new Map());
  return { piese: r.piese, citiri };
}

test('3.Cg-18: dominoul cade tot, nivel cu nivel, cu cauza fiecăruia (valorile de pe hârtie)', () => {
  for (const n of [1, 3]) {
    const { piese } = verifica(domino(n));
    assert.equal(piese.length, 1 + 2 * n);
    const n2 = piese[0]!;
    assert.ok(n2.rastoarna && !n2.trasa, 'N2 se răstoarnă singur');
    for (let k = 0; k < n; k++) {
      const D = piese[1 + 2 * k]!, H = piese[2 + 2 * k]!, sub = k ? 1 + 2 * (k - 1) : 0;
      assert.ok(D.trasa && D.rastoarna && !D.greutate && !D.sprijinita && !D.vecinaCade, `D${k} se răstoarnă odată cu vecina`);
      assert.deepEqual([...D.odataCu], [sub], `D${k} cade odată cu ${sub}`);
      assert.ok(H.trasa && H.cade && !H.rastoarna, `H${k} cade odată cu D${k}`);
      assert.deepEqual([...H.odataCu], [1 + 2 * k], `H${k} cade odată cu D${k}`);
      assert.deepEqual([...H.staPe], [1 + 2 * k], `H${k} stă pe D${k}`);
    }
  }
});

test('3.Cg-18: pe un domino de 8 niveluri, munca crește cu pătratul nivelurilor, nu se dublează la fiecare nivel', () => {
  const c4 = verifica(domino(4)).citiri, c8 = verifica(domino(8)).citiri;
  assert.ok(c4 > 0, 'verificarea citește contactele ținute minte');
  // o judecată pe rundă, două runde pe nivel (sarcina plutește, apoi nivelul de deasupra cade), fiecare cu toate piesele
  // rămase: ~4 ori mai mult la dublul nivelurilor; dublarea pe nivel ar da ~16
  assert.ok(c8 <= 6 * c4, `citiri: 4 niveluri ${c4}, 8 niveluri ${c8} (${(c8 / c4).toFixed(1)} ori)`);
});

test('3.Cg-18: dominoul de 9 niveluri care cade face cel mult de 3 ori munca aceluiași domino care stă (trecerile prin plase)', () => {
  // din 3.Cg-19 (recenzia 50949579659): proba numără, nu cronometrează. Până la 3.Cg-18 cădea pe timp (cel mult de 4 ori),
  // cu cea mai bună din trei rulări, alături de celelalte probe: o rezervă de ~2× pe care un calculator încărcat exact atunci
  // o putea consuma. Trecerile prin plase (triunghiurile citite, oricum ar fi citite) nu depind de calculator, deci proba
  // dă la fiecare rulare același număr.
  // același domino, cu N2 un bloc plin: nu cade nimic, deci e o singură judecată a scenei (măsura scenei)
  const sta = domino(9);
  sta[0] = bloc(54, 0, 64, 16);
  const cade = numarate(domino(9)), statea = numarate(sta);
  treceri = 0;
  assert.ok(verifica(statea).piese.every(v => !v.cade && !v.rastoarna && !v.pluteste), 'cu N2 plin, tot dominoul stă');
  const tSta = treceri;
  treceri = 0;
  verifica(cade);
  const tCade = treceri;
  assert.ok(tSta > 0, 'verificarea citește plasele pieselor');
  // pe codul de azi: 39 228 față de 29 664 (de 1,3 ori). Fără ciocnirile aplecărilor ținute minte de la o rundă la alta,
  // de ~8 ori (241 980); citite mereu „da”, tot de ~8 ori; cu rundele refăcute de fiecare judecată din nou (înaintea lui
  // 3.Cg-18), de ~53 de ori (1 579 908)
  assert.ok(tCade <= 3 * tSta, `treceri: cade ${tCade}, stă ${tSta} (de ${(tCade / tSta).toFixed(1)} ori)`);
});
