/**
 * Felia 10.9↑g-10 (ADR 0032 §5 a, completarea din 26.12; recenziile stivei g-7…g-9):
 * - **Relieful și modelul:** vecina e grila CAM-ului (la model, ⌈mărime / celulă⌉ · celulă, nu mărimea), iar cu marginea
 *   „trece”, grila lărgită cu R, cu colțuri drepte (centrele liniilor stau în cutia lărgită cu R: la colț, pe diagonală, la
 *   R√2), cu `peste` = R. Și la degroșare.
 * - **Intrările unui profil vecin:** sferturile de cerc ies cu ρ peste buclă, deci pragul degajării față de buclă crește cu ρ.
 * - **Incrustația dreaptă din mai multe contururi:** locașul e al grupului (închiderea unește părțile apropiate).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { cheieCampModel, modeleFinisare } from '../../src/model/finisare.ts';
import type { Document } from '../../src/model/document.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import { semisferaO } from '../oracles/model3d.ts';
import { judecaFoaia } from '../oracles/degajari.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

const op = (v: Liber): Liber => ({ sens: 'urcare', urechi: null, rampa: null, intrari: null, colturi: null, ...v });
/** Gaura `a` (30 × 30, cu colțul stânga-jos în (x; y)), pe interior cu Ø`d`, cu dog-bone. */
const gaura = (d: number): Liber => op({
  id: 'A', tip: 'profil', noduri: ['a'], scula: { numar: 1, nume: 'freza plata', diametru: d }, latura: 'interior', adancime: 12, pas: 6,
  colturi: { tip: 'dog-bone' },
});
const dreptunghi = (id: string, w: number, h: number, x: number, y: number): Liber => (
  { tip: 'element', id, forma: { tip: 'dreptunghi', latime: w, inaltime: h, razaColt: 0 }, matrice: { ...I, e: x, f: y } });

/** O piesă, pusă în (0; 0) pe o foaie de 160 × 160 × `grosime`, cu elementele și operațiile date. */
function document(copii: readonly Liber[], operatii: readonly Liber[], grosime = 18): Document {
  const d = {
    schema: 47, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [...copii] }, operatii: [...operatii] }],
    foi: [{ id: 'f1', stoc: { latime: 160, inaltime: 160, grosime }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

/** Colțurile cu degajarea omisă „prea aproape de altă buclă”, ca text. */
function omise(doc: Document, resurse?: ResurseRelief): string[] {
  const j = programDinDocument(doc, REGIM_IMPLICIT, 0, false, undefined, resurse);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return [];
  return j.avertismente.filter((a) => a.includes('prea aproape de altă buclă')).map((a) => a.replace(/^.*colțul /, '').replace(/:.*$/, ''));
}
const colt = (x: number, y: number): string => `(${x.toFixed(3)}, ${y.toFixed(3)})`;

async function reliefPlat(): Promise<{ readonly amprenta: string; readonly resurse: ResurseRelief }> {
  const s = await stratDinGrila(new Float64Array(40 * 40).fill(2), 40, 40);
  return { amprenta: s.amprenta, resurse: { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } } };
}

/**
 * Relieful (grila [40; 60]², 40 × 40 celule de 0,5) și gaura cu colțul dreapta-sus V = (40 − g; 40 − g), pe diagonala colțului
 * stânga-jos al reliefului; operația reliefului dată.
 */
function cuRelief(amprenta: string, g: number, dA: number, opRelief: Liber): Document {
  return document([
    dreptunghi('a', 30, 30, 10 - g, 10 - g),
    { tip: 'element', id: 'r', forma: { tip: 'relief', nx: 40, ny: 40, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: amprenta }] }, matrice: { ...I, e: 40, f: 40 } },
  ], [gaura(dA), op({ noduri: ['r'], latura: 'pe-linie', adancime: 10, ...opRelief })]);
}

const finisare = (d: number, trece: boolean): Liber => ({
  id: 'f', tip: 'finisare', scula: { numar: 2, nume: 'freza bila', diametru: d, forma: { tip: 'bila' } }, pas: 6, pasLateral: 0.5,
  finisare: { unghi: 0, ...(trece ? { margine: 'trece' } : {}) },
});

test('felia 10.9↑g-10: relieful cu „trece”, la colț: grila lărgită cu R, cu colțuri drepte (proba lui g-9, g = 3,6, schimbată)', async () => {
  const { amprenta, resurse } = await reliefPlat();
  // Bila Ø4: colțul cutiei centrelor e la (38; 38), deci tăietura ajunge la R de el. Discul degajării atinge V: se cere
  // (g − 2)√2 ≥ R + 1 = 3, g ≥ 4,1213. Pe g-9 (2R față de dreptunghi, cu colțul rotunjit) degajarea rămânea de la g√2 ≥ 5.
  for (const [g, omisa] of [[3.6, true], [4, true], [4.2, false]] as const) {
    assert.deepEqual(omise(cuRelief(amprenta, g, 12, finisare(4, true)), resurse), omisa ? [colt(40 - g, 40 - g)] : [], `Ø4, g = ${g}`);
  }
  // Bila Ø6 (cazul recenziei): se cere (g − 3)√2 ≥ 4, g ≥ 5,8284; la 4,95 programul suprapunea crestătura cu 0,19 mm.
  assert.deepEqual(omise(cuRelief(amprenta, 4.95, 12, finisare(6, true)), resurse), [colt(35.05, 35.05)], 'Ø6, g = 4,95');
  assert.deepEqual(omise(cuRelief(amprenta, 5.9, 12, finisare(6, true)), resurse), [], 'Ø6, g = 5,9');
});

test('felia 10.9↑g-10: degroșarea reliefului cu „trece” e vecină la fel (marginea ei, nu a finisării)', async () => {
  const { amprenta, resurse } = await reliefPlat();
  const degrosare: Liber = {
    id: 'd', tip: 'degrosare', scula: { numar: 3, nume: 'freza plata', diametru: 12 }, pas: 2.5, pasLateral: 4,
    degrosare: { adaos: 0.5, unghi: 0, margine: 'trece' },
  };
  // Plata Ø12: se cere (g − 6)√2 ≥ 7, g ≥ 10,9497; la 9,2 programul suprapunea crestătura cu 1,36 mm.
  assert.deepEqual(omise(cuRelief(amprenta, 9.2, 12, degrosare), resurse), [colt(30.8, 30.8)], 'g = 9,2');
  assert.deepEqual(omise(cuRelief(amprenta, 11.1, 12, degrosare), resurse), [], 'g = 11,1');
  // Fără „trece”, dreptunghiul grilei: g√2 ≥ 1.
  const perete = { ...degrosare, degrosare: { adaos: 0.5, unghi: 0 } };
  assert.deepEqual(omise(cuRelief(amprenta, 0.65, 12, perete), resurse), [colt(39.35, 39.35)], 'perete, g = 0,65');
  assert.deepEqual(omise(cuRelief(amprenta, 0.75, 12, perete), resurse), [], 'perete, g = 0,75');
});

test('felia 10.9↑g-10: modelul 3D e vecină, cu grila CAM-ului (⌈mărime / celulă⌉ · celulă), nu cu mărimea din document', async () => {
  // Semisfera R15 la celula 4: grila are ⌈M / 4⌉ celule, mai lată decât mărimea M. Modelul stă în (40; 40), iar gaura cu colțul
  // stânga-jos V la (40 + G + g; 40 + G + g), cu G latura grilei: pe diagonala colțului dreapta-sus al grilei.
  const T = Float32Array.from(semisferaO(15, 15, 15, 16, 32)), C = 4;
  const camp = campConservativ(T, {}, C), cu = cutieRetea(T);
  const M = camp.marime[0], G = Math.ceil(M / C) * C;
  assert.ok(G - M > 1, `grila (${G}) e mai lată decât mărimea (${M})`);
  const forma = {
    tip: 'model', retea: await amprentaRetea(T), fisier: 's.stl', triunghiuri: T.length / 9, cutie: { min: [...cu.min], max: [...cu.max] },
    asezare: {}, celula: C, marime: [...camp.marime],
  };
  const doc = (g: number): Document => document([
    dreptunghi('a', 30, 30, 40 + G + g, 40 + G + g),
    { tip: 'element', id: 'm', forma, matrice: { ...I, e: 40, f: 40 } },
  ], [gaura(6), op({ noduri: ['m'], latura: 'pe-linie', adancime: 16, ...finisare(4, false) })], 24);
  const resurse = (d: Document): ResurseRelief => ({ [cheieCampModel(modeleFinisare(d, 0)[0]!)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } });
  // „Perete”: tăietura ajunge la marginea grilei; discul degajării atinge V, deci se cere g√2 ≥ 1. Față de mărime (g-9), la
  // G − M + g de colțul ei, degajarea rămânea și la g = 0,3.
  for (const [g, omisa] of [[0.3, true], [0.65, true], [0.75, false]] as const) {
    const d = doc(g), v = 40 + G + g;
    assert.deepEqual(omise(d, resurse(d)), omisa ? [colt(v, v)] : [], `g = ${g}`);
  }
});

/** A, gaura 30 × 30 pe interior cu Ø`dA`, cu V = (40; 40); C, un pătrat 20 × 20 cu colțul la (c; c), pe exterior cu Ø`dC`. */
const cuVecina = (c: number, dA: number, dC: number, raza: number | null): Document => document([dreptunghi('a', 30, 30, 10, 10), dreptunghi('c', 20, 20, c, c)], [
  gaura(dA),
  op({ id: 'C', tip: 'profil', noduri: ['c'], scula: { numar: 2, nume: 'freza plata', diametru: dC }, latura: 'exterior', adancime: 6, pas: 3,
    ...(raza === null ? {} : { intrari: { raza } }) }),
]);

/** Verdictul colțului (40; 40) al găurii, la oracolul condițiilor. */
function verdictOracol(doc: Document): string {
  const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
  const j = judecaFoaia(reg, 6, { latime: 160, inaltime: 160 }, new Map());
  const q = [...j.colturi.values()].flat().find((x) => x.V.x > 39 && x.V.x < 41 && x.V.y > 39 && x.V.y < 41);
  assert.ok(q, 'colțul (40; 40) al găurii');
  return q!.verdict;
}

test('felia 10.9↑g-11 (regresia lui g-7): intrările unui profil vecin ies cu ρ√2 peste buclă, deci pragul crește cu ρ√2', () => {
  // Gaura Ø12 (E, capătul drumului degajării, la (35,7574; 35,7574)); vecina Ø3: bucla ei stă la 1,5 de pătrat, deci E e la
  // (c − 35,7574)√2 − 1,5 de buclă. Fără intrări, pragul (12 + 3) / 2 + 1 = 8,5. Cu intrările de rază 3: sfertul de cerc pornit
  // din începutul colțului rotunjit se termină la √((1,5 + 3)² + 3²) − 1,5 = 3,91 de buclă (ρ√2 = 4,24 e marginea, oriunde
  // pe buclă), deci pragul 8,5 + 4,243 = 12,743: c ≥ 45,8287. Pe g-10 (+ ρ), 11,5: la c = 45,2 degajarea rămânea cu 0,62 mm
  // de intrare, iar la 44,95 cu 0,27.
  const cazuri = [[44.6, 3, true], [44.95, 3, true], [45.2, 3, true], [45.9, 3, false], [44.6, null, false]] as const;
  for (const [c, raza, omisa] of cazuri) {
    const d = cuVecina(c, 12, 3, raza);
    assert.deepEqual(omise(d), omisa ? [colt(40, 40)] : [], `c = ${c}, ρ = ${raza}`);
    assert.equal(verdictOracol(d), omisa ? 'nu' : 'da', `oracolul, c = ${c}, ρ = ${raza}`);
  }
});

test('felia 10.9↑g-11: pragul cu intrări n-are plafon, afară de freze egale (limita din ADR 0032, ca pe `main`)', () => {
  // Freze egale (Ø12), ρ = 3: pragul rămâne D + 1 = 13, fără intrări (limita; cu ele, 6 programe ale corpusului 2.6, cu o
  // singură freză, ar fi omis colțuri pe care `main` le taie). E e la (c − 35,7574)√2 − 6 de buclă: c = 49,9 → 14 (rămâne);
  // c = 48,4 → 11,88 (se omite).
  // Freza vecinei Ø3, ρ = 5: pragul 8,5 + 7,071 = 15,571, nu plafonul D + 1 = 13 al lui g-10: c ≥ 47,8287. c = 46,2 → 13,27
  // (se omite acum; pe g-10, păstrată, cu intrarea la −0,78 mm în crestătură); c = 47,9 → 15,67 (rămâne).
  // Freza vecinei mai groasă (gaura Ø3, E la (38,9393; 38,9393); vecina Ø12, ρ = 3): pragul 7,5 + 1 + 4,243 = 12,743; E e la
  // (c − 38,9393)√2 − 6 de buclă: c ≥ 52,1924. Pe g-10, min(P + ρ, D + 1) = 4 < P lăsa pragul 8,5: la c = 51,5 (11,76),
  // păstrată, cu intrarea la 2 mm în crestătură; acum se omite; c = 52,3 → 12,90 (rămâne).
  const cazuri = [[49.9, 12, 12, 3, false], [48.4, 12, 12, 3, true], [46.2, 12, 3, 5, true], [47.9, 12, 3, 5, false],
    [51.5, 3, 12, 3, true], [52.3, 3, 12, 3, false]] as const;
  for (const [c, dA, dC, raza, omisa] of cazuri) {
    const d = cuVecina(c, dA, dC, raza);
    assert.deepEqual(omise(d), omisa ? [colt(40, 40)] : [], `c = ${c}, Ø${dA} / Ø${dC}, ρ = ${raza}`);
    assert.equal(verdictOracol(d), omisa ? 'nu' : 'da', `oracolul, c = ${c}, Ø${dA} / Ø${dC}, ρ = ${raza}`);
  }
});

test('felia 10.9↑g-10: incrustația dreaptă din două contururi: locașul e al grupului (închiderea le unește spre crestătură)', () => {
  // A, gaura Ø3, cu V = (40; 40). P = [30,5; 40,5] × [41,5; 51,5] și Q = [41,5; 51,5] × [30,5; 40,5], o singură incrustație cu
  // dopul Ø8 (ρ = 3,9): închiderea umple colțul intrând dintre latura de jos a lui P și cea din stânga a lui Q (care s-ar
  // întâlni în (41,5; 41,5)) cu un arc de rază 3,9; el iese spre V la (41,5 − 3,9 + 3,9/√2), deci la 0,506 mm de V. Fiecare
  // contur singur e convex: cel mai apropiat colț al lor e la √(0,5² + 1,5²) = 1,58 de V.
  const P = dreptunghi('p', 10, 10, 30.5, 41.5), Q = dreptunghi('q', 10, 10, 41.5, 30.5);
  const inc = (noduri: string[], c = 0.1): Liber => op({
    id: 'C', tip: 'buzunar', noduri, latura: 'interior', adancime: 6, pas: 3, pasLateral: 1.2, scula: { numar: 2, nume: 'freza plata', diametru: 3 },
    incrustatie: {
      fel: 'drept', jocLateral: c, dop: 'ridicat', sprijin: 'fund', joc: 0.5, fierastrau: 2, margine: 5,
      frezeDop: [{ scula: { numar: 3, nume: 'freza plata', diametru: 8 }, pasLateral: 3.2 }],
    },
  });
  assert.deepEqual(omise(document([dreptunghi('a', 30, 30, 10, 10), P, Q], [gaura(3), inc(['p', 'q'])])), [colt(40, 40)], 'grupul');
  // Control: fiecare în operația ei, cu alt joc lateral (altfel aceleași valori le fac un grup, ADR 0171), nu se unesc.
  const separat = document([dreptunghi('a', 30, 30, 10, 10), P, Q], [gaura(3), inc(['p']), { ...inc(['q'], 0.15), id: 'D' }]);
  assert.deepEqual(omise(separat), [], 'separat');
});
