import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexLume, punctAncora } from '../../src/model/cote.ts';
import { documentNou, type Cota, type Document, type Foaie, type LegaturaCota, type LocCota, type Piesa } from '../../src/model/document.ts';
import { jsonCanonic } from '../../src/model/incarcare.ts';
import { istoricNou, type Istoric } from '../../src/model/jurnal.ts';
// Ca în aplicație: un document cu cote vine cu dezlegarea lor înregistrată în jurnal.
import '../../src/model/jurnalCote.ts';
import '../../src/model/jurnalFoi.ts';
import { creeazaRegistru, ruleaza } from '../../src/ui/actiuni.ts';
import { ACTIUNI_DOCUMENT, type ContextDocument } from '../../src/ui/actiuniDocument.ts';
// Ștergerea are calculul la cerere (felia 28.2↑-14), ca acțiunile editării.
import '../../src/ui/actiuniDocumentCalcul.ts';

/**
 * Cotele pleacă odată cu vectorul lor (ADR 0330, cererea owner-ului din 30.11.2026, felia 10.4↑m): „Șterge” (Delete, meniul,
 * bara selecției) scoate, în același pas de anulare, cotele foii care au vreun capăt legat de o formă ștearsă. Cotele
 * celorlalte forme și cele libere rămân neatinse; anularea le întoarce exact, cu forma.
 *
 * Documentul: două dreptunghiuri 100 × 50, „i1” la (10, 20) și „i2” la (150, 20). Cotele:
 * c1, orizontală, cu amândouă capetele pe i1; c2, aliniată, între centrul lui i1 și centrul lui i2; c3, orizontală, cu
 * amândouă capetele pe i2; c4, liberă; c5, cu un capăt care a fost pe i1 și e deja dezlegat (forma are alte noduri), celălalt liber.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const leg = (instanta: string, nod: string, loc: LocCota, n = 4): LegaturaCota => ({ instanta, nod, loc, n });
const piesa = (id: string, nod: string): Piesa => ({
  id, operatii: [], radacina: { tip: 'element', id: nod, matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 50, razaColt: 0 } },
});
const COTE: readonly Cota[] = [
  { id: 'c1', fel: 'orizontala', puncte: [{ x: 10, y: 20, legatura: leg('i1', 'e1', { fel: 'varf', k: 0 }) }, { x: 110, y: 20, legatura: leg('i1', 'e1', { fel: 'varf', k: 1 }) }], linie: { d: -10 } },
  { id: 'c2', fel: 'aliniata', puncte: [{ x: 60, y: 45, legatura: leg('i1', 'e1', { fel: 'cutie', i: 4 }) }, { x: 200, y: 45, legatura: leg('i2', 'e2', { fel: 'cutie', i: 4 }) }], linie: { d: 5 } },
  { id: 'c3', fel: 'orizontala', puncte: [{ x: 150, y: 20, legatura: leg('i2', 'e2', { fel: 'varf', k: 0 }) }, { x: 250, y: 20, legatura: leg('i2', 'e2', { fel: 'varf', k: 1 }) }], linie: { d: -10 } },
  { id: 'c4', fel: 'verticala', puncte: [{ x: 5, y: 5 }, { x: 5, y: 95 }], linie: { d: 4 } },
  { id: 'c5', fel: 'aliniata', puncte: [{ x: 12, y: 71, legatura: leg('i1', 'e1', { fel: 'varf', k: 3 }, 7) }, { x: 40, y: 120 }], linie: { d: 5 } },
];
function document(cote: readonly Cota[] = COTE): Document {
  const d = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const foaie: Foaie = {
    ...f,
    instante: [{ id: 'i1', piesa: 'p1', x: 10, y: 20, rotire: 0 }, { id: 'i2', piesa: 'p2', x: 150, y: 20, rotire: 0 }],
    ...(cote.length > 0 ? { cote: cote.map((c) => structuredClone(c)) } : {}),
  };
  return { ...d, piese: [piesa('p1', 'e1'), piesa('p2', 'e2')], foi: [foaie] };
}

function context(doc: Document, foaie?: string): ContextDocument & { h: () => Istoric; sel: () => readonly string[] } {
  let h = istoricNou(doc);
  let sel: readonly string[] = [];
  return {
    istoric: () => h,
    scrie: (nou) => { h = nou; },
    selectie: () => sel,
    selecteaza: (ids) => { sel = ids; },
    ...(foaie ? { foaie: () => foaie } : {}),
    h: () => h,
    sel: () => sel,
  };
}
const registru = () => creeazaRegistru(ACTIUNI_DOCUMENT, () => true);
const cote = (h: Istoric, foaie = 0): readonly Cota[] => h.doc.foi[foaie]?.cote ?? [];
const iduri = (h: Istoric, foaie = 0): string[] => cote(h, foaie).map((c) => c.id);

test('controlul: documentul probei are cotele legate cum spune (c1–c3 legate, c5 dezlegată de noduri)', () => {
  const d = document();
  const lume = indexLume(d, 0);
  const stari = (id: string): string[] => (d.foi[0]?.cote?.find((c) => c.id === id)?.puncte ?? []).map((a) => punctAncora(a, lume).stare);
  assert.deepEqual(stari('c1'), ['legata', 'legata']);
  assert.deepEqual(stari('c2'), ['legata', 'legata']);
  assert.deepEqual(stari('c3'), ['legata', 'legata']);
  assert.deepEqual(stari('c4'), ['libera', 'libera']);
  assert.deepEqual(stari('c5'), ['dezlegata', 'libera']);
});

test('ștearsă forma, pleacă și cotele ei: cele cu vreun capăt pe ea; ale celorlalte forme și cele libere rămân neatinse', () => {
  const d = document();
  const ctx = context(d);
  ctx.selecteaza(['i1']);
  assert.deepEqual(ruleaza(registru(), 'document.sterge-selectia', ctx), { ok: true });
  assert.deepEqual(ctx.h().doc.foi[0]?.instante.map((i) => i.id), ['i2']);
  assert.deepEqual(iduri(ctx.h()), ['c3', 'c4'], 'c1 (pe i1), c2 (între i1 și i2) și c5 (pusă pe i1, dezlegată) au plecat');
  assert.deepEqual(cote(ctx.h())[0], COTE[2], 'cota celeilalte forme, neatinsă');
  assert.deepEqual(cote(ctx.h())[1], COTE[3], 'cota liberă, neatinsă');
  assert.deepEqual(ctx.sel(), []);
});

test('ștergerea formei și a cotelor ei e un singur pas: anularea le întoarce exact, refacerea le scoate din nou', () => {
  const d = document();
  const ctx = context(d);
  const r = registru();
  ctx.selecteaza(['i1']);
  ruleaza(r, 'document.sterge-selectia', ctx);
  assert.equal(ctx.h().trecut.length, 1, 'un singur pas de anulare');
  assert.equal(ctx.h().doc.rev, d.rev + 1, 'un singur pas și în revizie');
  ruleaza(r, 'istoric.anuleaza', ctx);
  assert.equal(jsonCanonic({ ...ctx.h().doc, rev: d.rev }), jsonCanonic(d), 'anularea întoarce și forma, și cotele, la octet');
  ruleaza(r, 'istoric.reface', ctx);
  assert.deepEqual(iduri(ctx.h()), ['c3', 'c4']);
  assert.deepEqual(ctx.h().doc.foi[0]?.instante.map((i) => i.id), ['i2']);
});

test('mai multe forme șterse deodată: pleacă toate cotele lor; rămâne doar cea liberă, iar foaia fără cote n-are câmpul', () => {
  const ctx = context(document());
  ctx.selecteaza(['i1', 'i2']);
  ruleaza(registru(), 'document.sterge-selectia', ctx);
  assert.deepEqual(iduri(ctx.h()), ['c4']);
  const doarLegate = context(document(COTE.filter((c) => c.id !== 'c4')));
  doarLegate.selecteaza(['i1', 'i2']);
  ruleaza(registru(), 'document.sterge-selectia', doarLegate);
  assert.equal('cote' in (doarLegate.h().doc.foi[0] ?? {}), false, 'fără nicio cotă rămasă, foaia n-are câmpul `cote`');
});

test('forma cealaltă: ștearsă i2, rămân cotele lui i1, cea liberă și cea dezlegată; c2 (între ele) pleacă', () => {
  const ctx = context(document());
  ctx.selecteaza(['i2']);
  ruleaza(registru(), 'document.sterge-selectia', ctx);
  assert.deepEqual(iduri(ctx.h()), ['c1', 'c4', 'c5']);
});

test('fără cote ale formei șterse, pasul e ștergerea de până acum: nicio comandă a cotelor', () => {
  const faraCote = context(document([]));
  faraCote.selecteaza(['i1']);
  ruleaza(registru(), 'document.sterge-selectia', faraCote);
  assert.equal(faraCote.h().trecut.at(-1)?.tip, 'sterge');
  const doarAltele = context(document(COTE.filter((c) => c.id === 'c3' || c.id === 'c4')));
  doarAltele.selecteaza(['i1']);
  ruleaza(registru(), 'document.sterge-selectia', doarAltele);
  assert.equal(doarAltele.h().trecut.at(-1)?.tip, 'sterge', 'cotele altor forme nu cer nicio comandă');
  assert.deepEqual(iduri(doarAltele.h()), ['c3', 'c4']);
});

test('doar foaia pe care se șterge (aici, a doua): cotele altei foi, chiar cu același id de instanță în legătură, rămân', () => {
  const d = document();
  const f = d.foi[0];
  assert.ok(f);
  const straina: Cota = { id: 'x1', fel: 'aliniata', puncte: [{ x: 1, y: 2, legatura: leg('i1', 'e1', { fel: 'varf', k: 0 }) }, { x: 30, y: 40 }], linie: { d: 5 } };
  const prima: Foaie = { ...f, id: 'foaia-0', instante: [], cote: [straina] };
  const ctx = context({ ...d, foi: [prima, f] }, f.id);
  ctx.selecteaza(['i1']);
  ruleaza(registru(), 'document.sterge-selectia', ctx);
  assert.deepEqual(iduri(ctx.h(), 1), ['c3', 'c4'], 'foaia activă, a doua');
  assert.deepEqual(cote(ctx.h(), 0), [straina], 'cota primei foi, neatinsă');
});
