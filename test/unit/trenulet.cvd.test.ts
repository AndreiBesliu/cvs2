/**
 * Plasa unei piese Easy 3Draw trimisă în desenul cvs2 (ADR 0342, felia 3.Ct): motorul plugin-ului o scrie ca `.cvd` (dublă
 * precizie), iar cititorul din cvs2 o citește la bit; pe plasa citită, treptele cărămizii se fac fără niciun refuz (prin STL,
 * cu Float32, unirea corpurilor ei suprapuse se refuză: proba din `model3d.sectiuni.atelier.test.ts`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { citesteCvd } from '../../src/model3d/cvd.ts';
import { trepte } from '../../src/model3d/sectiuni.ts';
import { L, type Tri } from './ajutor-plasa-lego.ts';

const scrie = (L as unknown as { cvd(tri: readonly Tri[]): Uint8Array }).cvd;

test('motorul scrie .cvd ca în descriere: „CVD1”, numărul triunghiurilor, apoi numerele Float64', () => {
  const tri: Tri[] = [[[0, 0, 0], [1.25, 0, 0], [0, 1, 0.1]]];
  const o = scrie(tri), d = new DataView(o.buffer, o.byteOffset, o.byteLength);
  assert.equal(o.length, 8 + 72);
  assert.deepEqual(Array.from(o.subarray(0, 4)), [0x43, 0x56, 0x44, 0x31]);
  assert.equal(d.getUint32(4, true), 1);
  assert.deepEqual(Array.from({ length: 9 }, (_, k) => d.getFloat64(8 + 8 * k, true)), [0, 0, 0, 1.25, 0, 0, 0, 1, 0.1]);
});

test('cărămida trimisă ca .cvd se citește la bit și își dă treptele fără refuz', () => {
  const p = L.construieste({ tip: 'caramida', celule: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]] });
  const r = citesteCvd(scrie(p.tri));
  assert.ok(r.ok);
  assert.deepEqual(Array.from(r.T), Array.from(p.tri.flat(2), Number));
  const t = trepte(r.T, { strat: 0.2 });
  assert.ok(t.ok, t.ok ? '' : `${t.motiv} la ${t.z}`);
  assert.ok(t.trepte.length >= 2);
});
