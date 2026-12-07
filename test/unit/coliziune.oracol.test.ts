/**
 * Oracolul coliziunii (ADR 0392, felia 21.A↑a), probat singur, pe programe scrise de mână și pe valorile pe hârtie, înaintea
 * judecății aplicației. Toate cazurile stau departe de prag (cel puțin 0,5 mm), deci eșantionarea oracolului nu le mută.
 *
 * Ansamblul de probă: freza plată Ø6 (R = 3), lungimea liberă L = 25, mandrina cilindru Ø32 × 20 (r = 16), motorul Ø80 (de la
 * h = 45), marja m = 1; celula 0,5, deci jumătatea diagonalei ≈ 0,354 mm se adaugă la fiecare rază.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judecaColiziunea, type AnsambluO, type MasinaO, type ProgramO } from '../oracles/coliziune.ts';
import type { GrilaOracol } from '../oracles/simulare.ts';
import { gcodeDinPuncte, pocketRaster, valeaTrapez } from './ajutor-coliziune.ts';

const MASINA: MasinaO = { mandrina: { fel: 'cilindru', diametru: 32, inaltime: 20 }, motor: 80, marja: 1 };
const PLATA6 = { tip: 'plata', diametru: 6 } as const;
const L25: AnsambluO = { scula: PLATA6, lungime: 25 };
const grila = (latime: number, inaltime: number): GrilaOracol => ({ x0: 0, y0: 0, latime, inaltime, celula: 0.5 });
const lipsa = (r: ReturnType<typeof judecaColiziunea>, parte: string, program = 0): number | undefined =>
  r.maxime.find((a) => a.parte === parte && a.program === program)?.lipsa;
const aproape = (x: number | undefined, y: number, tol = 1e-6): void => {
  assert.ok(x !== undefined, `lipsește atingerea (aștepta ${y})`);
  assert.ok(Math.abs(x - y) <= tol, `${x} față de ${y}`);
};

test('plonjarea la −30 în placa plină: coada (tăiș 10) lipsește cu 21, mandrina cu 6, motorul n-atinge', () => {
  const text = gcodeDinPuncte([[30, 30, 5], [30, 30, -30], [30, 30, 5]]);
  const r = judecaColiziunea(grila(60, 60), [{ text, ansamblu: { ...L25, tais: 10 } }], MASINA);
  // Coada (r 3, pe [10, 25]): celulele de la 3 la 4,354 de axă rămân la 0 (freza taie doar până la R); la vârf −30:
  // 0 − (−30 + 10 − 1) = 21. Mandrina: 0 − (−30 + 25 − 1) = 6. Motorul: −30 + 45 − 1 = 14 > 0, deci nimic.
  aproape(lipsa(r, 'coada'), 21);
  aproape(lipsa(r, 'mandrina'), 6);
  assert.equal(lipsa(r, 'motorul'), undefined);
  // Prima atingere a mandrinei: imediat sub −24 (filtrul: z < 0 − (25 − 1)).
  const prima = r.prime.find((a) => a.parte === 'mandrina')!;
  assert.ok(prima.la[2] < -24 && prima.la[2] > -24.2, `prima atingere la ${prima.la[2]}`);
  assert.ok(prima.lipsa >= 0 && prima.lipsa < 0.2);
  // Prima atingere a cozii: imediat sub −9 (filtrul ei: z < 0 − (10 − 1)).
  const primaCoada = r.prime.find((a) => a.parte === 'coada')!;
  assert.ok(primaCoada.la[2] < -9 && primaCoada.la[2] > -9.2, `prima atingere a cozii la ${primaCoada.la[2]}`);
});

test('fără tăiș, coada nu se judecă; cu L = 35, mandrina rămâne deasupra feței', () => {
  const text = gcodeDinPuncte([[30, 30, 5], [30, 30, -30], [30, 30, 5]]);
  const r = judecaColiziunea(grila(60, 60), [{ text, ansamblu: { ...L25, lungime: 35 } }], MASINA);
  assert.deepEqual(r.maxime, []);
  assert.equal(r.judecate, 0, 'mandrina la h 35: filtrul nu lasă niciun eșantion (−30 > −34)');
});

test('buzunarul adânc 20 × 20 × 30, în trepte de 6: mandrina lipsește cu 6; motorul n-atinge', () => {
  const text = pocketRaster({ cx: 30, cy: 30, latura: 20, adancime: 30, pas: 6, R: 3, peste: 3 });
  const r = judecaColiziunea(grila(60, 60), [{ text, ansamblu: L25 }], MASINA);
  aproape(lipsa(r, 'mandrina'), 6);
  assert.equal(lipsa(r, 'motorul'), undefined);
  assert.equal(lipsa(r, 'coada'), undefined, 'fără tăiș');
});

test('buzunarul de 50 într-o placă de 60: atinge și motorul (lipsa 6) și mandrina (26)', () => {
  const text = pocketRaster({ cx: 30, cy: 30, latura: 20, adancime: 50, pas: 10, R: 3, peste: 3 });
  const r = judecaColiziunea({ ...grila(60, 60) }, [{ text, ansamblu: L25 }], MASINA);
  aproape(lipsa(r, 'motorul'), 6);
  aproape(lipsa(r, 'mandrina'), 26);
});

test('valea îngustă (pereții cu panta 3, adâncă de 30): mandrina atinge (lipsa 6), coada (tăiș 12) nu', () => {
  // Valea trece de toată placa în Y (rândurile de la −20 la 120), deci n-are capete. Fundul 20 lat, pereții
  // z = −30 + 3·(|x − 50| − 10), până la fața plăcii. Pe fund, lângă perete, peretele la distanța d de axă
  // are −30 + 3·(d − 3); în raza mandrinei (17,354) e deja la fața plăcii: 0 − (−30 + 24) = 6. Coada (raza 4,354): −30 + 3·1,354
  // = −25,94, sub −30 + 11 = −19, deci nimic.
  const text = valeaTrapez({ cx: 50, adancime: 30, jumFund: 10, panta: 3, R: 3, pas: 6, y0: -20, y1: 120, peste: 2 });
  const r = judecaColiziunea(grila(100, 100), [{ text, ansamblu: { ...L25, tais: 12 } }], MASINA);
  aproape(lipsa(r, 'mandrina'), 6);
  assert.equal(lipsa(r, 'coada'), undefined);
  assert.equal(lipsa(r, 'motorul'), undefined);
});

test('valea largă (panta 1, adâncă de 30, mai adâncă decât tăișul 12 și decât L 25): nimic n-atinge', () => {
  // Mandrina: peretele în raza ei urcă cel mult 1·(17,354 − 3) = 14,35 peste vârf, sub 24. Coada: cel mult 1,35, sub 11.
  const text = valeaTrapez({ cx: 50, adancime: 30, jumFund: 10, panta: 1, R: 3, pas: 6, y0: -20, y1: 120, peste: 2 });
  const r = judecaColiziunea(grila(100, 100), [{ text, ansamblu: { ...L25, tais: 12 } }], MASINA);
  assert.deepEqual(r.maxime, []);
  assert.ok(r.judecate > 0, 'eșantioanele de sub prag s-au judecat');
});

test('valea îngustă cu mandrina con (Ø12 jos, Ø32 sus): conul încape, cilindrul nu', () => {
  // Pe fund, lângă perete: peretele la d e la 3·(d − 3) peste vârf; atinge mandrina doar peste 24, deci d > 11; acolo conul are cel
  // mult 6 + 0,5·(30 − 25) = 8,5, plus 1,354: 9,85 < 11.
  const text = valeaTrapez({ cx: 50, adancime: 30, jumFund: 10, panta: 3, R: 3, pas: 6, y0: -20, y1: 120, peste: 2 });
  const con: MasinaO = { ...MASINA, mandrina: { fel: 'con', jos: 12, sus: 32, inaltime: 20 } };
  const r = judecaColiziunea(grila(100, 100), [{ text, ansamblu: L25 }], con);
  assert.deepEqual(r.maxime, []);
});

test('două freze la rând: lemnul scos de prima nu mai atinge mandrina celei de-a doua', () => {
  // Prima (Ø10, L 40) golește 100 × 100 până la −30; a doua (Ø6, L 25) plonjează la −30 în mijloc: lemnul din raza mandrinei e la
  // −30, sub −30 + 24. Singură, pe placa plină, a doua lipsește cu 6.
  const golire = pocketRaster({ cx: 60, cy: 60, latura: 100, adancime: 30, pas: 6, R: 5, peste: 5 });
  const plonjare = gcodeDinPuncte([[60, 60, 5], [60, 60, -30], [60, 60, 5]]);
  const prima: ProgramO = { text: golire, ansamblu: { scula: { tip: 'plata', diametru: 10 }, lungime: 40 } };
  const aDoua: ProgramO = { text: plonjare, ansamblu: L25 };
  const g = grila(120, 120);
  assert.deepEqual(judecaColiziunea(g, [prima, aDoua], MASINA).maxime, []);
  aproape(lipsa(judecaColiziunea(g, [aDoua], MASINA), 'mandrina'), 6);
});

test('mandrina con mai lată jos (Ø32 jos, Ø12 sus): după o golire de 31 × 31, plonjarea din mijloc atinge cu baza conului', () => {
  // Lemnul rămas e la 15,5 de axă, la fața plăcii (30 peste vârf). Baza conului (r 16 + 1 + 0,354) ajunge la el; la înălțimea
  // lemnului conul are doar 16 − 0,5·(30 − 25) = 13,5: raza judecată e cea mai mare de pe înălțimile de sub lemn.
  const golire = pocketRaster({ cx: 30, cy: 30, latura: 31, adancime: 30, pas: 6, R: 5, peste: 5 });
  const plonjare = gcodeDinPuncte([[30, 30, 5], [30, 30, -30], [30, 30, 5]]);
  const conInvers: MasinaO = { ...MASINA, mandrina: { fel: 'con', jos: 32, sus: 12, inaltime: 20 } };
  const r = judecaColiziunea(grila(60, 60), [
    { text: golire, ansamblu: { scula: { tip: 'plata', diametru: 10 }, lungime: 40 } },
    { text: plonjare, ansamblu: L25 },
  ], conInvers);
  assert.deepEqual(r.maxime.map((a) => [a.program, a.parte, a.lipsa]), [[1, 'mandrina', 6]]);
});
