import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entitatiCote, type OptiuniCote } from '../../src/io/coteExport.ts';
import { exportaVectori, type CoteCerute } from '../../src/io/exportVectori.ts';
import { felCunoscut, PUNCTE_COTA, valoareCota } from '../../src/model/cote.ts';
import { desenCota, desenPozitie, formatImplicit, STIL_IMPLICIT } from '../../src/model/desenCota.ts';
import { VERSIUNE_SCHEMA, type Cota, type Document } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';

/**
 * Felul `pozitie` al unei cote (ADR 0331 §4, documentul v46), pe hârtie: valoarea (coordonata punctului pe axă față de zero,
 * cu semn), ușa (axa, numărul punctelor, cotul liniei), desenul (liniile mereu desenate, și cu extensiile oprite) și exportul
 * DXF ca DIMENSION ordinate (felul 6; 64 la o poziție pe X).
 *
 * Foaia 300 × 200, un dreptunghi 100 × 20 în origine. Stilul implicit: golul 1, cifra de 3,5.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
function document(cote: unknown[], schema: number = VERSIUNE_SCHEMA): Document {
  const brut = {
    schema, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'element', id: 'e', matrice: ID, forma: { tip: 'dreptunghi', latime: 100, inaltime: 20, razaColt: 0 } }, operatii: [] }],
    foi: [{ id: 'f', stoc: { latime: 300, inaltime: 200, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }], cote }],
  };
  const d = incarca(structuredClone(brut));
  if (!d.ok) throw new Error(`documentul nu trece de ușă: ${d.motiv}`);
  return d.doc;
}
const motivUsa = (cote: unknown[]): string => {
  try { document(cote); return 'trece'; } catch (e) { return (e as Error).message; }
};
const motivUsaV45 = (cote: unknown[]): string => {
  try { document(cote, 45); return 'trece'; } catch (e) { return (e as Error).message; }
};
const X: Cota = { id: 'px', fel: 'pozitie', axa: 'x', puncte: [{ x: 100, y: 20 }], linie: { d: 30 } };
const Y: Cota = { id: 'py', fel: 'pozitie', axa: 'y', puncte: [{ x: 100, y: 20 }, { x: 40, y: 5 }], linie: { d: -25, u: 3 } };
/** X al lui (100, 20) față de zero-ul (150, 0): −50, cu semn, în DIMENSION și în DXF. */
const N: Cota = { id: 'pn', fel: 'pozitie', axa: 'x', puncte: [{ x: 100, y: 20 }, { x: 150, y: 0 }], linie: { d: 30 } };
const optiuni = (): OptiuniCote => ({ stil: STIL_IMPLICIT, format: formatImplicit(true), ca: 'text' });
const aproape = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9;
const lang = (p: { x: number; y: number } | undefined, x: number, y: number): boolean => p !== undefined && aproape(p.x, x) && aproape(p.y, y);

test('felul: cunoscut, cu un punct (zero = originea foii) sau doi (zero ales)', () => {
  assert.ok(felCunoscut('pozitie'));
  assert.deepEqual(PUNCTE_COTA.pozitie, [1, 2]);
});

test('documentul v46: ușa primește cotele de poziție doar de la v46; un v45 care le are e o ciocnire, refuzată de migrare', () => {
  assert.ok(VERSIUNE_SCHEMA >= 46, `schema ${VERSIUNE_SCHEMA}`);
  assert.equal(document([X, Y]).foi[0]!.cote!.length, 2);
  // Un v45 fără cote de poziție urcă (prin v46) până la versiunea curentă doar cu numărul; cu una, oricare ar fi forma ei, e
  // refuzat cu motivul migrării v45 → v46.
  assert.equal(document([], 45).schema, VERSIUNE_SCHEMA);
  assert.match(motivUsaV45([X]), /cota v45 px de pe foaia f are felul „pozitie”, pe care v46 îl folosește: nu e un document v45 valid/);
  assert.match(motivUsaV45([{ id: 'h', fel: 'orizontala', puncte: [{ x: 0, y: 0 }, { x: 10, y: 0 }], linie: { d: 5 } }, { ...Y, axa: 'z' }]), /cota v45 py .*nu e un document v45 valid/);
});

test('valoarea: coordonata pe axă față de zero, cu semn; fără axă bună, nimic', () => {
  assert.equal(valoareCota(X, [{ x: 100, y: 20 }]), 100);
  assert.equal(valoareCota({ ...X, axa: 'y' }, [{ x: 100, y: 20 }]), 20);
  assert.equal(valoareCota(Y, [{ x: 100, y: 20 }, { x: 40, y: 5 }]), 15);
  assert.equal(valoareCota({ ...X, axa: 'x' }, [{ x: 10, y: 0 }, { x: 40, y: 5 }]), -30);
  assert.equal(valoareCota({ ...X, axa: 'z' }, [{ x: 100, y: 20 }]), null);
  assert.equal(valoareCota(X, [{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }]), null);
});

test('ușa: pozițiile bune trec; axa greșită, trei puncte, cotul nefinit sau peste plafon, refuzate cu motivul', () => {
  assert.equal(motivUsa([X, Y]), 'trece');
  assert.match(motivUsa([{ ...X, axa: 'z' }]), /axa unei cote de poziție e x sau y/);
  assert.match(motivUsa([{ ...X, axa: undefined }]), /axa unei cote de poziție/);
  assert.match(motivUsa([{ ...X, puncte: [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }] }]), /pozitie are 1 sau 2 puncte, nu 3/);
  assert.match(motivUsa([{ ...X, linie: { d: 3, u: 'cot' } }]), /linie\.u e cotul liniei/);
  assert.match(motivUsa([{ ...X, linie: { d: 3, u: 1e12 } }]), /linie\.u e cotul liniei/);
});

test('desenul: același cu al părții pure; liniile se desenează și cu extensiile oprite (sunt toată cota)', () => {
  const d = desenCota(X, [{ x: 100, y: 20 }], STIL_IMPLICIT, '100');
  assert.deepEqual(d, desenPozitie('x', { x: 100, y: 20 }, 30, 0, STIL_IMPLICIT, '100'));
  assert.ok(d && d.bucati.length === 1 && lang(d.bucati[0]![0], 100, 21) && lang(d.bucati[0]![1], 100, 50));
  const fara = desenCota(X, [{ x: 100, y: 20 }], { ...STIL_IMPLICIT, extensii: false }, '100');
  assert.ok(fara && fara.bucati.length === 1);
  assert.equal(desenCota({ ...X, axa: 'z' }, [{ x: 100, y: 20 }], STIL_IMPLICIT, '100'), null);
});

test('DIMENSION ordinate, pe hârtie: zero (10), punctul (13), capătul liniei (14); 64 doar pe X; măsura cu semn', () => {
  const [x, y] = entitatiCote(document([X, Y]), 0, optiuni()).definitii;
  assert.ok(x && y);
  assert.deepEqual([x.tip, x.steaguri, x.masura, x.text, x.element], [6, 96, 100, '100', 'px']);
  assert.ok(lang(x.puncte[10], 0, 0) && lang(x.puncte[13], 100, 20) && lang(x.puncte[14], 100, 50));
  assert.deepEqual([y.tip, y.steaguri, y.masura, y.text], [6, 32, 15, '15']);
  // Y la stânga (d = −25), cu cotul de 3 pe axă: capătul în (75, 23).
  assert.ok(lang(y.puncte[10], 40, 5) && lang(y.puncte[13], 100, 20) && lang(y.puncte[14], 75, 23));
  const [n] = entitatiCote(document([N]), 0, optiuni()).definitii;
  assert.ok(n);
  assert.deepEqual([n.tip, n.steaguri, n.masura, n.text], [6, 96, -50, '-50']);
  assert.ok(lang(n.puncte[10], 150, 0) && lang(n.puncte[13], 100, 20) && lang(n.puncte[14], 100, 50));
});

test('DXF ca DIMENSION: AcDbOrdinateDimension, 70 = 6 + 32 (+ 64 pe X), cu punctele 13 și 14', () => {
  const cerute: CoteCerute = { ...optiuni(), strat: { nume: 'COTE', culoare: '#000000', grosime: 0.18 }, dxf: 'dimension' };
  const f = exportaVectori(document([X, Y]), 0, 'dxf', false, cerute).text;
  assert.match(f, /\n70\n102\n71\n5\n42\n100\n1\n100\n3\nCNCVS2\n100\nAcDbOrdinateDimension\n13\n100\n23\n20\n33\n0\n14\n100\n24\n50\n34\n0\n/);
  assert.match(f, /\n70\n38\n71\n5\n42\n15\n1\n15\n3\nCNCVS2\n100\nAcDbOrdinateDimension\n13\n100\n23\n20\n33\n0\n14\n75\n24\n23\n34\n0\n/);
  // Semnul rămâne în măsură (42) și în textul scris (1).
  const g = exportaVectori(document([N]), 0, 'dxf', false, cerute).text;
  assert.match(g, /\n70\n102\n71\n5\n42\n-50\n1\n-50\n3\nCNCVS2\n100\nAcDbOrdinateDimension\n13\n100\n23\n20\n33\n0\n14\n100\n24\n50\n34\n0\n/);
});
