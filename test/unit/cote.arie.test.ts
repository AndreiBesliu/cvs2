import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ariaRegiunii, masuraForma } from '../../src/model/masuraForma.ts';
import { formatImplicit, scrieArie } from '../../src/model/desenCota.ts';
import { conturCerc, conturDreptunghi } from '../../src/geom/contur.ts';
import { documentNou, type Document } from '../../src/model/document.ts';

/**
 * Aria și perimetrul în Măsoară (ADR 0331 §5, felia 10.4↑x), pe hârtie. Foaia 300 × 200:
 * - „i1”, piesa „p”: dreptunghiul 100 × 60 la (20, 20) cu o gaură, cercul R10 cu centrul în (70, 50): aria 6 000 − 100π,
 *   perimetrul 320 + 20π, cutia (20, 20)–(120, 80);
 * - „i2”, piesa „q”: pătratul 10 × 10 la (65, 45), în gaura lui „p”: aria 100;
 * - „i3”, piesa „l”: o linie deschisă, (150, 50) → (200, 50): nu are arie;
 * - „i4”, piesa „p” din nou, la (150, 100): aceeași formă, pusă a doua oară;
 * - „i5”, piesa „q” din nou, la (30, 30): peste inelul lui „i1” (deci două piese cuprind punctul (35, 35));
 * - „i6”, piesa „m”, la (260, 20): un pătrat 20 × 20 și o linie deschisă înăuntru.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
function document(): Document {
  const d = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
  const f = d.foi[0]!;
  return {
    ...d,
    piese: [
      { id: 'p', operatii: [], radacina: { tip: 'grup', id: 'g', matrice: { ...ID }, copii: [
        { tip: 'element', id: 'r', matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 } },
        { tip: 'element', id: 'c', matrice: { ...ID, e: 50, f: 30 }, forma: { tip: 'cerc', raza: 10 } },
      ] } },
      { id: 'q', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 10, inaltime: 10, razaColt: 0 } } },
      { id: 'l', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 50, y: 0 }, s: { tip: 'L' } }] } } },
      { id: 'm', operatii: [], radacina: { tip: 'grup', id: 'g', matrice: { ...ID }, copii: [
        { tip: 'element', id: 'r', matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 } },
        { tip: 'element', id: 'l', matrice: { ...ID }, forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 5, y: 5 }, s: { tip: 'L' } }, { p: { x: 15, y: 5 }, s: { tip: 'L' } }] } },
      ] } },
    ],
    foi: [{ ...f, instante: [
      { id: 'i1', piesa: 'p', x: 20, y: 20, rotire: 0 },
      { id: 'i2', piesa: 'q', x: 65, y: 45, rotire: 0 },
      { id: 'i3', piesa: 'l', x: 150, y: 50, rotire: 0 },
      { id: 'i4', piesa: 'p', x: 150, y: 100, rotire: 0 },
      { id: 'i5', piesa: 'q', x: 30, y: 30, rotire: 0 },
      { id: 'i6', piesa: 'm', x: 260, y: 20, rotire: 0 },
    ] }],
  };
}
const aproape = (a: number, b: number, tol = 1e-9): boolean => Math.abs(a - b) <= tol;

test('în inelul dreptunghiului: aria fără gaură, perimetrul cu gaura, cutia', () => {
  const m = masuraForma(document(), 0, { x: 100, y: 70 })!;
  assert.equal(m.instanta, 'i1');
  assert.ok(aproape(m.aria, 6000 - 100 * Math.PI, 1e-6), String(m.aria));
  assert.ok(aproape(m.perimetru, 320 + 20 * Math.PI, 1e-6), String(m.perimetru));
  assert.deepEqual(m.cutie, { minX: 20, minY: 20, maxX: 120, maxY: 80 });
});

test('în gaură: piesa din gaură (cea mai mică care îl cuprinde); între gaură și pătrat, nimic', () => {
  const d = document();
  const m = masuraForma(d, 0, { x: 70, y: 50 })!;
  assert.equal(m.instanta, 'i2');
  assert.ok(aproape(m.aria, 100));
  assert.ok(aproape(m.perimetru, 40));
  // În gaură, dar în afara pătratului: nicio regiune.
  assert.equal(masuraForma(d, 0, { x: 62, y: 50 }), null);
});

test('o cale deschisă nu are arie; afară, nimic; a doua punere a piesei se măsoară la locul ei', () => {
  const d = document();
  assert.equal(masuraForma(d, 0, { x: 175, y: 50 }), null);
  assert.equal(masuraForma(d, 0, { x: 280, y: 190 }), null);
  const m = masuraForma(d, 0, { x: 160, y: 110 })!;
  assert.equal(m.instanta, 'i4');
  assert.deepEqual(m.cutie, { minX: 150, minY: 100, maxX: 250, maxY: 160 });
});

test('aria regiunii par-impar: un inel în inel (patru contururi) dă 100 − 64 + 36 − 16', () => {
  const k = [conturDreptunghi(0, 0, 10, 10, 0), conturDreptunghi(1, 1, 8, 8, 0), conturDreptunghi(2, 2, 6, 6, 0), conturDreptunghi(3, 3, 4, 4, 0)];
  assert.ok(aproape(ariaRegiunii(k), 100 - 64 + 36 - 16));
  // Sensul contururilor nu contează.
  assert.ok(aproape(ariaRegiunii([conturCerc(0, 0, 1)]), Math.PI, 1e-9));
});

test('aria scrisă: în pătratul unității cifrelor, cu unitatea mereu', () => {
  const f = { ...formatImplicit(true), zecimale: 2, zerouri: 'taiate' as const };
  assert.equal(scrieArie(6000 - 100 * Math.PI, f), '5685,84 mm²');
  assert.equal(scrieArie(100, { ...f, unitate: 'cm' }), '1 cm²');
  assert.equal(scrieArie(645.16, { ...f, unitate: 'inch', virgula: false }), '1 in²');
  assert.equal(scrieArie(645.16 * 2.5, { ...f, unitate: 'fractii', virgula: false }), '2.5 in²');
});

test('două piese suprapuse: cea mai mică, oricare ar fi ordinea pe foaie; o cale deschisă a piesei nu intră în arie', () => {
  const d = document();
  const m = masuraForma(d, 0, { x: 35, y: 35 })!;
  assert.equal(m.instanta, 'i5');
  assert.ok(aproape(m.aria, 100));
  // Pătratul cu o linie deschisă înăuntru: aria și perimetrul doar ale pătratului.
  const n = masuraForma(d, 0, { x: 270, y: 35 })!;
  assert.equal(n.instanta, 'i6');
  assert.ok(aproape(n.aria, 400) && aproape(n.perimetru, 80));
});

test('aria regiunii nu depinde de ordinea contururilor', () => {
  const k = [conturDreptunghi(3, 3, 4, 4, 0), conturDreptunghi(0, 0, 10, 10, 0), conturDreptunghi(2, 2, 6, 6, 0), conturDreptunghi(1, 1, 8, 8, 0)];
  assert.ok(aproape(ariaRegiunii(k), 100 - 64 + 36 - 16));
});
