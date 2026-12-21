/**
 * Straturile filei Vectori a Clasicului (ADR 0254, felia 28.2↑-14), pe hârtie: felul unei piese e al primei ei operații în
 * ordinea straturilor; fără operații, „fara”; straturile foii își țin instanțele în ordinea foii, doar cele care există.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STRATURI, stratPiesei, straturiFoii } from '../../src/app/straturiRol.ts';
import { cuOperatie, docDin, ID } from './ajutor-document.ts';
import type { Document, Operatie } from '../../src/model/document.ts';

const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const cerc = (id: string, x: number) => ({ id, forma: { tip: 'cerc' as const, raza: 10 }, matrice: { ...ID, e: x, f: 50 } });

test('ordinea straturilor: profilurile după latură, apoi felurile operațiilor, la urmă fără operații', () => {
  assert.deepEqual([...STRATURI], [
    'exterior', 'interior', 'pe-linie', 'stanga', 'dreapta', 'buzunar', 'gaurire', 'vcarve', 'tesire', 'textura', 'degrosare',
    'finisare', 'fara',
  ]);
});

test('o piesă e în stratul primei ei operații, după ordinea straturilor', () => {
  const d = docDin(STOC, cerc('a', 30));
  const p = d.piese[0];
  assert.ok(p);
  const o = p.operatii[0];
  assert.ok(o);
  assert.equal(stratPiesei({ ...p, operatii: [] }), 'fara');
  assert.equal(stratPiesei({ ...p, operatii: [{ ...o, tip: 'profil', latura: 'interior' }] }), 'interior');
  const buzunar: Operatie = { ...o, tip: 'buzunar', latura: 'interior' };
  const vcarve: Operatie = { ...o, tip: 'vcarve', latura: 'interior' };
  // O literă cu exteriorul și golurile ei: exteriorul vine întâi, oricare ar fi ordinea operațiilor.
  assert.equal(stratPiesei({ ...p, operatii: [{ ...o, tip: 'profil', latura: 'interior' }, { ...o, tip: 'profil', latura: 'exterior' }] }), 'exterior');
  assert.equal(stratPiesei({ ...p, operatii: [vcarve, buzunar] }), 'buzunar');
  // Și cu stratul mai mic primul: alegerea e după ordinea straturilor, nu după locul operației.
  assert.equal(stratPiesei({ ...p, operatii: [buzunar, vcarve] }), 'buzunar');
  assert.equal(stratPiesei({ ...p, operatii: [{ ...o, tip: 'profil', latura: 'exterior' }, { ...o, tip: 'profil', latura: 'interior' }] }), 'exterior');
  assert.equal(stratPiesei({ ...p, operatii: [{ ...o, tip: 'finisare' }, { ...o, tip: 'degrosare' }] }), 'degrosare');
});

test('straturile foii: doar cele cu instanțe, cu instanțele în ordinea foii', () => {
  let d: Document = docDin(STOC, cerc('a', 30), cerc('b', 80), cerc('c', 130));
  d = cuOperatie(cuOperatie(d, 'a', { latura: 'exterior' }), 'b', { latura: 'interior' });
  d = { ...d, piese: d.piese.map((p) => (p.id === 'c' ? { ...p, operatii: [] } : p)) };
  const foaie = d.foi[0];
  assert.ok(foaie);
  // Piesa „a” pusă de două ori: amândouă instanțele sunt în stratul ei.
  d = { ...d, foi: [{ ...foaie, instante: [...foaie.instante, { id: 'a2', piesa: 'a', x: 200, y: 50, rotire: 0 }] }] };
  const s = straturiFoii(d, 0);
  assert.deepEqual(s, [
    { id: 'exterior', instante: ['a', 'a2'] },
    { id: 'interior', instante: ['b'] },
    { id: 'fara', instante: ['c'] },
  ]);
  assert.deepEqual(straturiFoii(d, 5), []);
});
