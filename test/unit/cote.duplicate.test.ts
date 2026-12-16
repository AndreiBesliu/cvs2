import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexLume, punctAncora } from '../../src/model/cote.ts';
import { comandaCoteCopiate } from '../../src/model/coteCopiate.ts';
import { documentNou, type Cota, type Document, type LegaturaCota, type LocCota } from '../../src/model/document.ts';
import { jsonCanonic } from '../../src/model/incarcare.ts';
import { anuleaza, istoricNou, type Istoric } from '../../src/model/jurnal.ts';
import '../../src/model/jurnalCote.ts';
import { creeazaRegistru, ruleaza } from '../../src/ui/actiuni.ts';
import { ACTIUNI_DOCUMENT, type ContextDocument } from '../../src/ui/actiuniDocument.ts';
import '../../src/ui/actiuniDocumentCalcul.ts';

/**
 * Ctrl+D duce cotele piesei (ADR 0333 §3, felia 10.4↑z-15, răspunsul 2a): o cotă cu toate capetele pe instanțele duplicate
 * primește o copie legată de copii, mutată cât copia (20, −20), cu linia și textul ei; celelalte rămân doar pe original. Totul
 * într-un singur pas de anulare, cu duplicarea.
 *
 * Documentul: dreptunghiul „p” la i1 (10, 20) și „q” la i2 (200, 20). c1: pe i1, vârfurile 0 și 1; c2: i1 și un capăt liber;
 * c3: între i1 și i2; c4: un fel necunoscut, pe i1.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const leg = (instanta: string, loc: LocCota): LegaturaCota => ({ instanta, nod: 'e', loc, n: 4 });
const v = (instanta: string, k: number, x = 0, y = 0) => ({ x, y, legatura: leg(instanta, { fel: 'varf', k }) });
function document(): Document {
  const d = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const rect = { tip: 'dreptunghi' as const, latime: 100, inaltime: 50, razaColt: 0 };
  const c1: Cota = { id: 'c1', fel: 'orizontala', puncte: [v('i1', 0, 10, 20), v('i1', 1, 110, 20)], linie: { d: -10 }, text: 'L <>' };
  const c2: Cota = { id: 'c2', fel: 'aliniata', puncte: [v('i1', 0), { x: 250, y: 150 }], linie: { d: 5 } };
  const c3: Cota = { id: 'c3', fel: 'orizontala', puncte: [v('i1', 1), v('i2', 0)], linie: { d: -10 } };
  const c4: Cota = { id: 'c4', fel: 'necunoscut', puncte: [v('i1', 0), v('i1', 1)] };
  return {
    ...d,
    piese: [
      { id: 'p', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: rect } },
      { id: 'q', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: rect } },
    ],
    foi: [{ ...f, id: 'f1', instante: [{ id: 'i1', piesa: 'p', x: 10, y: 20, rotire: 0 }, { id: 'i2', piesa: 'q', x: 200, y: 20, rotire: 0 }], cote: [c1, c2, c3, c4] }],
  } as Document;
}
function duplica(doc: Document, sel: string[]): { h: Istoric; sel: readonly string[] } {
  let h = istoricNou(doc);
  let s: readonly string[] = sel;
  const ctx: ContextDocument = { istoric: () => h, scrie: (nou) => { h = nou; }, selectie: () => s, selecteaza: (ids) => { s = ids; } };
  assert.deepEqual(ruleaza(creeazaRegistru(ACTIUNI_DOCUMENT, () => true), 'document.duplica-selectia', ctx), { ok: true });
  return { h, sel: s };
}
const cote = (doc: Document) => doc.foi[0]?.cote ?? [];

test('Ctrl+D pe o piesă: cota ei se copiază pe copie, legată și mutată cu (20, −20); restul rămân doar pe original', () => {
  const doc = document();
  const { h, sel } = duplica(doc, ['i1']);
  assert.equal(sel.length, 1);
  const copie = sel[0]!;
  assert.deepEqual(cote(h.doc).map((c) => c.id), ['c1', 'c2', 'c3', 'c4', 'c5']);
  const c5 = cote(h.doc)[4]!;
  assert.equal(c5.fel, 'orizontala');
  assert.deepEqual(c5.linie, { d: -10 });
  assert.equal(c5.text, 'L <>');
  assert.deepEqual(c5.puncte?.map((a) => [a.x, a.y, a.legatura?.instanta, a.legatura?.loc]), [
    [30, 0, copie, { fel: 'varf', k: 0 }], [130, 0, copie, { fel: 'varf', k: 1 }],
  ]);
  const lume = indexLume(h.doc, 0);
  assert.deepEqual(c5.puncte?.map((a) => punctAncora(a, lume).stare), ['legata', 'legata']);
  // Originalul nu se atinge.
  assert.equal(jsonCanonic(cote(h.doc)[0]), jsonCanonic(cote(doc)[0]));
  // Un singur pas: anularea pune totul la loc.
  assert.equal(h.trecut.length, 1);
  assert.equal(jsonCanonic({ ...anuleaza(h).doc, rev: doc.rev }), jsonCanonic(doc));
});

test('Ctrl+D pe ambele piese: și cota dintre ele se copiază, între copii; fără cote de copiat, nicio comandă', () => {
  const doc = document();
  const { h, sel } = duplica(doc, ['i1', 'i2']);
  assert.deepEqual(cote(h.doc).map((c) => c.id), ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']);
  const [a, b] = sel;
  assert.deepEqual(cote(h.doc)[5]?.puncte?.map((x) => x.legatura?.instanta), [a, b]);
  assert.equal(comandaCoteCopiate(doc, 'f1', new Map([['i9', 'i10']]), 20, -20), null);
  assert.equal(comandaCoteCopiate(doc, 'f1', new Map(), 20, -20), null);
});
