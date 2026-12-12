import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, operatieImplicita, type Document, type FormaDoc, type Operatie } from '../../src/model/document.ts';
import { felNota, noteFoaie, notaOperatie } from '../../src/model/noteOperatii.ts';

/**
 * Notele operațiilor (ADR 0332 §2, felia 10.4↑z), pure, pe hârtie. Foaia 300 × 200, groasă de 18.
 * - „i1”, piesa „a”: dreptunghiul 100 × 50 la (10, 20), exterior la 18 (prin) și buzunar la 6; cutia (10, 20)–(110, 70);
 * - „i2”, piesa „b”: cercul R10 la (200, 100), V-carve la 3; cutia (190, 90)–(210, 110);
 * - „i3”, piesa „c”: un dreptunghi fără operații, la (50, 150): fără notă;
 * - „i4”, piesa „d”: două interioare la 8 pe două cercuri (o singură notă), la (250, 150), cercurile la (0, 0) și (20, 0).
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const DR: FormaDoc = { tip: 'dreptunghi', latime: 100, inaltime: 50, razaColt: 0 };
const op = (nod: string, f: FormaDoc, o: Partial<Operatie>): Operatie => ({ ...operatieImplicita(nod, f), ...o });

function document(): Document {
  const d = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const cerc: FormaDoc = { tip: 'cerc', raza: 10 };
  return {
    ...d,
    piese: [
      { id: 'a', operatii: [op('e', DR, { id: 'o1', latura: 'exterior', adancime: 18 }), op('e', DR, { id: 'o2', tip: 'buzunar', adancime: 6 })], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: DR } },
      { id: 'b', operatii: [op('e', cerc, { id: 'o1', tip: 'vcarve', adancime: 3 })], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: cerc } },
      { id: 'c', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: DR } },
      {
        id: 'd', operatii: [op('x', cerc, { id: 'o1' }), op('y', cerc, { id: 'o2' })], radacina: {
          tip: 'grup', id: 'g', matrice: { ...ID }, copii: [
            { tip: 'element', id: 'x', matrice: { ...ID }, forma: cerc },
            { tip: 'element', id: 'y', matrice: { ...ID, e: 20 }, forma: cerc },
          ],
        },
      },
    ],
    foi: [{
      ...f, instante: [
        { id: 'i1', piesa: 'a', x: 10, y: 20, rotire: 0 },
        { id: 'i2', piesa: 'b', x: 200, y: 100, rotire: 0 },
        { id: 'i3', piesa: 'c', x: 50, y: 150, rotire: 0 },
        { id: 'i4', piesa: 'd', x: 250, y: 150, rotire: 0 },
      ],
    }],
  };
}

test('felul notei: la un profil, latura; altfel, tipul operației', () => {
  assert.equal(felNota({ tip: 'profil', latura: 'exterior' }), 'exterior');
  assert.equal(felNota({ tip: 'profil', latura: 'pe-linie' }), 'pe-linie');
  assert.equal(felNota({ tip: 'profil', latura: 'stanga' }), 'stanga');
  assert.equal(felNota({ tip: 'vcarve', latura: 'exterior' }), 'vcarve');
  assert.equal(felNota({ tip: 'buzunar', latura: 'interior' }), 'buzunar');
});

test('„prin”: profilul, buzunarul și găurirea cel puțin cât foaia; V-carve-ul și teșirea, niciodată', () => {
  assert.deepEqual(notaOperatie({ tip: 'profil', latura: 'exterior', adancime: 18 }, 18), { fel: 'exterior', adancime: 18, prin: true });
  assert.deepEqual(notaOperatie({ tip: 'profil', latura: 'exterior', adancime: 19 }, 18), { fel: 'exterior', adancime: 19, prin: true });
  assert.deepEqual(notaOperatie({ tip: 'profil', latura: 'exterior', adancime: 17.9 }, 18), { fel: 'exterior', adancime: 17.9, prin: false });
  assert.equal(notaOperatie({ tip: 'gaurire', latura: 'interior', adancime: 18 }, 18).prin, true);
  assert.equal(notaOperatie({ tip: 'buzunar', latura: 'interior', adancime: 18 }, 18).prin, true);
  assert.equal(notaOperatie({ tip: 'vcarve', latura: 'interior', adancime: 18 }, 18).prin, false);
  assert.equal(notaOperatie({ tip: 'tesire', latura: 'interior', adancime: 20 }, 18).prin, false);
});

test('notele foii: în ordinea instanțelor, cu cutia piesei; fără operații, fără notă; două note la fel, o dată', () => {
  const n = noteFoaie(document(), 0);
  assert.deepEqual(n.map((x) => x.instanta), ['i1', 'i2', 'i4']);
  assert.deepEqual(n[0], {
    instanta: 'i1', cutie: { minX: 10, minY: 20, maxX: 110, maxY: 70 },
    note: [{ fel: 'exterior', adancime: 18, prin: true }, { fel: 'buzunar', adancime: 6, prin: false }],
  });
  assert.deepEqual(n[1], { instanta: 'i2', cutie: { minX: 190, minY: 90, maxX: 210, maxY: 110 }, note: [{ fel: 'vcarve', adancime: 3, prin: false }] });
  // Cele două cercuri ale piesei „d”: cutia comună, (240, 140)–(280, 160), și o singură notă „Interior 8”.
  assert.deepEqual(n[2], { instanta: 'i4', cutie: { minX: 240, minY: 140, maxX: 280, maxY: 160 }, note: [{ fel: 'interior', adancime: 8, prin: false }] });
});

test('o foaie care nu există: nicio notă', () => {
  assert.deepEqual(noteFoaie(document(), 3), []);
});
