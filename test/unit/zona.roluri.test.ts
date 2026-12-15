/**
 * Zona și rolurile (recenzia lui 20.1↑f, 14.12): rolul „Relief 3D” dă degroșării zona finisării, ca marginea (ADR 0350 §6),
 * iar un rol personalizat nu ia zona: ține de piesa ei, ca despărțirea (ADR 0114).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, Operatie, Piesa, ZonaOperatie } from '../../src/model/document.ts';
import { operatiiPentruRol } from '../../src/model/rol.ts';
import { cuRolNou, operatiiPentruRolPersonal, rolPersonalPiesei, sablonDinPiese } from '../../src/model/rolPersonal.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const relief = (id: string): unknown => ({
  tip: 'element', id, forma: { tip: 'relief', nx: 10, ny: 10, celula: 1, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: 'ab'.repeat(32) }] }, matrice: { ...I },
});

function doc(copii: readonly unknown[], operatii: readonly unknown[] = []): Document {
  const r = incarca({
    schema: 45, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [...copii] }, operatii: [...operatii] }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
const piesa = (d: Document): Piesa => d.piese[0]!;
const ZONA: ZonaOperatie = { fel: 'dreptunghi', x: 1, y: 2, w: 5, h: 4, margine: 'centru' };

test('„Relief 3D”: degroșarea ia zona finisării; fără zonă pe finisare, nici degroșarea', () => {
  const d0 = doc([relief('r')]);
  const [, fin] = operatiiPentruRol(d0, piesa(d0), 'relief3d') as [Operatie, Operatie];
  const d = doc([relief('r')], [{ ...fin, zona: ZONA }]);
  const [deg, fin2] = operatiiPentruRol(d, piesa(d), 'relief3d') as [Operatie, Operatie];
  assert.deepEqual(fin2.zona, ZONA);
  assert.deepEqual(deg.zona, ZONA);
  // O degroșare veche cu altă zonă urmează finisarea (ca marginea).
  const alta = doc([relief('r')], [{ ...deg, zona: { fel: 'dreptunghi', x: 0, y: 0, w: 1, h: 1 } }, { ...fin2 }]);
  const [deg3] = operatiiPentruRol(alta, piesa(alta), 'relief3d') as [Operatie, Operatie];
  assert.deepEqual(deg3.zona, ZONA);
  const fara = doc([relief('r')], [{ ...deg, zona: ZONA }, { ...fin }]);
  const [deg4] = operatiiPentruRol(fara, piesa(fara), 'relief3d') as [Operatie, Operatie];
  assert.equal(deg4.zona, undefined);
});

test('rolul personalizat nu ia zona, nici la salvare, nici la aplicare', () => {
  const d0 = doc([relief('r')]);
  const [fin] = operatiiPentruRol(d0, piesa(d0), 'finisare') as [Operatie];
  const cu = doc([relief('r')], [{ ...fin, zona: ZONA }]);
  const s = sablonDinPiese([piesa(cu)]);
  assert.ok(s.ok, JSON.stringify(s));
  assert.equal(s.sablon.operatie.zona, undefined);
  // Un rol salvat înainte, cu zona în operația-model: aplicat pe altă piesă, zona nu vine cu el.
  const vechi = { ...s.sablon, operatie: { ...s.sablon.operatie, zona: ZONA } };
  const b = doc([relief('r')]);
  const ops = operatiiPentruRolPersonal(piesa(b), vechi);
  assert.ok(ops && ops.length > 0);
  assert.ok(ops.every((o) => o.zona === undefined), JSON.stringify(ops.map((o) => o.zona)));
});

test('rolul personalizat aplicat pe o piesă cu zonă îi păstrează zona și se recunoaște pe ea (recenzia lui 20.1↑f-6)', () => {
  const d0 = doc([relief('r')]);
  const [fin] = operatiiPentruRol(d0, piesa(d0), 'finisare') as [Operatie];
  const s = sablonDinPiese([doc([relief('r')], [fin]).piese[0]!]);
  assert.ok(s.ok);
  const cu = doc([relief('r')], [{ ...fin, zona: ZONA }]);
  const ops = operatiiPentruRolPersonal(piesa(cu), s.sablon)!;
  assert.equal(ops.length, 1);
  assert.deepEqual(ops[0]!.zona, ZONA);
  const rol = { id: 'r1', nume: 'Finisarea mea', ...s.sablon };
  assert.equal(rolPersonalPiesei(piesa(cu), [rol])?.id, 'r1');
  // Pe o piesă fără zonă, nimic nu se adaugă.
  assert.equal(operatiiPentruRolPersonal(piesa(d0), s.sablon)![0]!.zona, undefined);
});

test('un rol salvat înainte, cu zona în operația-model, are aceleași valori ca unul fără ea', () => {
  const d0 = doc([relief('r')]);
  const [fin] = operatiiPentruRol(d0, piesa(d0), 'finisare') as [Operatie];
  const s = sablonDinPiese([doc([relief('r')], [fin]).piese[0]!]);
  assert.ok(s.ok);
  const vechi = { id: 'v', nume: 'Vechi', ...s.sablon, operatie: { ...s.sablon.operatie, zona: ZONA } };
  const r = cuRolNou([vechi], 'Nou', s.sablon, 'n');
  assert.ok(!r.ok && r.motiv === 'aceleasi-valori', JSON.stringify(r));
});
