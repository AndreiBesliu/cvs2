import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexLume, punctAncora } from '../../src/model/cote.ts';
import { comenziCoteMutate } from '../../src/model/coteMutate.ts';
import { documentNou, type Cota, type Document, type LegaturaCota, type LocCota } from '../../src/model/document.ts';
import { jsonCanonic } from '../../src/model/incarcare.ts';
import { comenziMutaPeFoaie } from '../../src/model/foiComenzi.ts';
import { anuleaza, executa, istoricNou } from '../../src/model/jurnal.ts';
import '../../src/model/jurnalCote.ts';
import '../../src/model/jurnalFoi.ts';

/**
 * „Mută pe altă foaie” duce cotele piesei (ADR 0333 §4, felia 10.4↑z-13, răspunsul 3a): o cotă cu toate capetele legate de
 * instanțele mutate pleacă odată cu ele, la sfârșitul listei foii țintă, și rămâne legată; una cu un capăt liber sau pe o piesă
 * rămasă stă pe foaia veche și se dezleagă, ca azi. Totul într-un pas de anulare, cu mutarea instanțelor.
 *
 * Documentul: dreptunghiul „p” la i1 (10, 20) și „q” la i2 (200, 20), pe foaia „f1”; foaia „f2” goală, cu o cotă „c9” a ei.
 * c1: pe i1, vârfurile 0 și 1 (pleacă cu i1); c2: i1 și un capăt liber (rămâne); c3: între i1 și i2 (rămâne).
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const leg = (instanta: string, loc: LocCota): LegaturaCota => ({ instanta, nod: 'e', loc, n: 4 });
const v = (instanta: string, k: number) => ({ x: 0, y: 0, legatura: leg(instanta, { fel: 'varf', k }) });
function document(): Document {
  const d = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const rect = { tip: 'dreptunghi' as const, latime: 100, inaltime: 50, razaColt: 0 };
  const c1: Cota = { id: 'c1', fel: 'orizontala', puncte: [v('i1', 0), v('i1', 1)], linie: { d: -10 } };
  const c2: Cota = { id: 'c2', fel: 'aliniata', puncte: [v('i1', 0), { x: 250, y: 150 }], linie: { d: 5 } };
  const c3: Cota = { id: 'c3', fel: 'orizontala', puncte: [v('i1', 1), v('i2', 0)], linie: { d: -10 } };
  const c9: Cota = { id: 'c9', fel: 'verticala', puncte: [{ x: 1, y: 1 }, { x: 1, y: 9 }], linie: { d: 3 } };
  return {
    ...d,
    piese: [
      { id: 'p', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: rect } },
      { id: 'q', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: rect } },
    ],
    foi: [
      { ...f, id: 'f1', instante: [{ id: 'i1', piesa: 'p', x: 10, y: 20, rotire: 0 }, { id: 'i2', piesa: 'q', x: 200, y: 20, rotire: 0 }], cote: [c1, c2, c3] },
      { ...f, id: 'f2', instante: [], cote: [c9] },
    ],
  } as Document;
}
function muta(doc: Document, ids: string[]) {
  const s = new Set(ids);
  const comenzi = [...comenziMutaPeFoaie(doc, s, 'f1', 'f2'), ...comenziCoteMutate(doc, s, 'f1', 'f2')];
  return executa(istoricNou(doc), { tip: 'lot', comenzi });
}
const foaie = (doc: Document, id: string) => {
  const k = doc.foi.findIndex((f) => f.id === id);
  const f = doc.foi[k];
  assert.ok(f);
  return { k, cote: f.cote ?? [] };
};
const stari = (doc: Document, id: string, cid: string) => {
  const { k, cote } = foaie(doc, id);
  const c = cote.find((x) => x.id === cid);
  assert.ok(c, `${cid} pe ${id}`);
  const lume = indexLume(doc, k);
  return (c.puncte ?? []).map((a) => punctAncora(a, lume).stare);
};

test('cota cu toate capetele pe piesa mutată pleacă cu ea, legată; celelalte rămân și se dezleagă', () => {
  const doc = document();
  const h = muta(doc, ['i1']);
  assert.deepEqual(foaie(h.doc, 'f2').cote.map((c) => c.id), ['c9', 'c1']);
  assert.deepEqual(foaie(h.doc, 'f1').cote.map((c) => c.id), ['c2', 'c3']);
  assert.deepEqual(stari(h.doc, 'f2', 'c1'), ['legata', 'legata']);
  assert.deepEqual(stari(h.doc, 'f1', 'c2'), ['dezlegata', 'libera']);
  assert.deepEqual(stari(h.doc, 'f1', 'c3'), ['dezlegata', 'legata']);
  // Un singur pas: anularea pune totul la loc, exact.
  assert.equal(h.trecut.length, 1);
  assert.equal(jsonCanonic({ ...anuleaza(h).doc, rev: doc.rev }), jsonCanonic(doc));
});

test('cu ambele piese mutate, și cota dintre ele pleacă; fără cote de mutat, nicio comandă', () => {
  const doc = document();
  const h = muta(doc, ['i1', 'i2']);
  assert.deepEqual(foaie(h.doc, 'f2').cote.map((c) => c.id), ['c9', 'c1', 'c3']);
  assert.deepEqual(foaie(h.doc, 'f1').cote.map((c) => c.id), ['c2']);
  assert.deepEqual(stari(h.doc, 'f2', 'c3'), ['legata', 'legata']);
  assert.deepEqual(comenziCoteMutate(doc, new Set(['i9']), 'f1', 'f2'), []);
  assert.deepEqual(comenziCoteMutate(doc, new Set(['i1']), 'f1', 'f1'), []);
});
