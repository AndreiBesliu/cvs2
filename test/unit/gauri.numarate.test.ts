import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, operatieImplicita, type Document, type FormaDoc, type Operatie } from '../../src/model/document.ts';
import { cercElement, gauriFoaie } from '../../src/model/gauriNumarate.ts';
import { elementeFoaie } from '../../src/model/lume.ts';

/**
 * Găurile numărate (ADR 0332 §1, felia 10.4↑z-2), pure, pe hârtie. Foaia 300 × 200, groasă de 18; cercurile au centrul în
 * originea elementului.
 * - „g8” (R4, interior la 18, prin), de patru ori: (20, 20), (60, 20), (20, 60), (60, 60);
 * - „g8a” (R4, interior la 6) la (100, 20): altă tăiere, alt grup;
 * - „g10” (R5, fără operații) la (150, 50);
 * - „g8c” (R4,002, adică Ø8,004, interior la 18) la (100, 100): Ø8 la 0,01, deci în grupul lui „g8”, și cel mai de sus;
 * - un dreptunghi și un „D” (un arc și o linie): nu sunt cercuri;
 * - „pereche” la (200, 150): două cercuri R5, la (0, 0) cu interior la 18 și la (20, 0) fără operație.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const op = (nod: string, f: FormaDoc, o: Partial<Operatie>): Operatie => ({ ...operatieImplicita(nod, f), ...o });
const cerc = (raza: number): FormaDoc => ({ tip: 'cerc', raza });

function document(): Document {
  const d = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const piesa = (id: string, forma: FormaDoc, operatii: Operatie[]) => ({ id, operatii, radacina: { tip: 'element' as const, id: 'e', matrice: { ...ID }, forma } });
  const dr: FormaDoc = { tip: 'dreptunghi', latime: 20, inaltime: 10, razaColt: 0 };
  return {
    ...d,
    piese: [
      piesa('g8', cerc(4), [op('e', cerc(4), { adancime: 18 })]),
      piesa('g8a', cerc(4), [op('e', cerc(4), { adancime: 6 })]),
      piesa('g10', cerc(5), []),
      piesa('g8c', cerc(4.002), [op('e', cerc(4.002), { adancime: 18 })]),
      piesa('dr', dr, [op('e', dr, {})]),
      piesa('semi', { tip: 'cale', inchis: true, varfuri: [{ p: { x: -5, y: 0 }, s: { tip: 'A', bulge: 1 } }, { p: { x: 5, y: 0 }, s: { tip: 'L' } }] }, []),
      {
        id: 'pereche', operatii: [op('x', cerc(5), { adancime: 18 })], radacina: {
          tip: 'grup', id: 'g', matrice: { ...ID }, copii: [
            { tip: 'element', id: 'x', matrice: { ...ID }, forma: cerc(5) },
            { tip: 'element', id: 'y', matrice: { ...ID, e: 20 }, forma: cerc(5) },
          ],
        },
      },
    ],
    foi: [{
      ...f, instante: [
        { id: 'i1', piesa: 'g8', x: 20, y: 20, rotire: 0 },
        { id: 'i2', piesa: 'g8', x: 60, y: 20, rotire: 0 },
        { id: 'i3', piesa: 'g8', x: 20, y: 60, rotire: 0 },
        { id: 'i4', piesa: 'g8', x: 60, y: 60, rotire: 0 },
        { id: 'i5', piesa: 'g8a', x: 100, y: 20, rotire: 0 },
        { id: 'i6', piesa: 'g10', x: 150, y: 50, rotire: 0 },
        { id: 'i7', piesa: 'g8c', x: 100, y: 100, rotire: 0 },
        { id: 'i8', piesa: 'dr', x: 200, y: 20, rotire: 0 },
        { id: 'i9', piesa: 'semi', x: 250, y: 50, rotire: 0 },
        { id: 'i10', piesa: 'pereche', x: 200, y: 150, rotire: 0 },
      ],
    }],
  };
}

const aproape = (a: number, b: number, m = ''): void => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} ≠ ${b}`);

test('cercul elementului; un dreptunghi și un „D” nu sunt cercuri', () => {
  const el = elementeFoaie(document(), 0);
  const c = cercElement(el.find((e) => e.instanta === 'i6')!);
  assert.ok(c);
  aproape(c.centru.x, 150); aproape(c.centru.y, 50); aproape(c.raza, 5);
  assert.equal(cercElement(el.find((e) => e.instanta === 'i8')!), null);
  assert.equal(cercElement(el.find((e) => e.instanta === 'i9')!), null);
});

test('grupurile: același diametru (la 0,01) și aceeași tăiere; în ordinea primului cerc', () => {
  const g = gauriFoaie(document(), 0);
  assert.equal(g.length, 4);
  // Ø8 prin: cele patru „g8” și „g8c” (Ø8,004); cel ales, cel mai de sus: (100, 100).
  assert.equal(g[0]!.cercuri.length, 5);
  assert.equal(g[0]!.diametru, 8);
  assert.deepEqual(g[0]!.taiere, { fel: 'interior', adancime: 18, prin: true });
  aproape(g[0]!.ales.centru.x, 100); aproape(g[0]!.ales.centru.y, 100);
  // Ø8 adânc 6: doar „g8a”.
  assert.equal(g[1]!.cercuri.length, 1);
  assert.deepEqual(g[1]!.taiere, { fel: 'interior', adancime: 6, prin: false });
  // Ø10 fără tăiere: „g10” și cercul fără operație al perechii; cel ales, cel mai de sus: (220, 150).
  assert.equal(g[2]!.cercuri.length, 2);
  assert.equal(g[2]!.diametru, 10);
  assert.equal(g[2]!.taiere, null);
  aproape(g[2]!.ales.centru.x, 220); aproape(g[2]!.ales.centru.y, 150);
  // Ø10 prin: cercul cu operație al perechii.
  assert.equal(g[3]!.cercuri.length, 1);
  assert.deepEqual(g[3]!.taiere, { fel: 'interior', adancime: 18, prin: true });
  aproape(g[3]!.ales.centru.x, 200);
});

test('la aceeași înălțime, cel ales e cel mai din stânga', () => {
  const doc = document();
  const f = doc.foi[0]!;
  // Întâi cel din dreapta (i2, la 60), apoi cel din stânga (i1, la 20): alegerea nu ține de ordinea pe foaie.
  const fara = { ...doc, foi: [{ ...f, instante: ['i2', 'i1'].map((id) => f.instante.find((i) => i.id === id)!) }] };
  const g = gauriFoaie(fara, 0);
  assert.equal(g.length, 1);
  aproape(g[0]!.ales.centru.x, 20);
});

test('o foaie care nu există: niciun grup', () => {
  assert.deepEqual(gauriFoaie(document(), 2), []);
});
