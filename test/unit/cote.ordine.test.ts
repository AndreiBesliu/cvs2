import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aliniazaCote, departeazaCote } from '../../src/model/coteOrdine.ts';
import type { Cota } from '../../src/model/document.ts';

/**
 * Ordinea cotelor (ADR 0331 §3, felia 10.4↑u), pe hârtie, cu capete libere (lumea goală). Linia unei cote liniare stă la
 * `d` pe normala ei, față de mijlocul punctelor: la orizontală, normala e (0, 1), deci linia e la y = mijloc + d.
 */
const LUME = new Map();
const cota = (id: string, fel: string, a: [number, number], b: [number, number], d: number): Cota =>
  ({ id, fel, puncte: [{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }], linie: { d } });
const d = (cote: readonly Cota[], id: string): number => cote.find((c) => c.id === id)!.linie!.d as number;

test('Aliniază: distanța primei alese pe toate cotele liniare alese; raza și cele nealese rămân', () => {
  const cote = [
    cota('c1', 'orizontala', [0, 0], [100, 0], -10),
    cota('c2', 'verticala', [100, 0], [100, 50], 20),
    { id: 'c3', fel: 'raza', puncte: [{ x: 0, y: 0 }, { x: 5, y: 0 }], linie: { d: 3 } },
    cota('c4', 'aliniata', [0, 0], [30, 40], 7),
  ];
  const r = aliniazaCote(cote, ['c1', 'c2', 'c3'], LUME);
  assert.ok(r.ok);
  assert.equal(d(r.cote, 'c1'), -10);
  assert.equal(d(r.cote, 'c2'), -10);
  assert.equal(d(r.cote, 'c3'), 3);
  assert.equal(d(r.cote, 'c4'), 7);
  // Ordinea în listă și restul câmpurilor rămân.
  assert.deepEqual(r.cote.map((c) => c.id), ['c1', 'c2', 'c3', 'c4']);
  assert.deepEqual(r.cote[1]!.puncte, cote[1]!.puncte);
});

test('Aliniază și Depărtează cer cel puțin două cote liniare alese', () => {
  const cote = [cota('c1', 'orizontala', [0, 0], [100, 0], -10), { id: 'c3', fel: 'raza', puncte: [], linie: { d: 3 } }];
  assert.deepEqual(aliniazaCote(cote, ['c1', 'c3'], LUME), { ok: false, motiv: 'putine' });
  assert.deepEqual(departeazaCote(cote, ['c1'], LUME, 7), { ok: false, motiv: 'putine' });
});

test('Depărtează: sub formă, cea mai apropiată rămâne, celelalte la pas după ea, în ordinea în care stăteau', () => {
  // Liniile la y = −10, −12 și −11; „în afară” e în jos (d-ul primei e negativ).
  const cote = [
    cota('c1', 'orizontala', [0, 0], [100, 0], -10),
    cota('c2', 'orizontala', [0, 0], [50, 0], -12),
    cota('c3', 'orizontala', [50, 0], [100, 0], -11),
  ];
  const r = departeazaCote(cote, ['c1', 'c2', 'c3'], LUME, 7);
  assert.ok(r.ok);
  assert.equal(d(r.cote, 'c1'), -10);
  assert.equal(d(r.cote, 'c3'), -17);
  assert.equal(d(r.cote, 'c2'), -24);
});

test('Depărtează: doar paralele (o orizontală și o verticală se refuză)', () => {
  const cote = [cota('c1', 'orizontala', [0, 0], [100, 0], -10), cota('c2', 'verticala', [100, 0], [100, 50], 20)];
  assert.deepEqual(departeazaCote(cote, ['c1', 'c2'], LUME, 7), { ok: false, motiv: 'paralele' });
});

test('Depărtează: două aliniate în sensuri opuse (normalele întoarse) se socotesc pe aceeași normală', () => {
  // c1: (0, 0) → (10, 0), normala (0, 1), linia la y = 3; c2: (10, 5) → (0, 5), normala (0, −1), d = −1: linia la y = 6.
  const cote = [cota('c1', 'aliniata', [0, 0], [10, 0], 3), cota('c2', 'aliniata', [10, 5], [0, 5], -1)];
  const r = departeazaCote(cote, ['c1', 'c2'], LUME, 4);
  assert.ok(r.ok);
  assert.equal(d(r.cote, 'c1'), 3);
  // c2 la y = 3 + 4 = 7, peste punctele ei (y = 5): pe normala ei (0, −1), d = −(7 − 5) = −2.
  assert.equal(d(r.cote, 'c2'), -2);
});

test('Depărtează: o linie nu trece înapoi peste punctele cotei ei', () => {
  // c1 la y = 5; c2 are punctele la y = 30 și linia la y = 10: la pas ar ajunge la 12, sub punctele ei; stă pe ele (d = 0).
  const cote = [cota('c1', 'orizontala', [0, 0], [10, 0], 5), cota('c2', 'orizontala', [0, 30], [10, 30], -20)];
  const r = departeazaCote(cote, ['c1', 'c2'], LUME, 7);
  assert.ok(r.ok);
  assert.equal(d(r.cote, 'c1'), 5);
  assert.equal(d(r.cote, 'c2'), 0);
});
