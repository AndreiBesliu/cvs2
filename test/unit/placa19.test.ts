/**
 * Placa Reliefului 2 (placa 19; `docs/etape/placa-19.md`, felia 19.1↑k, ADR 0325 §1, §4, §7): relieful din forme (cupola,
 * rotunjitul, planul înclinat) pe hârtie, numerele panoului (aria, volumul, lemnul scos) pe hârtie, apoi fiecare cotă a fișei și
 * volumul celor două piese, prezise de oracolul independent al simulării (`test/oracles/simulare.ts`) pe exportul de acum.
 *
 * Pe hârtie (planul zero la 6 sub față, vârful cupolei la 6):
 * - cupola, o jumătate de elipsoid cu semiaxele 10, 10 și 6: aria proiectată π · 10², volumul (2/3) · π · 10² · 6;
 * - rotunjitul, dreptunghiul 18 × 24 cu raza 3 și înălțimea 5: platoul 5 · 12 · 18, iar marginea, pe distanța d la contur,
 *   cu lungimea liniei de nivel P(d) = 2 · (18 + 24) − 8 · d: ∫₀³ (5 / 3) · √(9 − (3 − d)²) · P(d) dd = (5 / 3) · (135π + 72);
 * - planul înclinat, 16 × 24, de la 0 la 4: 4 / 2 · 16 · 24;
 * - lemnul scos: 6 · 72 · 40 minus volumul piesei.
 * Piesa tăiată are mai mult lemn decât modelul: bila nu ajunge la piciorul pereților verticali (cupola și rotunjitul încep
 * vertical, iar planul se termină cu un perete de 4), unde lasă un racord de ~r² · (1 − π / 4) pe unitatea de lungime, plus creasta
 * finisării. Oracolul spune cât, iar cântarul (m_B − m_A, cu densitatea din martor) îl compară.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { masuraRelief } from '../../src/relief/masura.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';
import { clExact, coborariRepeziO, IndexO, materialSecventaO, pasiDinGcodeO, triunghiuriModel } from '../oracles/relief3d.ts';
import './limbi.ts';
import { documentPlaca19, fisierePlaca19, FOAIA, inaltime, MARTOR, MARTOR_C, PLAN_ZERO, RELIEF } from '../placi/placa-19/genereaza.ts';

const [T1, T2, T3] = (await fisierePlaca19()).map((f) => f.text) as [string, string, string];
const { compus, acoperire } = await documentPlaca19();
const NX = Math.round(RELIEF.latime / RELIEF.celula), NY = Math.round(RELIEF.inaltime / RELIEF.celula);
const PLATA: SculaOracol = { tip: 'plata', diametru: 6 };
const BILA: SculaOracol = { tip: 'bila', diametru: 6 };
const R = 3, A = 0.5;
/** Modelul în coordonatele foii: Z sub fața plăcii (planul zero la −6). */
const model = (x: number, y: number): number => inaltime(x - RELIEF.x, y - RELIEF.y) - PLAN_ZERO;

/** Lemnul după fiecare fișier, pe o fereastră: după T1, după T1 + T2 și după toate trei (minimul lor). */
function fereastra(x0: number, y0: number, latime: number, inaltimeF: number, c: number, div = 4) {
  const g: GrilaOracol = { x0, y0, latime, inaltime: inaltimeF, celula: c };
  const t1 = judeca(T1, g, PLATA, { div }), t2 = judeca(T2, g, BILA, { div }), t3 = judeca(T3, g, PLATA, { div });
  const fin = t1.z.map((v, i) => Math.min(v, t2.z[i]!)), tot = fin.map((v, i) => Math.min(v, t3.z[i]!));
  const la = (x: number, y: number): number => Math.floor((y - y0) / c) * t1.nx + Math.floor((x - x0) / c);
  return { g, t1, fin, tot, la };
}

const VOLUM_PE_HARTIE = (2 / 3) * Math.PI * 100 * 6 + 5 * 12 * 18 + (5 / 3) * (135 * Math.PI + 72) + (4 / 2) * 16 * 24;

test('straturile din formă și planul înclinat, decodate și compuse, sunt relieful de pe hârtie în centrul fiecărei celule', () => {
  let max = 0, unde = '';
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const d = Math.abs(compus[j * NX + i]! - inaltime((i + 0.5) * RELIEF.celula, (j + 0.5) * RELIEF.celula));
      if (d > max) { max = d; unde = `${i}, ${j}`; }
    }
  }
  // Dalele țin înălțimile pe 16 biți, cu scara pe dală: cel mult 6 / 65 535 / 2 ≈ 5 · 10⁻⁵ mm.
  assert.ok(max < 1e-4, `cea mai mare abatere: ${max}, la ${unde}`);
});

test('numerele panoului pe hârtie: aria proiectată, volumul piesei (3 931,5) și lemnul scos, cu planul zero la 6', () => {
  const m = masuraRelief(compus, NX, NY, RELIEF.celula, acoperire, PLAN_ZERO);
  const proiectie = Math.PI * 100 + 18 * 24 + 16 * 24;
  // Marginile formelor taie celule: aria cel mult cât fâșia de lățime c de pe contururi, volumul cu mult mai aproape.
  assert.ok(Math.abs(m.ariaProiectata - proiectie) < (2 * Math.PI * 10 + 84 + 80) * RELIEF.celula, `aria: ${m.ariaProiectata} față de ${proiectie}`);
  assert.ok(Math.abs(VOLUM_PE_HARTIE - 3931.50) < 0.01, String(VOLUM_PE_HARTIE));
  assert.ok(Math.abs(m.volumPiesa - VOLUM_PE_HARTIE) < 0.002 * VOLUM_PE_HARTIE, `volumul: ${m.volumPiesa} față de ${VOLUM_PE_HARTIE}`);
  assert.ok(Math.abs(m.lemnScos - (PLAN_ZERO * RELIEF.latime * RELIEF.inaltime - m.volumPiesa)) < 1e-6);
  assert.equal(m.taiatLaFata, false);
});

/**
 * Punctele măsurate: numele, locul, înălțimea pe hârtie, panta locului (|dz / dr|) și, unde degroșarea lasă adaosul curat
 * deasupra (pe plat), cât. Câmpul conservativ (ADR 0310 §4) e maximul modelului pe celula de 0,25: pe o pantă, finisarea
 * stă cel mult cu jumătate de celulă × panta deasupra modelului (la 1,5 de marginea rotunjitului, panta e 0,96: ~0,12 mm).
 */
const PUNCTE = [
  ['planul zero', 24, 34, 0, 0, A],
  ['platoul rotunjitului', 57, 50, 5, 0, A],
  ['rotunjitul, la 1,5 de margine', 49.5, 50, (5 / 3) * Math.sqrt(9 - 1.5 ** 2), (5 / 3) * (1.5 / Math.sqrt(9 - 1.5 ** 2)), null],
  ['cupola, la 5 de centru', 39.125, 50.125, 6 * Math.sqrt(0.75), (6 * 5) / (100 * Math.sqrt(0.75)), null],
] as const;
for (const [nume, x, y, h, panta, dupaT1] of PUNCTE) {
  const sus = (RELIEF.celula / 2) * panta + 0.03;
  test(`${nume} (${x}, ${y}): după T2 la ${(PLAN_ZERO - h).toFixed(2)} sub față, cel mult ${sus.toFixed(2)} deasupra${dupaT1 === null ? '' : `; după T1, cu adaosul ${dupaT1} deasupra`}`, () => {
    const f = fereastra(x - 1, y - 1, 2, 2, 0.05);
    const k = f.la(x, y), z = model(x, y);
    if (dupaT1 !== null) assert.ok(Math.abs(f.t1.z[k]! - (z + dupaT1)) < 0.005, `după T1: ${f.t1.z[k]} față de ${z + dupaT1}`);
    assert.ok(f.fin[k]! - z > -0.005 && f.fin[k]! - z < sus, `după T2: ${f.fin[k]} față de ${z}`);
  });
}

test('planul înclinat, la mijloc (80, 50): după T2 la 4,00 sub față; vârful cupolei rămâne la față', () => {
  const p = fereastra(79, 49, 2, 2, 0.05), k = p.la(80, 50);
  assert.ok(Math.abs(p.fin[k]! - model(80, 50)) < 0.05 && Math.abs(model(80, 50) + 4) < 1e-9, `planul: ${p.fin[k]}`);
  const v = fereastra(33.5, 49.5, 1.25, 1.25, 0.05);
  let max = -Infinity;
  for (const z of v.fin) max = Math.max(max, z);
  assert.ok(max > -0.01 && max <= 0, `vârful cupolei: ${max}`);
});

test('volumul pieselor: martorii au exact 72 × 40 × 12 (A) și × 17 (C); relieful tăiat are cu 10–13 % mai mult lemn decât modelul', () => {
  const c = 0.25;
  const vol = (x0: number, y0: number): { readonly v: number; readonly min: number; readonly max: number } => {
    const f = fereastra(x0, y0, RELIEF.latime, RELIEF.inaltime, c, 2);
    let v = 0, min = Infinity, max = -Infinity;
    for (const z of f.tot) { v += (FOAIA.grosime + z) * c * c; min = Math.min(min, z); max = Math.max(max, z); }
    return { v, min, max };
  };
  const b = vol(RELIEF.x, RELIEF.y), a = vol(MARTOR.x, MARTOR.y), c3 = vol(MARTOR_C.x, MARTOR_C.y);
  // Martorii: goliți plat (la 6, la 1) pe toată fața (buzunarul iese cu 3 peste ea), deci plăci de 12 și 17; decuparea nu intră
  // în ei. C − A e stratul dintre 1 și 6 mm sub față, cel în care stă relieful: densitatea lui, din cântar.
  // Pe hârtie: A = 72 · 40 · 12 = 34 560, C − A = 72 · 40 · 5 = 14 400 (scrise, nu luate din generator).
  assert.deepEqual([a.min, a.max, c3.min, c3.max], [-6, -6, -1, -1]);
  assert.ok(Math.abs(a.v - 34560) < 1e-6, `martorul A: ${a.v}`);
  assert.ok(Math.abs(c3.v - a.v - 14400) < 1e-6, `C − A: ${c3.v - a.v}`);
  // Piesa B: nimic sub planul zero, nimic peste față; relieful tăiat (B − A) față de volumul modelului din panou.
  assert.ok(b.min >= -PLAN_ZERO - 1e-9 && b.max <= 0, `B: ${b.min} … ${b.max}`);
  const m = masuraRelief(compus, NX, NY, RELIEF.celula, acoperire, PLAN_ZERO), taiat = b.v - a.v;
  assert.ok(taiat > m.volumPiesa * 1.10 && taiat < m.volumPiesa * 1.13, `relieful tăiat: ${taiat} față de modelul ${m.volumPiesa}`);
  // Valoarea fișei: 4 402,7 mm³ (la 0,25 mm; la 0,1 mm, 4 401,9).
  assert.ok(Math.abs(taiat - 4402.7) < 0.5, `relieful tăiat: ${taiat}`);
});

test('în jurul reliefului, cu marginea „trece”: după T1 și T2, la planul zero până la colțuri, nicăieri mai jos (podeaua la 6)', () => {
  // Fereastra: relieful cu 6 mm în plus pe fiecare parte (cât ajunge bila, ieșită cu raza ei). La colțuri, freza nu mai stă
  // deasupra reliefului: cu podeaua cât foaia, ar coborî prin foaie; cu podeaua cât planul zero, rămâne pe el.
  const f = fereastra(RELIEF.x - 6, RELIEF.y - 6, RELIEF.latime + 12, RELIEF.inaltime + 12, 0.25, 2);
  let min = Infinity, unde = '';
  for (let k = 0; k < f.fin.length; k++) if (f.fin[k]! < min) { min = f.fin[k]!; unde = `${k % f.t1.nx}, ${Math.floor(k / f.t1.nx)}`; }
  assert.ok(min >= -6 - 0.002, `cel mai jos: ${min}, la celula ${unde}`);
  // Colțul din stânga-jos, în afara dreptunghiului (la 2 mm pe fiecare axă): tăiat chiar la planul zero.
  const c = fereastra(17, 27, 2, 2, 0.05), k = c.la(18, 28);
  assert.ok(Math.abs(c.fin[k]! + 6) < 0.01, `colțul (18, 28): ${c.fin[k]}`);
});

test('nicăieri sub model, pe tot relieful (la 0,25 mm), după toate trei fișierele', () => {
  // Modelul exact (ADR 0310 §4): triunghiurile prin centrele celulelor, cu planul zero la −6, în locul lui pe foaie.
  const T = triunghiuriModel(Float64Array.from(compus, (v) => v - PLAN_ZERO), NX, NY, RELIEF.celula);
  for (let k = 0; k < T.length; k += 3) { T[k] = T[k]! + RELIEF.x; T[k + 1] = T[k + 1]! + RELIEF.y; }
  const ix = new IndexO(T, 2), punct = { fel: 'plata' as const, R: 1e-6 };
  const f = fereastra(RELIEF.x, RELIEF.y, RELIEF.latime, RELIEF.inaltime, 0.25, 2);
  const tol = Math.max(f.t1.marja, 0.002) + 1e-3;
  let sub = 0, unde: [number, number] | null = null, cel = Infinity;
  for (let k = 0; k < f.tot.length; k++) {
    const x = RELIEF.x + ((k % f.t1.nx) + 0.5) * 0.25, y = RELIEF.y + (Math.floor(k / f.t1.nx) + 0.5) * 0.25;
    const d = f.tot[k]! - clExact(ix, punct, x, y);
    cel = Math.min(cel, d);
    if (d < -tol) { sub++; unde ??= [x, y]; }
  }
  assert.equal(sub, 0, `sub model, prima la ${unde?.join(', ')} (cel mai jos: ${cel})`);
});

test('pasul pe material: T1 și T2 cel mult 3, al treilea fișier (golirea la 3, decuparea la 4,5) cel mult 4,5; nicio rapidă în lemn', () => {
  // Grila de judecată, deplasată cu 0,01 mm, ca la litofania plăcii 18: pe grila de 0,25 aliniată, coloanele de la y = 24,125
  // stau fix la raza bilei (3) de prima linie a finisării (y = 27,125), pe ecuatorul ei. Bila le atinge doar într-un punct, iar
  // oracolul le ia sau nu după rotunjirea fiecărei mutări (cu podeaua la 18 le prindea la o trecere, după ce le ratase la cele de
  // dinainte: 5,355 mm „tăiați” într-o coloană de lățime zero). Ramura frezei plate a oracolului are deja paza (1 µm înăuntru).
  const zona = { x0: 10.01, y0: 20.01, x1: 210.01, y1: 145.01 };
  const m = materialSecventaO([
    { pasi: pasiDinGcodeO(T1), f: { fel: 'plata', R } }, { pasi: pasiDinGcodeO(T2), f: { fel: 'bila', R } }, { pasi: pasiDinGcodeO(T3), f: { fel: 'plata', R } },
  ], zona, 0.25, 0, 0.05);
  for (const [k, b] of m.blocuri.entries()) {
    assert.ok(b.taiere <= (k < 2 ? 3 : 4.5) + 0.06, `fișierul ${k + 1}: ${b.taiere} în lemn, la ${b.unde?.x}, ${b.unde?.y}`);
    assert.equal(b.rapida, 0, `fișierul ${k + 1}: o rapidă în lemn`);
  }
});

test('coborârea: nicio mutare a celor trei fișiere nu coboară mai repede decât avansul de plonjare (300)', () => {
  for (const t of [T1, T2, T3]) assert.deepEqual(coborariRepeziO(pasiDinGcodeO(t), 300, 0.01, 0.001).slice(0, 3), []);
});

test('timpul fiecărui fișier, estimat pe GRBL 1.1h din fabrică: îl compară cronometrul (±10 %)', () => {
  const s = [T1, T2, T3].map((t) => { const e = estimeazaTimp(t, PROFIL_GRBL_11H); assert.ok(e.ok); return e.ok ? e.total.secunde : 0; });
  assert.ok(s.every((x) => x > 30), `${s}`);
});
