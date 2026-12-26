/**
 * Modelul 3D ca element al planșei (ADR 0350 §1, „Implementarea 20.1↑c-5”): nu e un contur (tăierea, CAM-ul 2D și ușile
 * vectorilor îl sar), chenarul e dreptunghiul rețelei așezate, din colțul stânga-jos, iar mânerele îl scalează doar uniform
 * (scara așezării și mărimea, înmulțite; celula rămâne). Valorile, pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faraContur, type Document, type FormaDoc, type FormaModel } from '../../src/model/document.ts';
import { chenarElement, cutieElement, esteContur } from '../../src/model/forme.ts';
import { transforma } from '../../src/model/transformare.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { conturDeTaiat } from '../../src/cam/contur.ts';
import { cuOperatie, docDin, ID } from './ajutor-document.ts';

const MODEL: FormaModel = {
  tip: 'model', retea: 'cd'.repeat(32), fisier: 'cub.stl', triunghiuri: 12, cutie: { min: [0, 0, 0], max: [20, 20, 20] },
  asezare: { scara: [1, 2, 1] }, celula: 0.1, marime: [30, 12, 7],
};
const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const doc1 = (forma: FormaDoc, matrice = { ...ID, e: 10, f: 20 }): Document => docDin(STOC, { id: 'p', forma, matrice });

test('un model nu e un contur: faraContur, esteContur, CAM-ul 2D îl refuză cu motiv', () => {
  assert.equal(faraContur(MODEL), true);
  assert.equal(faraContur({ tip: 'cerc', raza: 3 }), false);
  assert.equal(esteContur({ forma: MODEL }), false);
  const r = conturDeTaiat({ forma: MODEL, matrice: ID });
  assert.ok(!r.ok && /model 3D/.test(r.motiv));
});

test('chenarul: dreptunghiul rețelei așezate (30 × 12), din colțul stânga-jos; rotit cu 90° și mutat (5, 5)', () => {
  const c = cutieElement({ forma: MODEL, matrice: { ...ID, e: 10, f: 20 } });
  assert.deepEqual([c.minX, c.minY, c.maxX, c.maxY], [10, 20, 40, 32]);
  const r = chenarElement({ forma: MODEL, matrice: { a: 0, b: 1, c: -1, d: 0, e: 5, f: 5 } });
  const xs = r.varfuri.map((v) => v.p.x), ys = r.varfuri.map((v) => v.p.y);
  assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], [-7, 5, 5, 35]);
});

test('ușa primește documentul cu modelul (fără operații) neschimbat; cu un profil pe dinăuntru pe model, îl refuză (v48: doar finisarea, degroșarea și decuparea 3D taie un model)', () => {
  const cuOp = cuOperatie(doc1(MODEL), 'p', { latura: 'interior' });
  const refuz = incarca(structuredClone(cuOp));
  assert.ok(!refuz.ok && /referă modelul 3D p: doar finisarea, degroșarea și profilul pe dinafară taie un model/.test(String(refuz.motiv)), refuz.ok ? '' : String(refuz.motiv));
  // Profilul pe dinafară e decuparea 3D (ADR 0352, v48): trece de ușă.
  assert.ok(incarca(structuredClone(cuOperatie(doc1(MODEL), 'p', { latura: 'exterior' }))).ok);
  const d: Document = { ...cuOp, piese: cuOp.piese.map((p) => ({ ...p, operatii: [] })) };
  const r = incarca(structuredClone(d));
  assert.ok(r.ok, r.ok ? '' : String(r.motiv));
  assert.deepEqual(r.ok ? r.doc : null, d);
});

test('scalarea din mânere: uniformă (×1,5) înmulțește scara așezării și mărimea, celula rămâne; pe o axă, refuzul', () => {
  const r = transforma(doc1(MODEL), 0, ['p'], { fel: 'scalare', sx: 1.5, sy: 1.5, ancora: { x: 10, y: 20 } });
  assert.ok(r.ok);
  const f = r.ok && r.piese[0]?.radacina.tip === 'element' ? r.piese[0].radacina.forma : null;
  assert.deepEqual(f, { ...MODEL, asezare: { scara: [1.5, 3, 1.5] }, marime: [45, 18, 10.5] });
  const q = transforma(doc1(MODEL), 0, ['p'], { fel: 'scalare', sx: 2, sy: 1, ancora: { x: 0, y: 0 } });
  assert.ok(!q.ok && q.motiv === 'model-neuniform');
  // Peste plafonul grilei (8192 de celule de 0,1 mm = 819,2 mm), scalarea se refuză.
  const z = transforma(doc1(MODEL), 0, ['p'], { fel: 'scalare', sx: 30, sy: 30, ancora: { x: 0, y: 0 } });
  assert.ok(!z.ok && z.motiv === 'scara-invalida');
});
