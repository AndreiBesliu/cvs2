/**
 * „Ar cădea” în verificarea din vederea „Modelul” (ADR 0347; felia 3.Cg-3), pe funcția pură a motorului, `verificaModel`.
 * O bucată (o piesă cu piesele prinse de ea) care nu stă pe masă, dar stă fără prindere pe alte piese (`staPe`, 3.Cg-2),
 * ar cădea când centrul ei de greutate, văzut de sus, iese din locul pe care se sprijină: învelitoarea convexă a ariilor
 * de contact cu piesele pe care stă, cu o margine de PE_MASA (0,05 mm). Se judecă fiecare bucată singură, fără ce stă pe
 * ea. Centrul de greutate e al lemnului (densitatea aceeași peste tot), socotit din plasele închise ale pieselor.
 * Valorile sunt pe hârtie: cutiile au colțurile date; cărămida 2 × 4 are amprenta de la 0,1 la 31,9 × 0,1 … 15,9 și e
 * simetrică, deci centrul ei e la (16, 8); arcul 1 × 4 (două cărămizi) are amprenta de la 0,1 la 31,9 × 0,1 … 7,9 și
 * vârful știfturilor la 21,1, cu știfturile de Ø4,8 la 3,9 + 8·i.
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
type Stare = { prinsa: number[]; intra: number[]; pluteste: boolean; staPe: number[]; cade: boolean };
const Lm = L as unknown as {
  construieste(d: Def): Corp;
  asezareModel(d: Def, corp?: Corp): Asezare;
  transfGrila(a: Asezare, x: number, y: number, z: number, rot: number): Transf;
  compuneTransf(A: Transf, B: Transf): Transf;
  verificaModel(piese: readonly DeVerificat[], memo?: Map<string, boolean>, memoPe?: Map<string, boolean>, memoSprijin?: Map<string, number[]>): { piese: Stare[]; bucati: number };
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
const pusa = (tri: Tri[], T: Transf, cheie: string, prinderi: readonly Prindere[] = []): DeVerificat => ({ T, tri, prinderi, cheie });
/** Ce spune verificarea, copiat în tărâmul probei (tablourile motorului vin din alt tărâm). */
function verifica(piese: readonly DeVerificat[], memoPe?: Map<string, boolean>, memoSprijin?: Map<string, number[]>): Stare[] {
  return Lm.verificaModel(piese, undefined, memoPe, memoSprijin).piese.map((p) => ({ prinsa: [...p.prinsa], intra: [...p.intra], pluteste: p.pluteste, staPe: [...p.staPe], cade: p.cade }));
}
const stare = (o: Partial<Stare> = {}): Stare => ({ prinsa: [], intra: [], pluteste: false, staPe: [], cade: false, ...o });

// masa: o cutie de 20 × 20 × 10, cu fața de sus la z = 10; o scândură de 40 × 10 × 2, cu centrul la 20 de capătul ei
const MASA = cutie([0, 0, 0], [20, 20, 10]), SCANDURA = cutie([0, 0, 0], [40, 10, 2]);
const jos = pusa(MASA, mutare(0, 0, 0), 'masa'), scandura = (x: number) => pusa(SCANDURA, mutare(x, 5, 10), 'scandura');

test('ar cădea: o consolă stă cât centrul ei e deasupra mesei și cade când iese din ea', () => {
  // scândura de la −5 la 35: iese 15 mm peste margine, dar centrul (15) e deasupra mesei (0 … 20): stă
  assert.deepEqual(verifica([jos, scandura(-5)]), [stare(), stare({ staPe: [0] })]);
  // de la 5 la 45: centrul (25) iese cu 5 mm din masă: ar cădea; tot stă pe ea (nu plutește)
  assert.deepEqual(verifica([jos, scandura(5)]), [stare(), stare({ staPe: [0], cade: true })]);
  // chiar pe margine (centrul la 20) stă; la 0,04 mm în afară, încă stă (marginea socotelii, ca la masă); la 0,1, cade
  assert.deepEqual(verifica([jos, scandura(0)]), [stare(), stare({ staPe: [0] })]);
  assert.deepEqual(verifica([jos, scandura(0.04)]), [stare(), stare({ staPe: [0] })]);
  assert.deepEqual(verifica([jos, scandura(0.1)]), [stare(), stare({ staPe: [0], cade: true })]);
  // pe cealaltă latură, la fel: de la −25 la 15, centrul (−5) iese cu 5 mm
  assert.deepEqual(verifica([jos, scandura(-25)]), [stare(), stare({ staPe: [0], cade: true })]);
});

test('ar cădea: locul de sprijin e învelitoarea tuturor contactelor; o punte peste două mese stă, deși centrul ei e deasupra golului', () => {
  // două mese de 20 × 20, cu un gol de 10 între ele; puntea de 50 × 10 peste amândouă, cu centrul (25) deasupra golului
  const doua = [jos, pusa(MASA, mutare(30, 0, 0), 'masa'), pusa(cutie([0, 0, 0], [50, 10, 2]), mutare(0, 5, 10), 'punte')];
  assert.deepEqual(verifica(doua), [stare(), stare(), stare({ staPe: [0, 1] })]);
  // a doua masă scoasă: puntea stă doar pe prima (0 … 20), cu centrul la 25: cade
  assert.deepEqual(verifica([doua[0]!, doua[2]!]), [stare(), stare({ staPe: [0], cade: true })]);
  // un sprijin în colț, sub un capăt: centrul văzut de sus iese pe diagonală
  const colt = [pusa(cutie([0, 0, 0], [4, 4, 10]), mutare(0, 0, 0), 'stalp'), pusa(cutie([0, 0, 0], [10, 10, 2]), mutare(0, 0, 10), 'capac')];
  assert.deepEqual(verifica(colt), [stare(), stare({ staPe: [0], cade: true })]);
  // patru stâlpi în colțuri: stă
  const patru = [0, 6].flatMap((x) => [0, 6].map((y) => pusa(cutie([0, 0, 0], [4, 4, 10]), mutare(x, y, 0), 'stalp')));
  assert.deepEqual(verifica([...patru, colt[1]!]).at(-1), stare({ staPe: [0, 1, 2, 3] }));
});

test('ar cădea, pe un pod cu arce: puntea pusă pe vârful știfturilor a două arce stă; cu un singur arc, cade', () => {
  const arc: Def = { tip: 'arc', lung: 4, inalt: 2, bolta: 'inalta' }, c = Lm.construieste(arc);
  const pe = (y: number) => pusa(c.tri, Lm.transfGrila(Lm.asezareModel(arc, c), 0, y, 0, 0), 'arc', c.prinderi);
  // arcele pe rândurile 0 și 3 (y de la 0,1 la 7,9 și de la 24,1 la 31,9); puntea de 32 × 32 pe vârful știfturilor (21,1),
  // cu centrul la (16, 16), deasupra golului dintre arce
  const punte = pusa(cutie([0, 0, 0], [32, 32, 3.2]), mutare(0, 0, 21.1), 'punte');
  assert.deepEqual(verifica([pe(0), pe(3), punte]), [stare(), stare(), stare({ staPe: [0, 1] })]);
  // fără al doilea arc: știfturile primului (y de la 1,5 la 6,3) nu țin centrul de la 16
  assert.deepEqual(verifica([pe(0), punte]), [stare(), stare({ staPe: [0], cade: true })]);
  // puntea mai îngustă, de 32 × 8, chiar peste primul arc: stă
  assert.deepEqual(verifica([pe(0), pusa(cutie([0, 0, 0], [32, 8, 3.2]), mutare(0, 0, 21.1), 'punte-ingusta')]), [stare(), stare({ staPe: [0] })]);
});

test('ar cădea se judecă pe bucată: piesele prinse între ele cad sau stau împreună, după centrul lor comun', () => {
  const caramida: Def = { tip: 'caramida', celule: [0, 1, 2, 3].flatMap((i) => [[i, 0], [i, 1]]) }, c = Lm.construieste(caramida);
  const grila = (x: number, z: number) => Lm.compuneTransf(mutare(0, 0, 20), Lm.transfGrila(Lm.asezareModel(caramida, c), x, 0, z, 0));
  // un stâlp de 12 × 16 × 20 sub capătul din stânga al cărămizii (amprenta ei, 0,1 … 31,9): centrul ei (16) iese cu 4 mm
  const stalp = pusa(cutie([0, 0, 0], [12, 16, 20]), mutare(0, 0, 0), 'stalp'), jos2 = pusa(c.tri, grila(0, 0), 'caramida', c.prinderi);
  assert.deepEqual(verifica([stalp, jos2]), [stare(), stare({ staPe: [0], cade: true })]);
  // o a doua cărămidă prinsă pe ea, cu două știfturi spre stânga (−16 … 16): centrul lor comun e la 8, deasupra stâlpului;
  // stau amândouă, deși cea de sus n-atinge stâlpul
  const sus = pusa(c.tri, grila(-2, 3), 'caramida', c.prinderi);
  assert.deepEqual(verifica([stalp, jos2, sus]), [stare(), stare({ prinsa: [2], staPe: [0] }), stare({ prinsa: [1] })]);
  // prinsă cu două știfturi spre dreapta (16 … 48): centrul comun, la 24, iese; cad amândouă
  const dreapta = pusa(c.tri, grila(2, 3), 'caramida', c.prinderi);
  assert.deepEqual(verifica([stalp, jos2, dreapta]), [stare(), stare({ prinsa: [2], staPe: [0], cade: true }), stare({ prinsa: [1], cade: true })]);
});

test('ar cădea cântărește piesele bucății după volumul lor, nu după câte sunt', () => {
  // o placă de 32 × 16 × 4 (2 048 mm³, centrul la 16) pe un stâlp de 11 × 16 × 20, cu un cub de 16 × 16 × 16 (4 096 mm³,
  // centrul la 8) prins pe ea printr-un capăt de ax, în (8, 8): centrul lor comun e la (2 048 · 16 + 4 096 · 8) / 6 144 =
  // 10,67, deasupra stâlpului (0 … 11); după numărul pieselor ar fi la 12, în afară. Placa singură (16) ar cădea.
  const ax: Prindere = { fel: 'capatAx', p: [8, 8, 4], d: [0, 0, 1], lung: 3 }, gaura: Prindere = { fel: 'gauraAx', p: [8, 8, 0], d: [0, 0, -1], lung: 3 };
  const stalp = pusa(cutie([0, 0, 0], [11, 16, 20]), mutare(0, 0, 0), 'stalp-ingust');
  const placa = pusa(cutie([0, 0, 0], [32, 16, 4]), mutare(0, 0, 20), 'placa-cu-ax', [ax]), cub = pusa(cutie([0, 0, 0], [16, 16, 16]), mutare(0, 0, 24), 'cub-cu-gaura', [gaura]);
  assert.deepEqual(verifica([stalp, placa, cub]), [stare(), stare({ prinsa: [2], staPe: [0] }), stare({ prinsa: [1] })]);
  assert.deepEqual(verifica([stalp, pusa(cutie([0, 0, 0], [32, 16, 4]), mutare(0, 0, 20), 'placa')]), [stare(), stare({ staPe: [0], cade: true })]);
  // cubul mutat pe capătul din dreapta (16 … 32, centrul la 24): centrul comun, la 21,33, iese; cad amândouă
  const axDreapta: Prindere = { ...ax, p: [24, 8, 4] };
  const placa2 = pusa(cutie([0, 0, 0], [32, 16, 4]), mutare(0, 0, 20), 'placa-cu-ax-dreapta', [axDreapta]), cub2 = pusa(cutie([0, 0, 0], [16, 16, 16]), mutare(16, 0, 24), 'cub-cu-gaura', [gaura]);
  assert.deepEqual(verifica([stalp, placa2, cub2]), [stare(), stare({ prinsa: [2], staPe: [0], cade: true }), stare({ prinsa: [1], cade: true })]);
});

test('ar cădea nu judecă ce stă pe masă, ce plutește sau ce intră în alta; o bucată, și cu ce stă pe ea', () => {
  // un braț lung prins de o cărămidă de pe masă nu e judecat: bucata stă pe masă
  const caramida: Def = { tip: 'caramida', celule: [0, 1, 2, 3].flatMap((i) => [[i, 0], [i, 1]]) }, c = Lm.construieste(caramida);
  const g = (x: number, z: number) => Lm.transfGrila(Lm.asezareModel(caramida, c), x, 0, z, 0);
  const brat = [pusa(c.tri, g(0, 0), 'caramida', c.prinderi), pusa(c.tri, g(3, 3), 'caramida', c.prinderi), pusa(c.tri, g(6, 6), 'caramida', c.prinderi)];
  assert.deepEqual(verifica(brat).map((s) => s.cade), [false, false, false]);
  // scândura dusă în aer, departe: plutește, nu „ar cădea”
  assert.deepEqual(verifica([jos, pusa(SCANDURA, mutare(60, 5, 30), 'scandura')]), [stare(), stare({ pluteste: true })]);
  // pe o consolă care ar cădea stă o cutie, chiar deasupra mesei: consola e judecată singură, fără greutatea cutiei (cade),
  // iar cutia stă pe consolă, deasupra locului de sprijin; din 3.Cg-16 (ADR 0415), cade odată cu ea
  const peConsola = pusa(cutie([0, 0, 0], [4, 4, 4]), mutare(8, 8, 12), 'cub');
  assert.deepEqual(verifica([jos, scandura(5), peConsola]), [stare(), stare({ staPe: [0], cade: true }), stare({ staPe: [1], cade: true })]);
  // cu ce stă pe ea (ADR 0348, felia 3.Cg-5, schimbă decizia 2 din ADR 0347): scândura de la −1 la 39 (centrul la 19,
  // deasupra mesei) stă singură, dar cu o cutie grea, de 10 × 10 × 10, pe capătul ei (29 … 39), centrul lor comun (~27) trece
  // de margine: scândura ar cădea sub greutatea cutiei; cutia stă cu totul pe scândură, deci, din 3.Cg-16 (ADR 0415), cade odată cu ea
  const grea = pusa(cutie([0, 0, 0], [10, 10, 10]), mutare(29, 5, 12), 'cutie-grea');
  assert.deepEqual(verifica([jos, scandura(-1), grea]), [stare(), stare({ staPe: [0], cade: true }), stare({ staPe: [1], cade: true })]);
  // martorul: fără cutie, aceeași scândură stă
  assert.deepEqual(verifica([jos, scandura(-1)]), [stare(), stare({ staPe: [0] })]);
});

test('stă pe și ar cădea găsesc contactul la orice înălțime a piesei de dedesubt: o scară cu treptele scrise nu în ordine', () => {
  // o bază din trei trepte, scrise înaltă (30), joasă (10), mijlocie (20): fețele ei de sus nu sunt în ordinea cotei
  const scara = pusa([...cutie([0, 0, 0], [10, 20, 30]), ...cutie([10, 0, 0], [30, 20, 10]), ...cutie([30, 0, 0], [40, 20, 20])], mutare(0, 0, 0), 'scara');
  const cub = (x: number, z: number) => pusa(cutie([0, 0, 0], [4, 4, 4]), mutare(x, 8, z), 'cub');
  for (const [x, z] of [[3, 30], [18, 10], [33, 20]] as const) assert.deepEqual(verifica([scara, cub(x, z)]), [stare(), stare({ staPe: [0] })], `pe treapta de ${z}`);
  // o scândură pe treapta mijlocie (30 … 40), ieșită peste marginea ei (de la 25 la 65, centrul la 45): ar cădea
  assert.deepEqual(verifica([scara, pusa(SCANDURA, mutare(25, 5, 20), 'scandura')]), [stare(), stare({ staPe: [0], cade: true })]);
});

test('ar cădea ține seama de verticală și nu de locul modelului; ținerea de minte a contactelor nu-l schimbă', () => {
  // scândura culcată pe muchie (rotită cu 90° în jurul lui x, y → z): de 40 × 2 × 10, tot cu centrul la 20 pe x
  const culcata = (x: number): DeVerificat => pusa(SCANDURA, { m: [1, 0, 0, 0, 0, -1, 0, 1, 0], t: [x, 9, 10] }, 'scandura');
  assert.deepEqual(verifica([jos, culcata(-5)]), [stare(), stare({ staPe: [0] })]);
  assert.deepEqual(verifica([jos, culcata(5)]), [stare(), stare({ staPe: [0], cade: true })]);
  // tot modelul mutat și rotit în jurul verticalei: la fel
  const c = Math.cos(0.65), s = Math.sin(0.65), peste: Transf = { m: [c, -s, 0, s, c, 0, 0, 0, 1], t: [37.3, -12.9, 0] };
  for (const piese of [[jos, scandura(-5)], [jos, scandura(5)], [jos, scandura(0.1)], [jos, culcata(5)]]) {
    const dus = piese.map((p) => ({ ...p, T: Lm.compuneTransf(peste, p.T) }));
    assert.deepEqual(verifica(dus), verifica(piese));
  }
  // de două ori cu aceeași ținere de minte a contactelor: același răspuns
  const memoPe = new Map<string, boolean>();
  assert.deepEqual(verifica([jos, scandura(5)], memoPe), verifica([jos, scandura(5)], memoPe));
  assert.deepEqual(verifica([jos, scandura(-5)], memoPe), [stare(), stare({ staPe: [0] })]);
});

test('ar cădea ține minte sprijinul fiecărei perechi (memoSprijin), față de locul piesei de deasupra', () => {
  const memoSprijin = new Map<string, number[]>(), piese = [jos, scandura(5)];
  assert.deepEqual(verifica(piese, undefined, memoSprijin), [stare(), stare({ staPe: [0], cade: true })]);
  // o singură pereche judecată (scândura pe masă); sprijinul ei e dreptunghiul comun, 5 … 20 × 5 … 15, ținut față de
  // locul scândurii (5, 5, 10): 0 … 15 × 0 … 10; din 3.Cg-9 (ADR 0412), fiecare colț cu cota la care stă scândura, tot față
  // de locul ei: 0
  assert.equal(memoSprijin.size, 1);
  const sp = [...[...memoSprijin.values()][0]!], colturi = [];
  assert.equal(sp.length % 3, 0);
  for (let k = 0; k < sp.length; k += 3) colturi.push([sp[k]!, sp[k + 1]!, sp[k + 2]!].map((x) => Math.round(x * 1e6) / 1e6 + 0).join(','));
  assert.deepEqual(colturi.sort(), ['0,0,0', '0,10,0', '15,0,0', '15,10,0']);
  // a doua oară, nimic nou; tot modelul mutat (fără rotire): aceeași cheie, același răspuns
  assert.deepEqual(verifica(piese, undefined, memoSprijin), [stare(), stare({ staPe: [0], cade: true })]);
  const mutat = piese.map((p) => ({ ...p, T: Lm.compuneTransf(mutare(30, -7, 0), p.T) }));
  assert.deepEqual(verifica(mutat, undefined, memoSprijin), [stare(), stare({ staPe: [0], cade: true })]);
  assert.equal(memoSprijin.size, 1);
  // un sprijin ținut minte mai lat (tot lungul scândurii) schimbă judecata: e chiar el cel folosit
  for (const k of memoSprijin.keys()) memoSprijin.set(k, [0, 0, 0, 40, 0, 0, 40, 10, 0, 0, 10, 0]);
  assert.deepEqual(verifica(piese, undefined, memoSprijin), [stare(), stare({ staPe: [0] })]);
  // fără cheia piesei, nu se ține minte nimic
  const gol = new Map<string, number[]>();
  verifica(piese.map(({ cheie: _c, ...p }) => p), undefined, gol);
  assert.equal(gol.size, 0);
});
