/**
 * Contactul fără prindere în verificarea din vederea „Modelul” (ADR 0346 §3; felia 3.Cg-2), pe funcția pură a motorului,
 * `verificaModel`. O piesă a cărei față de jos atinge fața de sus a alteia, pe o arie (cel puțin 1 mm²), fără nicio
 * prindere, nu mai plutește: „stă pe” ea (`staPe`, indicii pieselor pe care stă). Plutește doar ce nu stă jos, nu e prins
 * și nu stă, nici prin alte piese, pe ceva care stă jos. Grupul (`bucati`) rămâne al prinderilor: o piesă care doar stă pe
 * alta nu e legată de ea. `staPe` se socotește doar pentru piesele care nu stau jos prin grupul lor (celelalte nu au nevoie
 * de el), iar contactele judecate se țin minte în `memoPe`, după cele două piese și așezarea lor.
 * Valorile sunt pe hârtie: cutiile au colțurile date; cărămida 2 × 4 are corpul de 9,6 mm și știfturile de 1,9 (vârful la
 * 11,5), cu Ø4,8 la 3,9 + 8·i, iar pereții ei, groși de 1,2, încep la 0,1 de marginea amprentei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type Piesa, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Def = Record<string, unknown> & { tip: string };
type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type Asezare = { gw: number; gd: number; pivot: number[]; ax: boolean };
type Corp = Piesa & { ax: number[] | null; prinderi: Prindere[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Stare = { prinsa: number[]; intra: number[]; pluteste: boolean; staPe: number[] };
type Verificat = { piese: Stare[]; bucati: number };
const Lm = L as unknown as {
  construieste(d: Def): Corp;
  asezareModel(d: Def, corp?: Corp): Asezare;
  transfGrila(a: Asezare, x: number, y: number, z: number, rot: number): Transf;
  compuneTransf(A: Transf, B: Transf): Transf;
  verificaModel(piese: readonly DeVerificat[], memo?: Map<string, boolean>, memoPe?: Map<string, boolean>): Verificat;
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
/** O piesă de probă: o plasă dusă cu T, fără prinderi (o cutie) sau cu ale ei. */
const pusa = (tri: Tri[], T: Transf, cheie: string, prinderi: readonly Prindere[] = []): DeVerificat => ({ T, tri, prinderi, cheie });
/** Ce spune verificarea, copiat în tărâmul probei (tablourile motorului vin din alt tărâm). */
function verifica(piese: readonly DeVerificat[], memoPe?: Map<string, boolean>): { bucati: number; piese: Stare[] } {
  const v = Lm.verificaModel(piese, undefined, memoPe);
  return { bucati: v.bucati, piese: v.piese.map((p) => ({ prinsa: [...p.prinsa], intra: [...p.intra], pluteste: p.pluteste, staPe: [...p.staPe] })) };
}
const stare = (o: Partial<Stare> = {}): Stare => ({ prinsa: [], intra: [], pluteste: false, staPe: [], ...o });

// masa: o placă de 20 × 20 × 10, cu fața de sus la z = 10
const MASA = cutie([0, 0, 0], [20, 20, 10]), MIC = cutie([0, 0, 0], [10, 10, 5]);
const jos = pusa(MASA, mutare(0, 0, 0), 'masa');

test('stă pe: o cutie pusă pe alta, fără prindere, nu plutește; ridicată cu 0,1 mm, plutește', () => {
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(5, 5, 10), 'mic')]), { bucati: 2, piese: [stare(), stare({ staPe: [0] })] });
  // ridicată cu 0,1 mm, nu mai atinge nimic
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(5, 5, 10.1), 'mic')]).piese, [stare(), stare({ pluteste: true })]);
  // la 0,04 mm (jocul socotelii, ca la masă), încă stă; scufundată cu 0,03 mm (sub sfertul de milimetru al ciocnirii), la fel
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(5, 5, 10.04), 'mic')]).piese, [stare(), stare({ staPe: [0] })]);
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(5, 5, 9.97), 'mic')]).piese, [stare(), stare({ staPe: [0] })]);
  // ieșită peste marginea celei de jos, pe jumătate: tot stă
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(15, 5, 10), 'mic')]).piese, [stare(), stare({ staPe: [0] })]);
  // un cârlig: un capac peste masă și un picior pe lângă ea, până la z = 5 (cutia lui coboară lângă masă, deci e judecat):
  // cu capacul la 0,1 mm deasupra mesei, plutește; la 0,04, stă
  const carlig = (z: number) => pusa([...cutie([0, 0, z], [10, 10, z + 5]), ...cutie([21, 0, 5], [23, 10, z + 5])], mutare(5, 5, 0), 'carlig');
  assert.deepEqual(verifica([jos, carlig(10.1)]).piese, [stare(), stare({ pluteste: true })]);
  assert.deepEqual(verifica([jos, carlig(10.04)]).piese, [stare(), stare({ staPe: [0] })]);
});

test('stă pe: doar pe o arie de cel puțin 1 mm²; pe o muchie, pe un colț sau pe 0,25 mm², plutește', () => {
  // lipită de latura celei de jos, la aceeași înălțime: o muchie comună, fără arie
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(20, 5, 10), 'mic')]).piese, [stare(), stare({ pluteste: true })]);
  // pe colțul ei
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(20, 20, 10), 'mic')]).piese, [stare(), stare({ pluteste: true })]);
  // 0,5 × 0,5 mm pe colț: 0,25 mm², prea puțin
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(19.5, 19.5, 10), 'mic')]).piese, [stare(), stare({ pluteste: true })]);
  // 1,1 × 1,1 mm: 1,21 mm², stă
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(18.9, 18.9, 10), 'mic')]).piese, [stare(), stare({ staPe: [0] })]);
});

test('stă pe: un turn ajunge la masă din aproape în aproape, oricare ar fi ordinea; pe o piesă care plutește, plutește și ea', () => {
  const b = pusa(MIC, mutare(5, 5, 10), 'mic'), c = pusa(cutie([0, 0, 0], [4, 4, 4]), mutare(8, 8, 15), 'cub');
  assert.deepEqual(verifica([jos, b, c]).piese, [stare(), stare({ staPe: [0] }), stare({ staPe: [1] })]);
  assert.deepEqual(verifica([c, b, jos]).piese, [stare({ staPe: [1] }), stare({ staPe: [2] }), stare()]);
  // cutia mică dusă departe, în aer: plutește; cubul de pe ea stă pe ea, dar plutește și el
  const sus = pusa(MIC, mutare(50, 5, 30), 'mic'), peSus = pusa(cutie([0, 0, 0], [4, 4, 4]), mutare(53, 8, 35), 'cub');
  assert.deepEqual(verifica([jos, sus, peSus]).piese, [stare(), stare({ pluteste: true }), stare({ pluteste: true, staPe: [1] })]);
  // o cutie pe două: stă pe amândouă
  const doua = [jos, pusa(MASA, mutare(30, 0, 0), 'masa'), pusa(cutie([0, 0, 0], [20, 6, 3]), mutare(15, 7, 10), 'punte')];
  assert.deepEqual(verifica(doua).piese, [stare(), stare(), stare({ staPe: [0, 1] })]);
});

test('stă pe nu leagă piesele: grupul rămâne al prinderilor; un grup prins stă jos prin piesa lui care stă pe alta', () => {
  const caramida: Def = { tip: 'caramida', celule: [0, 1, 2, 3].flatMap((i) => [[i, 0], [i, 1]]) }, placa: Def = { tip: 'caramida', celule: [[0, 0], [1, 0], [0, 1], [1, 1]], placi: 1 };
  const fa = (d: Def) => Lm.construieste(d), cC = fa(caramida), cP = fa(placa);
  const grila = (d: Def, c: Corp, x: number, y: number, z: number) => Lm.transfGrila(Lm.asezareModel(d, c), x, y, z, 0);
  // o cutie de 40 × 30 × 20 pe masă; cărămida pe ea (fundul la 20), cu placa prinsă pe știfturile ei
  const pe = (T: Transf) => Lm.compuneTransf(mutare(0, 0, 20), T);
  const piese = [pusa(cutie([0, 0, 0], [40, 30, 20]), mutare(0, 0, 0), 'cutia'),
    pusa(cC.tri, pe(grila(caramida, cC, 0, 0, 0)), 'caramida', cC.prinderi), pusa(cP.tri, pe(grila(placa, cP, 1, 0, 3)), 'placa', cP.prinderi)];
  assert.deepEqual(verifica(piese), { bucati: 2, piese: [stare(), stare({ prinsa: [2], staPe: [0] }), stare({ prinsa: [1] })] });
  // cutia scoasă de sub ele: cărămida și placa sunt cele mai de jos, deci țin loc de masă
  assert.deepEqual(verifica(piese.slice(1)), { bucati: 1, piese: [stare({ prinsa: [1] }), stare({ prinsa: [0] })] });
  // cutia mai joasă cu 1 mm: grupul plutește
  piese[0] = pusa(cutie([0, 0, 0], [40, 30, 19]), mutare(0, 0, 0), 'cutia-joasa');
  assert.deepEqual(verifica(piese).piese, [stare(), stare({ prinsa: [2], pluteste: true }), stare({ prinsa: [1], pluteste: true })]);
});

test('stă pe, pe piesele motorului: o cărămidă pusă pe vârful știfturilor, la o jumătate de știft, stă pe ele fără să fie prinsă', () => {
  const caramida: Def = { tip: 'caramida', celule: [0, 1, 2, 3].flatMap((i) => [[i, 0], [i, 1]]) }, c = Lm.construieste(caramida);
  const g = (z: number) => Lm.transfGrila(Lm.asezareModel(caramida, c), 0, 0, z, 0), sus = (dz: number) => Lm.compuneTransf(mutare(4, 4, dz), g(3));
  // la o jumătate de știft pe x și pe y, ridicată cu 1,9 (fundul la 11,5, pe vârful știfturilor): pereții ei (de la 4,1 la
  // 5,3) cad pe știfturi (de la 1,5 la 6,3); nu e prinsă (știfturile nu-i intră în locașuri) și nu intră în cealaltă
  const piese = (dz: number) => [pusa(c.tri, g(0), 'caramida', c.prinderi), pusa(c.tri, sus(dz), 'caramida', c.prinderi)];
  assert.deepEqual(verifica(piese(1.9)).piese, [stare(), stare({ staPe: [0] })]);
  // ridicată cu încă 0,1 mm, plutește
  assert.deepEqual(verifica(piese(2.0)).piese, [stare(), stare({ pluteste: true })]);
});

test('stă pe nu ține între piese care intră una în alta: fețele dinăuntrul plaselor nu sunt un contact', () => {
  const caramida: Def = { tip: 'caramida', celule: [0, 1, 2, 3].flatMap((i) => [[i, 0], [i, 1]]) }, placa: Def = { tip: 'caramida', celule: [[0, 0], [1, 0], [0, 1], [1, 1]], placi: 1 };
  const cC = Lm.construieste(caramida), cP = Lm.construieste(placa), g = (d: Def, c: Corp, x: number, z: number) => Lm.transfGrila(Lm.asezareModel(d, c), x, 0, z, 0);
  // placa cu o placă mai jos decât pe știfturi (6,4 … 9,6): tavanul golului ei (8,6, cu fața în jos) cade pe vârful tuburilor
  // cărămizii (8,6, cu fața în sus), amândouă în lemn; intră în cărămidă și plutește, nu stă pe ea
  const piese = [pusa(cC.tri, g(caramida, cC, 0, 0), 'caramida', cC.prinderi), pusa(cP.tri, g(placa, cP, 1, 2), 'placa', cP.prinderi)];
  assert.deepEqual(verifica(piese).piese, [stare({ intra: [1] }), stare({ intra: [0], pluteste: true })]);
  // o cutie scufundată cu 1 mm în masă: intră în ea, deci nici ea nu stă (fața ei de jos nu atinge fața de sus a mesei)
  assert.deepEqual(verifica([jos, pusa(MIC, mutare(5, 5, 9), 'mic')]).piese, [stare({ intra: [1] }), stare({ intra: [0], pluteste: true })]);
});

test('stă pe ține seama de verticală: o cutie culcată stă pe fața ei lungă; verificarea nu ține de locul modelului', () => {
  // cutia de 10 × 4 × 2, rotită cu 90° în jurul lui x (y → z): în lume e de 10 × 2 × 4, cu fundul la z = 10
  const culcata: Transf = { m: [1, 0, 0, 0, 0, -1, 0, 1, 0], t: [3, 9, 10] }, lunga = cutie([0, 0, 0], [10, 4, 2]);
  assert.deepEqual(verifica([jos, pusa(lunga, culcata, 'lunga')]).piese, [stare(), stare({ staPe: [0] })]);
  // răsturnată cu fața în sus (în jurul lui x cu 180°): tot stă, pe fața ei de sus de dinainte
  const intoarsa: Transf = { m: [1, 0, 0, 0, -1, 0, 0, 0, -1], t: [3, 9, 12] };
  assert.deepEqual(verifica([jos, pusa(lunga, intoarsa, 'lunga')]).piese, [stare(), stare({ staPe: [0] })]);
  // tot modelul mutat și rotit în jurul verticalei: la fel
  const c = Math.cos(0.65), s = Math.sin(0.65), peste: Transf = { m: [c, -s, 0, s, c, 0, 0, 0, 1], t: [37.3, -12.9, 0] };
  const cazuri = [[jos, pusa(MIC, mutare(5, 5, 10), 'mic')], [jos, pusa(MIC, mutare(18.9, 18.9, 10), 'mic')], [jos, pusa(MIC, mutare(19.5, 19.5, 10), 'mic')], [jos, pusa(lunga, culcata, 'lunga')]];
  for (const piese of cazuri) {
    const dus = piese.map((p) => ({ ...p, T: Lm.compuneTransf(peste, p.T) }));
    assert.deepEqual(verifica(dus), verifica(piese));
  }
});

test('stă pe ține minte contactele judecate (memoPe): a doua oară nu mai socotește; doar piesele care nu stau jos sunt judecate', () => {
  const memoPe = new Map<string, boolean>(), piese = [jos, pusa(MIC, mutare(5, 5, 10), 'mic'), pusa(MIC, mutare(40, 0, 0), 'mic')];
  const v1 = verifica(piese, memoPe);
  // doar cutia mică de pe masă e judecată, față de masă (cea de alături e departe și stă jos)
  assert.equal(memoPe.size, 1);
  assert.deepEqual(v1.piese, [stare(), stare({ staPe: [0] }), stare()]);
  assert.deepEqual(verifica(piese, memoPe), v1);
  assert.equal(memoPe.size, 1);
  // o ținere de minte cu răspunsul întors întoarce și verificarea
  for (const k of [...memoPe.keys()]) memoPe.set(k, !memoPe.get(k));
  assert.deepEqual(verifica(piese, memoPe).piese, [stare(), stare({ pluteste: true }), stare()]);
  // aceeași pereche, la fel așezată una față de cealaltă, dar rotită în lume: contactul ține și de verticală. Două cuburi
  // alăturate pe x, în aer, nu stau unul pe altul; rotite amândouă cu 90° în jurul lui y (x → −z), cel de pe x mai mare e
  // jos, pe masă, iar celălalt stă pe el
  const cub = cutie([0, 0, 0], [10, 10, 10]), memoRot = new Map<string, boolean>(), R = [0, 0, 1, 0, 1, 0, -1, 0, 0];
  assert.deepEqual(verifica([jos, pusa(cub, mutare(50, 0, 30), 'cub'), pusa(cub, mutare(60, 0, 30), 'cub')], memoRot).piese, [stare(), stare({ pluteste: true }), stare({ pluteste: true })]);
  assert.deepEqual(verifica([jos, pusa(cub, { m: R, t: [70, 0, 20] }, 'cub'), pusa(cub, { m: R, t: [70, 0, 10] }, 'cub')], memoRot).piese, [stare(), stare({ staPe: [2] }), stare()]);
  // ciocnirile au ținerea lor de minte: memo primește doar perechea masa–cutia mică (cutiile lor se ating), iar memoPe doar
  // contactul ei
  const memo = new Map<string, boolean>(), memo2 = new Map<string, boolean>();
  Lm.verificaModel(piese, memo, memo2);
  assert.deepEqual([memo.size, memo2.size, [...memo.values()][0]], [1, 1, false]);
  // fără cheia piesei, nu se ține minte nimic
  const memo3 = new Map<string, boolean>();
  Lm.verificaModel(piese.map(({ cheie: _c, ...p }) => p), undefined, memo3);
  assert.equal(memo3.size, 0);
});
