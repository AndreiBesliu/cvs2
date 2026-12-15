/**
 * Finisarea paralelă a reliefului (felia 18.1↑c-2, ADR 0310 §4–§6, ADR 0312), judecată de oracolul 3D independent
 * (`test/oracles/relief3d.ts`): pe calotă, pe pană, pe un relief cu un perete subțire de o celulă și pe valuri, cu bila, plata
 * și V-ul, aliniat și la un unghi, cu marginea „perete” și „trece”, rotit, oglindit și scalat, două reliefuri suprapuse:
 * - invarianta 4: pe fiecare segment al traseului (16 sub-eșantioane), vârful nu coboară sub CL-ul exact al modelului (cu fața
 *   plăcii în afara dreptunghiului, la „perete”); nici sub podea;
 * - pasul pe trecere, pe material (simulatorul de material al oracolului): nicio mutare nu intră mai adânc decât pasul, iar
 *   nicio rapidă nu atinge lemnul;
 * - creasta pe un plan, măsurată de simulatorul independent: cât spune formula pe hârtie, R − √(R² − (s/2)²);
 * - trecerile: ⌈adâncimea / pas⌉.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { degrosareRelief, finisareRelief, type FrezaFinisare, type ParametriFinisare, type ReliefCam } from '../../src/cam/reliefFinisare.ts';
import { desfaMiscari } from '../../src/ir/blocuri.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import {
  clExact, clPlan, creastaPlan, creastaSimulata, IndexO, judecaTraseul, materialO, suprafataBila, triunghiuriModel, type FrezaO, type PasO, type PunctO,
} from '../oracles/relief3d.ts';

import { grila, judeca, pasi, rama, relief, rot, T, Z_SIGUR } from './ajutor-relief-finisare.ts';

const bila = (raza: number): FrezaFinisare => ({ fel: 'bila', raza });

test('calota cu bila Ø6, aliniat la 0°, peretele rămâne: fără scobituri, pasul pe material, trecerile', () => {
  const c = 0.5, n = 40, Rs = 8;
  const v = grila(n, n, c, (x, y) => { const d2 = (x - 10) ** 2 + (y - 10) ** 2; return d2 < Rs * Rs ? Math.sqrt(Rs * Rs - d2) : 0; });
  const r = relief(v, n, n, c, T(30, 40), -Rs);
  const j = judeca({ nume: 'calota', reliefuri: [r], freza: bila(3), pasLateral: 1, pas: 3, adancime: 20 });
  // Trecerile urmează cel mai adânc CL (bila nu ajunge în colțuri lângă calotă): ⌈adâncimea traseului / pas⌉.
  const jos = -Math.min(...j.pasi.map((p) => p.z));
  assert.ok(jos > 3 && jos < 8, `cel mai jos: ${jos}`);
  assert.equal(j.treceri, Math.ceil(jos / 3 - 1e-9));
});

test('pana 0 → 5 mm, la 30°, cu freza trecând de margine, cu bila, plata și V90', () => {
  const c = 0.5, nx = 40, ny = 30;
  const v = grila(nx, ny, c, (x) => (x / 20) * 5);
  for (const freza of [bila(2), { fel: 'plata', raza: 1.5 } as const, { fel: 'v', raza: 3, unghi: 90, varf: 0 } as const]) {
    judeca({ nume: `pana ${freza.fel}`, reliefuri: [relief(v, nx, ny, c, T(10, 10), -5)], freza, unghi: 30, margine: 'trece', pasLateral: 1, pas: 2, adancime: 8 });
  }
});

test('un perete subțire de o celulă (ADR 0310 §11: eșantionul în nod sapă aici) și valuri, rotite, oglindite', () => {
  const c = 0.5, nx = 30, ny = 30;
  const perete = grila(nx, ny, c, (x) => (Math.abs(x - 7.75) < 0.01 ? 6 : 1));
  judeca({ nume: 'perete subțire', reliefuri: [relief(perete, nx, ny, c, rot(25, 20, 5), -6)], freza: bila(1.5), unghi: 90, pasLateral: 0.5, pas: 2.5, adancime: 10 });
  judeca({ nume: 'perete subțire, plata', reliefuri: [relief(perete, nx, ny, c, rot(25, 20, 5, true), -6)], freza: { fel: 'plata', raza: 1 }, unghi: 0, pasLateral: 1, pas: 2.5, adancime: 10 });
  const valuri = grila(nx, ny, c, (x, y) => 2 + Math.sin(x * 1.3) * Math.cos(y * 0.9) + 0.5 * Math.sin(x * 3.1 + y * 2.3));
  judeca({ nume: 'valuri', reliefuri: [relief(valuri, nx, ny, c, rot(-40, 15, 12), -3.6)], freza: { fel: 'v', raza: 2, unghi: 60, varf: 0.2 }, unghi: 70, nealiniat: true, pasLateral: 0.4, pas: 1.5, adancime: 10 });
});

test('podeaua oprește finisarea; scalarea uniformă (celula în lume); planul zero sub față lasă relieful deasupra tăiat la față', () => {
  const c = 0.25, n = 40;
  const v = grila(n, n, c, (x, y) => 4 - Math.hypot(x - 5, y - 5));
  // Podeaua la 2 mm: tot ce e mai jos rămâne la −2.
  const j = judeca({ nume: 'podea', reliefuri: [relief(v, n, n, c * 1.5, T(0, 0), -4)], freza: bila(1), pasLateral: 0.5, pas: 1, adancime: 2 });
  assert.equal(Math.min(...j.pasi.map((p) => p.z)), -2);
  // Relieful ridicat cu 1 mm peste față (planul zero la 3 mm, vârful la +1): nimic nu se taie deasupra feței, iar avertismentul o spune.
  const o = finisareRelief({
    reliefuri: [relief(v, n, n, c, T(0, 0), -3)], freza: bila(1), unghi: 0, nealiniat: false, margine: 'perete',
    pasLateral: 0.5, pas: 1, adancime: 10, zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
  });
  assert.ok(o.ok && o.avertismente.some((a) => /deasupra feței/.test(a)));
});

// Cu marginea „trece”: modelul exact e chiar cele două reliefuri (cu „perete”, fața plăcii ar fi în afara reuniunii lor, pe care
// rama unui relief n-o spune; peretele e probat pe reliefurile singure).
test('două reliefuri suprapuse: fiecare cu liniile lui, nicio scobitură în celălalt („păstrează înalt”)', () => {
  const c = 0.5, n = 24;
  const a = grila(n, n, c, (x, y) => 3 + Math.sin(x) * Math.sin(y));
  const b = grila(n, n, c, (x) => 1 + x / 6);
  judeca({
    nume: 'suprapuse', reliefuri: [relief(a, n, n, c, T(0, 0), -4.2), relief(b, n, n, c, rot(35, 6, -2), -4.2)],
    freza: bila(1.5), margine: 'trece', pasLateral: 0.6, pas: 2, adancime: 12,
  });
});

test('creasta pe un plan, cu bila: cât spune formula pe hârtie, R − √(R² − (s/2)²)', () => {
  const c = 0.5, n = 60;
  for (const [R, s] of [[3, 1], [3, 1.5], [1.5, 0.5]] as const) {
    const v = grila(n, n, c, () => 2);
    const r = relief(v, n, n, c, T(0, 0), -4);
    const o = finisareRelief({
      reliefuri: [r], freza: bila(R), unghi: 0, nealiniat: false, margine: 'trece', pasLateral: s, pas: 10, adancime: 10,
      zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
    });
    assert.ok(o.ok);
    // Trecerile de tăiere, ca liste de puncte; creasta în mijlocul reliefului, departe de capete.
    const treceri: PunctO[][] = [];
    let cur: PunctO[] = [];
    let x = 0, y = 0, z = Z_SIGUR;
    for (const m of desfaMiscari(o.miscari)) {
      if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
      x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
      if (m.tip === 'rapida' || Math.abs(z + 2) > 1e-9) { if (cur.length > 1) treceri.push(cur); cur = []; continue; }
      cur.push({ x, y, z });
    }
    if (cur.length > 1) treceri.push(cur);
    const puncte: Array<readonly [number, number]> = [];
    for (let q = 0; q <= 300; q++) puncte.push([15 + (q % 3) * 0.37, 12 + (q * 6) / 300]);
    const masurata = creastaSimulata(treceri, R, puncte, () => -2, 0.02);
    const hartie = creastaPlan(R, o.pasLateral);
    assert.ok(Math.abs(masurata - hartie) < 2e-3, `R ${R}, s ${s}: creasta ${masurata}, pe hârtie ${hartie}`);
  }
});

test('refuzurile: pasul lateral peste diametru, unghiul în afară, fără relief', () => {
  const r = relief(grila(4, 4, 1, () => 0), 4, 4, 1, T(0, 0), -1);
  const baza: ParametriFinisare = {
    reliefuri: [r], freza: bila(1), unghi: 0, nealiniat: false, margine: 'perete', pasLateral: 0.5, pas: 1, adancime: 5,
    zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
  };
  const motiv = (o: Partial<ParametriFinisare>): string => { const x = finisareRelief({ ...baza, ...o }); return x.ok ? '' : x.motiv; };
  assert.match(motiv({ pasLateral: 2.01 }), /pasul lateral/);
  assert.match(motiv({ unghi: 180 }), /unghiul/);
  assert.match(motiv({ reliefuri: [] }), /niciun relief/);
  assert.equal(motiv({}), '');
});

test('celula fină (sub 1/16 mm: câmpul pe cele 9 puncte, fără diviziune): un perete subțire și valuri, fără scobituri', () => {
  const c = 0.05, n = 80;
  const perete = grila(n, n, c, (x) => (Math.abs(x - 2.025) < 0.001 ? 1.5 : 0.2));
  judeca({ nume: 'perete fin', reliefuri: [relief(perete, n, n, c, rot(15, 3, 4), -1.5)], freza: bila(0.5), unghi: 90, pasLateral: 0.1, pas: 1, adancime: 4 });
  const valuri = grila(n, n, c, (x, y) => 1 + 0.4 * Math.sin(x * 4) * Math.cos(y * 3));
  judeca({ nume: 'valuri fine', reliefuri: [relief(valuri, n, n, c, T(1, 1), -1.4)], freza: { fel: 'plata', raza: 0.4 }, unghi: 0, pasLateral: 0.2, pas: 1, adancime: 4 });
});

test('surplusul pe o pantă de 30°: cel mult (1,5–2) · celula de calcul · tan(pantă) (s5 §2), fără scobitură', () => {
  // Pe o pantă de 30°, cu celula reliefului de 0,5 mm (de calcul, 1/16 mm), departe de margini.
  const c = 0.5, n = 40, g = Math.tan(Math.PI / 6);
  const v = grila(n, n, c, (x) => g * x);
  const r = relief(v, n, n, c, T(0, 0), -g * 20);
  const o = finisareRelief({
    reliefuri: [r], freza: bila(2), unghi: 0, nealiniat: false, margine: 'trece', pasLateral: 0.5, pas: 100, adancime: 30,
    zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
  });
  assert.ok(o.ok);
  let max = 0, min = Infinity;
  for (const m of desfaMiscari(o.miscari)) {
    if (m.tip !== 'taiere' || m.la.X === undefined || m.la.Y === undefined || m.la.Z === undefined) continue;
    const x = m.la.X, y = m.la.Y;
    if (x < 3 || x > 17 || y < 3 || y > 17) continue;
    const d = m.la.Z - clPlan({ fel: 'bila', R: 2 }, g, 0, -g * 20, x, y);
    max = Math.max(max, d); min = Math.min(min, d);
  }
  assert.ok(min >= -1e-9, `scobitură: ${min}`);
  assert.ok(max <= 2 * 0.0625 * g + 1e-6, `surplusul ${max} trece de 2 · h · tan 30° = ${2 * 0.0625 * g}`);
  // Și ce rămâne după finisare: suprafața lăsată de bilă (simulatorul independent, peste mutările de tăiere), cu fața plăcii
  // (Z = 0) acolo unde bila n-a trecut. Un traseu ridicat peste lemn n-ar mai tăia, iar măsura de mai sus nu l-ar vedea.
  const treceri: PunctO[][] = [];
  let cur: PunctO[] = [];
  let px = 0, py = 0, pz = Z_SIGUR;
  for (const m of desfaMiscari(o.miscari)) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    px = m.la.X ?? px; py = m.la.Y ?? py; pz = m.la.Z ?? pz;
    if (m.tip === 'rapida') { if (cur.length > 1) treceri.push(cur); cur = [{ x: px, y: py, z: pz }]; continue; }
    cur.push({ x: px, y: py, z: pz });
  }
  if (cur.length > 1) treceri.push(cur);
  let ramas = 0;
  for (let q = 0; q < 120; q++) {
    const x = 4 + (q % 12) * 1.1, y = 4 + Math.floor(q / 12) * 1.3;
    ramas = Math.max(ramas, Math.min(0, suprafataBila(treceri, 2, x, y, 0.02)) - (g * x - g * 20));
  }
  // Creasta dintre linii pe panta de-a lungul lor: (R − √(R² − (s/2)²)) / cos 30°; plus surplusul și eșantionarea.
  const limita = creastaPlan(2, 0.5) / Math.cos(Math.PI / 6) + 2 * 0.0625 * g + 0.01;
  assert.ok(ramas <= limita, `rămâne ${ramas} mm deasupra pantei (cel mult ${limita})`);
});

test('creasta la 30° (liniile la cel mult pasul cerut): cel mult cât formula cu pasul cerut', () => {
  const c = 0.5, n = 60, R = 3, s = 1;
  const r = relief(grila(n, n, c, () => 2), n, n, c, T(0, 0), -4);
  const o = finisareRelief({
    reliefuri: [r], freza: bila(R), unghi: 30, nealiniat: false, margine: 'trece', pasLateral: s, pas: 10, adancime: 10,
    zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
  });
  assert.ok(o.ok);
  assert.ok(o.pasLateral <= s + 1e-12 && o.pasLateral > 0.9 * s, `pasul folosit ${o.pasLateral}`);
  const treceri: PunctO[][] = [];
  let cur: PunctO[] = [], x = 0, y = 0, z = Z_SIGUR;
  for (const m of desfaMiscari(o.miscari)) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (m.tip === 'rapida' || Math.abs(z + 2) > 1e-9) { if (cur.length > 1) treceri.push(cur); cur = []; continue; }
    cur.push({ x, y, z });
  }
  if (cur.length > 1) treceri.push(cur);
  const puncte: Array<readonly [number, number]> = [];
  for (let q = 0; q <= 400; q++) puncte.push([12 + (q % 7) * 0.31, 10 + (q * 8) / 400]);
  const m = creastaSimulata(treceri, R, puncte, () => -2, 0.02);
  assert.ok(m <= creastaPlan(R, s) + 2e-4, `creasta ${m}, pe hârtie cel mult ${creastaPlan(R, s)}`);
  assert.ok(m >= creastaPlan(R, o.pasLateral) - 2e-3, `creasta ${m}, sub cea a pasului folosit ${creastaPlan(R, o.pasLateral)}`);
});

/** Trecerile de tăiere la cota `zt` (fără rapide), ca liste de puncte. */
function treceriLa(miscari: readonly Miscare[], zt: number): PunctO[][] {
  const treceri: PunctO[][] = [];
  let cur: PunctO[] = [], x = 0, y = 0, z = Z_SIGUR;
  for (const m of desfaMiscari(miscari)) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (m.tip === 'rapida' || Math.abs(z - zt) > 1e-9) { if (cur.length > 1) treceri.push(cur); cur = []; continue; }
    cur.push({ x, y, z });
  }
  if (cur.length > 1) treceri.push(cur);
  return treceri;
}

test('liniile aliniate (felia 18.1↑d-3): pasul lateral se rotunjește în jos la celule întregi, deci creasta măsurată nu trece de cea cerută', () => {
  // Celula 0,5: 1,3 → 2 celule (1,0; la cel mai apropiat număr ar fi fost 3, adică 1,5, cu creasta peste cea cerută), 1,7 → 3
  // celule (1,5), 1,5 → exact 3 celule, fără avertisment; sub o celulă (0,3), o celulă: alt pas aliniat nu există, iar
  // avertismentul spune că s-a mărit.
  const c = 0.5, n = 60, R = 3;
  const r = relief(grila(n, n, c, () => 2), n, n, c, T(0, 0), -4);
  for (const [s, celule, nota] of [[1.3, 2, /rotunjit în jos la 2 celule ale reliefului: 1 mm/], [1.7, 3, /rotunjit în jos la 3 celule ale reliefului: 1\.5 mm/],
    [1.5, 3, null], [0.3, 1, /mărit la o celulă a reliefului: 0\.5 mm/]] as const) {
    for (const unghi of [0, 90] as const) {
      const o = finisareRelief({
        reliefuri: [r], freza: bila(R), unghi, nealiniat: false, margine: 'trece', pasLateral: s, pas: 10, adancime: 10,
        zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
      });
      assert.ok(o.ok);
      assert.equal(o.pasLateral, celule * c, `s ${s}, ${unghi}°: pasul folosit ${o.pasLateral}`);
      const av = o.avertismente.filter((x) => x.startsWith('pasul lateral'));
      if (nota === null) assert.deepEqual(av, [], `s ${s}: ${av.join('; ')}`);
      else assert.ok(av.length === 1 && nota.test(av[0]!), `s ${s}: ${av.join('; ')}`);
      const puncte: Array<readonly [number, number]> = [];
      for (let q = 0; q <= 300; q++) {
        const a = 12 + (q * 6) / 300, b = 15 + (q % 3) * 0.37;
        puncte.push(unghi === 0 ? [b, a] : [a, b]);
      }
      const m = creastaSimulata(treceriLa(o.miscari, -2), R, puncte, () => -2, 0.02);
      // Creasta măsurată: cea a pasului folosit; de la o celulă în sus, cel mult cea a pasului cerut.
      assert.ok(Math.abs(m - creastaPlan(R, o.pasLateral)) < 2e-3, `s ${s}, ${unghi}°: creasta ${m}, a pasului folosit ${creastaPlan(R, o.pasLateral)}`);
      if (s >= c) assert.ok(m <= creastaPlan(R, s) + 2e-4, `s ${s}, ${unghi}°: creasta ${m}, peste cea cerută ${creastaPlan(R, s)}`);
    }
  }
});

test('liniile aliniate: o celulă mai mare decât diametrul frezei se refuză (ar lăsa dungi); rotunjit în sus, pasul ar fi trecut de diametru', () => {
  // Celula 2: bila Ø1 (pasul cerut 0,5) ar trece pe linii la 2 mm, cu dungi netăiate între ele: refuzul, la finisare și la
  // degroșare, și la 90°. Nealiniat sau la 30°, merge. Bila Ø3 cu pasul 3 (1,5 celule): rotunjit în jos, o celulă (2 mm);
  // la cel mai apropiat număr ar fi fost 2 celule, adică 4 mm, peste diametru.
  const c = 2, n = 12;
  const r = relief(grila(n, n, c, () => 1), n, n, c, T(0, 0), -2);
  const fin = (o: Partial<ParametriFinisare>) => finisareRelief({
    reliefuri: [r], freza: bila(0.5), unghi: 0, nealiniat: false, margine: 'trece', pasLateral: 0.5, pas: 10, adancime: 10,
    zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300, ...o,
  });
  for (const unghi of [0, 90] as const) {
    const x = fin({ unghi });
    assert.ok(!x.ok && /celula reliefului \(2 mm\) e mai mare decât diametrul frezei \(1 mm\)/.test(x.motiv), x.ok ? 'trecut' : x.motiv);
  }
  assert.ok(fin({ nealiniat: true }).ok);
  assert.ok(fin({ unghi: 30 }).ok);
  const d = degrosareRelief({ reliefuri: [r], raza: 0.5, adaos: 0.2, unghi: 0, margine: 'trece', pasLateral: 0.8, pas: 2, adancime: 10, zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300 });
  assert.ok(!d.ok && /celula reliefului \(2 mm\)/.test(d.motiv), d.ok ? 'trecut' : d.motiv);
  const mare = fin({ freza: bila(1.5), pasLateral: 3 });
  assert.ok(mare.ok);
  assert.equal(mare.pasLateral, 2);
});

test('liniile aliniate: un pas cerut care e, pe hârtie, un număr întreg de celule, dar nu în virgulă mobilă (0,3 / 0,1), rămâne întreg', () => {
  const c = 0.1, n = 100;
  const r = relief(grila(n, n, c, () => 1), n, n, c, T(0, 0), -2);
  for (const [s, k] of [[0.3, 3], [0.7, 7], [0.6, 6], [1.1, 11]] as const) {
    const o = finisareRelief({
      reliefuri: [r], freza: bila(1), unghi: 0, nealiniat: false, margine: 'trece', pasLateral: s, pas: 10, adancime: 10,
      zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
    });
    assert.ok(o.ok);
    assert.ok(Math.abs(o.pasLateral - k * c) < 1e-12, `s ${s}: ${o.pasLateral}, nu ${k} celule`);
    assert.deepEqual(o.avertismente.filter((x) => x.startsWith('pasul lateral')), [], `s ${s}`);
  }
});

/** Un relief aspru: valori pseudoaleatoare, deterministe, între 0 și `a`. */
function aspru(n: number, a: number, samanta: number): Float64Array {
  const v = new Float64Array(n * n);
  let s = samanta;
  for (let k = 0; k < v.length; k++) {
    s = (s * 48271) % 2147483647;
    v[k] = (s / 2147483647) * a;
  }
  return v;
}

test('relieful aspru, cu V-ul, la celula fină (câmpul pe 9 puncte), cu liniile nealiniate la 33°', () => {
  // Pante sub cot(θ/2) / 2: aici maximul unei celule poate sta pe latura ei sau în colț, nu în centrul unei vecine. Liniile
  // nealiniate: pe cele aliniate, fiecare segment trece prin celulele vecine, iar câmpul lor ascunde un maxim uitat (diagonala
  // fixă și V-ul cu vârf plat le prind valurile de mai sus).
  const c = 0.05, n = 40, v = aspru(n, 0.6 * c, 11);
  let max = 0;
  for (const x of v) max = Math.max(max, x);
  judeca({
    nume: 'aspru, V90 la 33°', reliefuri: [relief(v, n, n, c, T(1, 1), -max)], freza: { fel: 'v', raza: 0.4, unghi: 90, varf: 0 },
    unghi: 33, nealiniat: true, margine: 'trece', pasLateral: 0.7 * c, pas: 1, adancime: 2,
  });
});
