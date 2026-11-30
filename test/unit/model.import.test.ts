/**
 * Modelul 3D ca import (ADR 0350 §1, felia 20.1↑c-7): piesa are un singur element de forma `model`, fără operații, cu
 * așezarea scrisă doar din câmpurile scrise; pagina e cât rețeaua așezată; documentul cu piesa pusă trece de ușă. Rețeaua
 * se citește înapoi din octeții ei canonici (desenul pe planșă), iar octeții străini nu dau o rețea.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asezareDocument, pregatitModel, type ModelDeImportat } from '../../src/app/modelImport.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { octetiRetea, reteaDinOcteti } from '../../src/model3d/retea.ts';

const H = '0123456789abcdef'.repeat(4);
const M: ModelDeImportat = {
  retea: H, nume: 'vaza.stl', triunghiuri: 12, cutie: { min: [0, 0, 0], max: [2, 1.5, 1] },
  asezare: { unitate: 'inch', fata: 'sus', tura: 1, oglX: true, scara: [0.5, 0.5, 0.5] }, celula: 0.1, marime: [19.05, 25.4, 12.7],
};

test('piesa modelului: un element model, fără operații; pagina cât rețeaua așezată; ușa o primește', () => {
  const p = pregatitModel(M);
  assert.equal(p.nume, 'vaza');
  assert.deepEqual(p.pagina, { latime: 19.05, inaltime: 25.4 });
  assert.deepEqual(p.cai, []);
  const pus = p.piesa('p1', {});
  assert.deepEqual([pus.x, pus.y, pus.latime, pus.inaltime], [0, 0, 19.05, 25.4]);
  assert.deepEqual(pus.piesa.operatii, []);
  const el = pus.piesa.radacina.tip === 'grup' ? pus.piesa.radacina.copii[0] : undefined;
  assert.ok(el && el.tip === 'element' && el.forma.tip === 'model');
  assert.deepEqual(el.forma, {
    tip: 'model', retea: H, fisier: 'vaza.stl', triunghiuri: 12, cutie: { min: [0, 0, 0], max: [2, 1.5, 1] },
    asezare: { unitate: 'inch', tura: 1, oglX: true, scara: [0.5, 0.5, 0.5] }, celula: 0.1, marime: [19.05, 25.4, 12.7],
  });
  const doc: Document = {
    schema: VERSIUNE_SCHEMA, rev: 1, piese: [pus.piesa],
    foi: [{ id: 'f1', stoc: { latime: 600, inaltime: 400, grosime: 18 }, instante: [{ id: 'p1', piesa: 'p1', x: 10, y: 20, rotire: 0 }] }],
  };
  assert.ok(p.treceDeUsa(doc));
  assert.ok(incarca(structuredClone(doc)).ok);
});

test('așezarea documentului: valorile implicite nu se scriu', () => {
  assert.deepEqual(asezareDocument({ unitate: 'mm', fata: 'sus', tura: 0, unghiuri: [0, 0, 0], oglX: false, scara: [1, 1, 1] }), {});
  assert.deepEqual(asezareDocument({ fata: 'jos', unghiuri: [0, 10, 0] }), { fata: 'jos', unghiuri: [0, 10, 0] });
});

test('piesa modelului: un nume lung de fișier se taie la plafonul numelor', () => {
  const pus = pregatitModel({ ...M, nume: `${'x'.repeat(300)}.stl` }).piesa('p1', {});
  const el = pus.piesa.radacina.tip === 'grup' ? pus.piesa.radacina.copii[0] : undefined;
  assert.ok(el && el.tip === 'element' && el.forma.tip === 'model');
  assert.ok(el.forma.fisier.length <= 200 && (pus.piesa.nume ?? '').length <= 200);
});

test('rețeaua din octeții ei canonici: dus-întors; octeții străini nu dau o rețea', () => {
  const T = new Float32Array([0, 0, 0, 10, 0, 0, 0, 10, 5, 1.5, -2, 3, 4, 5, 6, 7, 8, 9]);
  const o = octetiRetea(T);
  assert.deepEqual(Array.from(reteaDinOcteti(o) ?? []), Array.from(T));
  assert.equal(reteaDinOcteti(o.slice(0, o.length - 1)), null);
  assert.equal(reteaDinOcteti(new Uint8Array([0x43, 0x56, 0x4d, 0x32, 0, 0, 0, 0])), null);
  const nan = o.slice(); new DataView(nan.buffer).setFloat32(8, Number.NaN, true);
  assert.equal(reteaDinOcteti(nan), null);
  assert.deepEqual(Array.from(reteaDinOcteti(octetiRetea(new Float32Array(0))) ?? [1]), []);
  // Octeții într-o vedere cu deplasare (un fișier `.cvs2` citit) se citesc la fel.
  const cu = new Uint8Array(o.length + 3); cu.set(o, 3);
  assert.deepEqual(Array.from(reteaDinOcteti(cu.subarray(3)) ?? []), Array.from(T));
});
