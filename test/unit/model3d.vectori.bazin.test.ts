/**
 * Vectorii unei piese 3D prin workerul modelului (ADR 0342, felia 3.Ct), pe hârtie:
 * - `citeste` cu `format: 'cvd'` dă plasa în dublă precizie, la bit (pentru vectori), și rețeaua canonică Float32 (pentru
 *   „Model 3D”), cu aceeași amprentă ca rețeaua canonică a acelorași numere;
 * - `vectori` așază plasa (unitatea, fața de sus, mărimea) și întoarce grupurile și mărimea așezată;
 * - o așezare greșită se refuză cu motivul ei, ca la câmp.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { modelInBazin } from '../../src/jobs/bazinModel.ts';
import { amprentaRetea, canonic } from '../../src/model3d/retea.ts';
import { citesteStl, scrieStlBinar } from '../../src/model3d/stl.ts';
import { aproape, cutie } from './ajutor-sectiuni.ts';

function cvd(numere: readonly number[]): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(8 + 8 * numere.length), d = new DataView(o.buffer);
  for (let i = 0; i < 4; i++) o[i] = 'CVD1'.charCodeAt(i);
  d.setUint32(4, numere.length / 9, true);
  numere.forEach((x, k) => { d.setFloat64(8 + 8 * k, x, true); });
  return o;
}

/** Placa 20 × 20 × 2 cu turnul 10 × 10 până la 5, în doubles care nu încap în Float32. */
const numere = [...cutie(0, 0, 0, 20, 20, 2), ...cutie(5, 5, 1.85, 15, 15, 5)].map((x) => x + 1e-9);

test('un .cvd se citește în plasa dublă, la bit, și în rețeaua canonică, cu amprenta ei', async () => {
  const r = await modelInBazin({ tip: 'citeste', format: 'cvd', fisier: cvd(numere) });
  assert.ok(r.tip === 'citeste' && r.ok);
  assert.equal(r.fel, 'cvd');
  assert.ok(r.plasa instanceof Float64Array);
  assert.deepEqual(Array.from(r.plasa), numere);
  assert.deepEqual(Array.from(r.retea), Array.from(new Float32Array(numere)));
  assert.equal(r.amprenta, await amprentaRetea(canonic(numere).T));
  assert.equal(r.triunghiuri, numere.length / 9);
});

/** Aceleași numere, ca STL binar (antetul gol, normalele 0): rotunjite la Float32, ca orice STL. */
function stlBinar(numere: readonly number[]): Uint8Array<ArrayBuffer> {
  const n = numere.length / 9, o = new Uint8Array(84 + 50 * n), d = new DataView(o.buffer);
  d.setUint32(80, n, true);
  for (let k = 0; k < n; k++) for (let q = 0; q < 9; q++) d.setFloat32(84 + 50 * k + 12 + 4 * q, numere[9 * k + q]!, true);
  return o;
}

test('pe „Model 3D”, o plasă .cvd are aceeași amprentă ca aceeași plasă scrisă ca STL binar', async () => {
  const c = await modelInBazin({ tip: 'citeste', format: 'cvd', fisier: cvd(numere) });
  const s = await modelInBazin({ tip: 'citeste', format: 'stl', fisier: stlBinar(numere) });
  assert.ok(c.tip === 'citeste' && c.ok && s.tip === 'citeste' && s.ok);
  assert.equal(c.amprenta, s.amprenta);
  assert.deepEqual(Array.from(c.retea), Array.from(s.retea));
  const direct = citesteStl(stlBinar(numere));
  assert.ok(direct.ok && direct.T.length === numere.length);
});

test('vectorii: treptele plasei așezate, cu mărimea ei; în inch, de 25,4 ori mai mari', async () => {
  const r = await modelInBazin({ tip: 'vectori', plasa: new Float64Array(numere), asezare: {}, fel: 'trepte', strat: 0.2 });
  assert.ok(r.tip === 'vectori' && r.ok);
  assert.equal(r.grupuri.length, 2);
  aproape(r.marime[0], 20, 1e-6);
  aproape(r.marime[2], 5, 1e-6);
  const inch = await modelInBazin({ tip: 'vectori', plasa: new Float64Array(numere), asezare: { unitate: 'inch' }, fel: 'umbra', strat: 0.2 });
  assert.ok(inch.tip === 'vectori' && inch.ok);
  aproape(inch.marime[0], 508, 1e-4);
  assert.equal(inch.grupuri.length, 1);
});

test('o așezare greșită se refuză cu motivul ei', async () => {
  const r = await modelInBazin({ tip: 'vectori', plasa: new Float64Array(numere), asezare: { scara: [1, 0, 1] }, fel: 'trepte', strat: 0.2 });
  assert.ok(r.tip === 'vectori' && !r.ok);
  assert.equal(r.motiv, 'scara');
});

test('treptele pentru imprimantă: cu primul strat al feliatorului (`strat1`), straturile pornesc de la el', async () => {
  const turn = new Float64Array([...cutie(0, 0, 0, 20, 20, 0.3), ...cutie(5, 5, 0.25, 15, 15, 1.3)]);
  const r = await modelInBazin({ tip: 'vectori', plasa: turn, asezare: {}, fel: 'trepte', strat: 0.2, strat1: 0.3 });
  assert.ok(r.tip === 'vectori' && r.ok);
  assert.equal(r.grupuri.length, 2);
  aproape(r.grupuri[0]!.z1, 0.3);
  // fără el, al doilea strat (0,2–0,4) e deja turnul
  const v = await modelInBazin({ tip: 'vectori', plasa: turn, asezare: {}, fel: 'trepte', strat: 0.2 });
  assert.ok(v.tip === 'vectori' && v.ok);
  aproape(v.grupuri[0]!.z1, 0.2);
});

test('STL-ul unei piese refuzate (3.Cu-2): binar, 84 + 50 · n octeți, citit înapoi de cititorul de azi, cu normalele în afară', () => {
  const T = new Float64Array(cutie(0, 0, 0, 20, 10, 5));
  const o = scrieStlBinar(T, 'cvs2 caramida');
  assert.equal(o.length, 84 + 50 * (T.length / 9));
  assert.equal(new TextDecoder().decode(o.subarray(0, 13)), 'cvs2 caramida');
  const r = citesteStl(o);
  assert.ok(r.ok);
  assert.deepEqual(Array.from(r.T), Array.from(new Float32Array(T)));
  // primul triunghi e fața de jos: normala (0, 0, −1)
  const d = new DataView(o.buffer, o.byteOffset, o.byteLength);
  assert.deepEqual([d.getFloat32(84, true), d.getFloat32(88, true), d.getFloat32(92, true)], [0, 0, -1]);
});
