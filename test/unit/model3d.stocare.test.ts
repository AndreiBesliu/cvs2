/**
 * Baza modelelor 3D (ADR 0350 §2, felia 20.1↑c), partea pură: amprentele rețelelor folosite de documente și de versiunile
 * păstrate (citite din textul lor, fără ușă: orice obiect `tip: 'model'` cu `retea`), și ce se șterge la curățare (rețelele
 * nefolosite, puse de cel puțin o zi). Baza însăși (IndexedDB) se încearcă în e2e.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modeleDinTexte, modeleDeSters } from '../../src/app/modelStocare.ts';

const A = 'a'.repeat(64), B = 'b'.repeat(64), C = 'c'.repeat(64);
const model = (id: string, retea: unknown): unknown => ({ tip: 'element', id, forma: { tip: 'model', retea, nume: 'x.stl' } });
const doc = (copii: unknown[]): string => JSON.stringify({ schema: 99, piese: [{ id: 'p', radacina: { tip: 'grup', copii } }] });

test('rețelele din texte: toate modelele, și în grupuri adânci; fără ușă', () => {
  const t = doc([model('m1', A), { tip: 'grup', copii: [{ tip: 'grup', copii: [model('m2', B)] }] }]);
  assert.deepEqual([...modeleDinTexte([t, doc([model('m3', C)])])].sort(), [A, B, C]);
});

test('rețelele din texte: un text stricat, străin, fără model sau cu o amprentă care nu arată ca una nu adaugă nimic', () => {
  assert.equal(modeleDinTexte(['{stricat "model"', 42, null, doc([]), doc([model('m', 'scurt'), model('n', 7)])]).size, 0);
  // Un relief nu e un model, chiar dacă are un câmp „retea”.
  assert.equal(modeleDinTexte([doc([model('m', B), { tip: 'element', id: 'r', forma: { tip: 'relief', retea: A } }])]).size, 1);
});

test('ce se șterge: rețelele nefolosite și vechi; cele folosite sau puse de curând rămân', () => {
  const zi = 86_400_000, acum = 10 * zi, pana = acum - zi;
  const pastrate = [{ amprenta: A, la: 0 }, { amprenta: B, la: 0 }, { amprenta: C, la: acum }];
  assert.deepEqual(modeleDeSters(pastrate, new Set([A]), pana), [B]);
  assert.deepEqual(modeleDeSters(pastrate, new Set([A, B, C]), pana), []);
  assert.deepEqual(modeleDeSters(pastrate, new Set(), acum + 1), [A, B, C]);
});

test('ușa modelelor: un .stl, .obj sau .3mf (orice majuscule) sau tipul MIME al unuia; altfel nu, iar ușa vectorilor nu-l ia', async () => {
  const { esteModel, formatImport } = await import('../../src/io/formatImport.ts');
  const { formatModel } = await import('../../src/app/citireModel.ts');
  for (const n of ['piesa.stl', 'PIESA.STL', 'a.b.Stl', 'piesa.obj', 'PIESA.OBJ', 'piesa.3mf', 'Piesa.3MF']) assert.ok(esteModel(n, ''), n);
  for (const tip of ['model/stl', 'application/sla', 'model/x.stl-binary', 'model/x.stl-ascii', 'application/vnd.ms-pki.stl', 'model/obj', 'model/3mf',
    'application/vnd.ms-package.3dmanufacturing-3dmodel+xml']) assert.ok(esteModel('fara-extensie', tip), tip);
  for (const n of ['piesa.stl.svg', 'stl', 'piesa.obj.txt', 'piesa.svg', 'piesa.3mf.zip']) assert.ok(!esteModel(n, ''), n);
  assert.equal(formatImport('piesa.stl', 'model/stl'), null);
  assert.equal(formatImport('piesa.obj', 'model/obj'), null);
  assert.equal(formatImport('piesa.3mf', 'model/3mf'), null);
  // Formatul cititorului, după extensie; fără ea (un STL dat doar cu tipul MIME), al apelantului.
  assert.deepEqual(['a.stl', 'a.OBJ', 'a.3Mf', 'a.cvd', 'a'].map((n) => formatModel(n)), ['stl', 'obj', '3mf', 'cvd', null]);
});
