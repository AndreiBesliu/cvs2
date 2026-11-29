import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coltContur, intreLaturi, unghiColt } from '../../src/model/masuraUnghi.ts';
import { valoareCota } from '../../src/model/cote.ts';
import type { Contur, Segment } from '../../src/geom/conturBaza.ts';

/**
 * Unghiurile uneltei Măsoară (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑k), pure, cu valorile pe hârtie:
 * unghiul unui colț (între cele două laturi drepte care se întâlnesc în el) și ce se vede între două laturi pe care s-a dat
 * clic (unghiul dintre semidreptele care pleacă din încrucișarea dreptelor lor spre punctele apăsate, sau, la paralele,
 * distanța dintre ele).
 */

const aproape = (a: number, b: number, tol = 1e-9): void => { assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`); };
const P = (x: number, y: number): { x: number; y: number } => ({ x, y });
const L: Segment = { tip: 'L' };
/** Un contur din vârfuri, fiecare cu segmentul care pleacă din el (implicit o linie). */
const contur = (inchis: boolean, ...v: ReadonlyArray<readonly [number, number, Segment?]>): Contur => ({ inchis, varfuri: v.map(([x, y, sg]) => ({ p: { x, y }, s: sg ?? L })) });

test('unghiul unui colț: 90° la dreptunghi, 60° la triunghiul echilateral, 135° la octogon; laturile de lungime zero n-au unghi', () => {
  aproape(unghiColt(P(0, 10), P(0, 0), P(10, 0))!, 90);
  aproape(unghiColt(P(10, 0), P(0, 0), P(5, 5 * Math.sqrt(3)))!, 60);
  // Octogonul regulat: unghiul interior 135°.
  const o = (k: number): { x: number; y: number } => P(Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4));
  aproape(unghiColt(o(0), o(1), o(2))!, 135, 1e-9);
  // Trei puncte pe aceeași dreaptă: 180° (nu e un colț, dar e un unghi).
  aproape(unghiColt(P(-5, 0), P(0, 0), P(7, 0))!, 180);
  // Un colț concav (L-ul): între laturi sunt tot 90°.
  aproape(unghiColt(P(10, 5), P(5, 5), P(5, 10))!, 90);
  assert.equal(unghiColt(P(0, 0), P(0, 0), P(10, 0)), null);
  assert.equal(unghiColt(P(0, 10), P(0, 0), P(0, 0)), null);
});

/** Dreptunghiul 100 × 60 din (20, 20), închis, în sens trigonometric: vârfurile 0 (20,20), 1 (120,20), 2 (120,80), 3 (20,80). */
const DREPTUNGHI = contur(true, [20, 20], [120, 20], [120, 80], [20, 80]);

test('colțul unui contur: vecinii vârfului pe laturile drepte; la un contur închis, și primul vârf are doi vecini', () => {
  assert.deepEqual(coltContur(DREPTUNGHI, 0), { inainte: P(20, 80), varf: P(20, 20), dupa: P(120, 20), kInainte: 3, kDupa: 1 });
  assert.deepEqual(coltContur(DREPTUNGHI, 2), { inainte: P(120, 20), varf: P(120, 80), dupa: P(20, 80), kInainte: 1, kDupa: 3 });
  assert.equal(coltContur(DREPTUNGHI, 4), null);
  assert.equal(coltContur(DREPTUNGHI, -1), null);
});

test('colțul unui contur deschis: capetele n-au colț; un vârf lângă un arc sau o curbă n-are colț (laturile nu sunt drepte)', () => {
  const deschis = contur(false, [0, 0], [10, 0], [10, 10]);
  assert.equal(coltContur(deschis, 0), null);
  assert.equal(coltContur(deschis, 2), null);
  assert.deepEqual(coltContur(deschis, 1), { inainte: P(0, 0), varf: P(10, 0), dupa: P(10, 10), kInainte: 0, kDupa: 2 });
  // Un „D”: latura dreaptă, apoi un arc: niciun vârf nu are două laturi drepte.
  const d = contur(true, [0, 0], [0, 10, { tip: 'A', bulge: 1 }]);
  assert.equal(coltContur(d, 0), null);
  assert.equal(coltContur(d, 1), null);
  // Un arc cu bulge zero e o linie dreaptă.
  const plat = contur(true, [0, 0, { tip: 'A', bulge: 0 }], [10, 0], [10, 10]);
  assert.deepEqual(coltContur(plat, 1), { inainte: P(0, 0), varf: P(10, 0), dupa: P(10, 10), kInainte: 0, kDupa: 2 });
  // O cubică lângă vârf: fără colț.
  const curb = contur(true, [0, 0], [10, 0, { tip: 'C', c1: { x: 12, y: 3 }, c2: { x: 12, y: 7 } }], [10, 10]);
  assert.equal(coltContur(curb, 1), null);
  assert.equal(coltContur(curb, 2), null);
  assert.deepEqual(coltContur(curb, 0), { inainte: P(10, 10), varf: P(0, 0), dupa: P(10, 0), kInainte: 2, kDupa: 1 });
});

test('între două laturi care se întâlnesc: unghiul dintre semidreptele spre punctele apăsate; sectorul cotei îl măsoară pe același', () => {
  // Latura de jos a dreptunghiului (y = 20) și cea din stânga (x = 20): se întâlnesc în (20, 20), la 90°.
  const jos: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(20, 20), P(120, 20)];
  const stanga: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(20, 80), P(20, 20)];
  const r = intreLaturi(jos, P(70, 20), stanga, P(20, 50));
  assert.ok(r && r.fel === 'unghi');
  aproape(r.grade, 90);
  assert.deepEqual(r.varf, P(20, 20));
  // Cota de păstrat: cele patru capete, cu sectorul dintre punctele apăsate; valoarea ei e cea arătată.
  const puncte = [...jos, ...stanga];
  aproape(valoareCota({ id: 'c', fel: 'unghi', puncte: [], linie: r.linie }, puncte)!, 90);
  // Raza arcului: distanța de la vârf la mijlocul celor două puncte apăsate, (45, 35) − (20, 20).
  aproape(r.linie.d, Math.hypot(25, 15));
});

test('între două laturi oblice: 30° de partea punctelor apăsate, 150° de cealaltă parte a încrucișării', () => {
  // Dreapta y = 0 și dreapta la 30° prin origine. Latura a doua e desenată departe de vârf: (10·cos30, 10·sin30)–(20·cos30, 20·sin30).
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
  const a: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(5, 0), P(30, 0)];
  const b: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(10 * c, 10 * s), P(20 * c, 20 * s)];
  const ascutit = intreLaturi(a, P(20, 0), b, P(15 * c, 15 * s));
  assert.ok(ascutit && ascutit.fel === 'unghi');
  aproape(ascutit.grade, 30, 1e-9);
  aproape(ascutit.varf.x, 0, 1e-9);
  aproape(ascutit.varf.y, 0, 1e-9);
  aproape(valoareCota({ id: 'c', fel: 'unghi', puncte: [], linie: ascutit.linie }, [...a, ...b])!, 30, 1e-9);
  // Prima latură, prelungită dincolo de încrucișare: punctul apăsat e de cealaltă parte a vârfului, deci unghiul e 150°.
  const a2: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(-30, 0), P(-5, 0)];
  const obtuz = intreLaturi(a2, P(-20, 0), b, P(15 * c, 15 * s));
  assert.ok(obtuz && obtuz.fel === 'unghi');
  aproape(obtuz.grade, 150, 1e-9);
  aproape(valoareCota({ id: 'c', fel: 'unghi', puncte: [], linie: obtuz.linie }, [...a2, ...b])!, 150, 1e-9);
  // Sensul în care e desenată o latură nu schimbă unghiul.
  const intors = intreLaturi([a[1], a[0]], P(20, 0), [b[1], b[0]], P(15 * c, 15 * s));
  assert.ok(intors && intors.fel === 'unghi');
  aproape(intors.grade, 30, 1e-9);
});

test('între două laturi paralele: distanța dintre ele, nu un unghi; aceeași latură sau o latură de lungime zero: nimic', () => {
  const jos: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(20, 20), P(120, 20)];
  const sus: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(120, 80), P(20, 80)];
  assert.deepEqual(intreLaturi(jos, P(50, 20), sus, P(90, 80)), { fel: 'paralele', distanta: 60 });
  // Oblice paralele: y = x și y = x + 10: distanța 10 / √2.
  const r = intreLaturi([P(0, 0), P(10, 10)], P(5, 5), [P(0, 10), P(10, 20)], P(5, 15));
  assert.ok(r && r.fel === 'paralele');
  aproape(r.distanta, 10 / Math.SQRT2);
  // Laturi de lungimi diferite: distanța e cea dintre drepte (5), oricare ar fi lungimile lor.
  assert.deepEqual(intreLaturi([P(0, 0), P(10, 0)], P(5, 0), [P(0, 5), P(40, 5)], P(20, 5)), { fel: 'paralele', distanta: 5 });
  assert.deepEqual(intreLaturi([P(0, 5), P(40, 5)], P(20, 5), [P(0, 0), P(10, 0)], P(5, 0)), { fel: 'paralele', distanta: 5 });
  // Aceeași dreaptă (două bucăți coliniare): distanța 0, tot „paralele”.
  assert.deepEqual(intreLaturi(jos, P(30, 20), [P(200, 20), P(300, 20)], P(250, 20)), { fel: 'paralele', distanta: 0 });
  assert.equal(intreLaturi([P(0, 0), P(0, 0)], P(0, 0), sus, P(50, 80)), null);
  assert.equal(intreLaturi(jos, P(50, 20), [P(7, 7), P(7, 7)], P(7, 7)), null);
});

test('un punct apăsat chiar în încrucișare: unghiul se ia spre capătul mai depărtat al laturii lui', () => {
  // Laturile se întâlnesc în (20, 20); primul clic chiar în vârf (lipit de el): semidreapta merge spre (120, 20).
  const jos: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(20, 20), P(120, 20)];
  const stanga: readonly [{ x: number; y: number }, { x: number; y: number }] = [P(20, 80), P(20, 20)];
  const r = intreLaturi(jos, P(20, 20), stanga, P(20, 50));
  assert.ok(r && r.fel === 'unghi');
  aproape(r.grade, 90);
  assert.ok(r.linie.d > 0);
  aproape(valoareCota({ id: 'c', fel: 'unghi', puncte: [], linie: r.linie }, [...jos, ...stanga])!, 90);
});
