import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexLume, punctAncora, valoareCota } from '../../src/model/cote.ts';
import { cotaLegataDinNou, TOLERANTA_LEGARE } from '../../src/model/coteLegare.ts';
import { documentNou, type AncoraCota, type Cota, type Document } from '../../src/model/document.ts';
import { surseCote } from '../../src/model/puncteCote.ts';

/**
 * „Leagă din nou” (ADR 0333 §2, felia 10.4↑z-12, răspunsul 1a): fiecare capăt dezlegat se leagă de punctul numit al unei forme
 * aflat exact unde e capătul acum (la cel mult TOLERANTA_LEGARE mm), cu ultimul loc văzut; un capăt fără un astfel de punct
 * rămâne dezlegat, iar unul legat sau liber nu se atinge. Ca după un boolean: forma „p” de la i1 nu mai e, în locul ei e „r”
 * la i3, același dreptunghi 100 × 60 la (10, 20), plus un cerc „q” (raza 15) la i2 (200, 50).
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
function document(): Document {
  const d = documentNou({ latime: 1200, inaltime: 900, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  return {
    ...d,
    piese: [
      { id: 'r', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 60 } } },
      { id: 'q', operatii: [], radacina: { tip: 'element', id: 'c', matrice: { ...ID }, forma: { tip: 'cerc', raza: 15 } } },
    ],
    foi: [{ ...f, instante: [{ id: 'i3', piesa: 'r', x: 10, y: 20, rotire: 0 }, { id: 'i2', piesa: 'q', x: 200, y: 50, rotire: 0 }] }],
  } as Document;
}
/** Un capăt dezlegat: legătura spre instanța ștearsă i1, cu ultimul loc văzut. */
const dezlegat = (x: number, y: number, k = 0): AncoraCota => ({ x, y, legatura: { instanta: 'i1', nod: 'e', loc: { fel: 'varf', k }, n: 4 } });
const cota = (a: AncoraCota, b: AncoraCota): Cota => ({ id: 'k', fel: 'orizontala', puncte: [a, b], linie: { d: 10 }, text: '<> x' });
function leaga(doc: Document, c: Cota) {
  const lume = indexLume(doc, 0);
  return cotaLegataDinNou(c, (c.puncte ?? []).map((a) => punctAncora(a, lume)), surseCote(doc, 0));
}
const stari = (doc: Document, c: Cota) => {
  const lume = indexLume(doc, 0);
  return (c.puncte ?? []).map((a) => punctAncora(a, lume).stare);
};

test('ambele capete dezlegate, pe colțurile formei noi: se leagă de ea, iar cota măsoară ca înainte', () => {
  const doc = document();
  const c = cota(dezlegat(10, 20, 0), dezlegat(110, 20, 1));
  assert.deepEqual(stari(doc, c), ['dezlegata', 'dezlegata']);
  const r = leaga(doc, c);
  assert.ok(r);
  assert.equal(r.legate, 2);
  assert.equal(r.ramase, 0);
  assert.deepEqual(stari(doc, r.cota), ['legata', 'legata']);
  assert.ok(r.cota.puncte?.every((a) => a.legatura?.instanta === 'i3'), 'legate de forma nouă');
  const lume = indexLume(doc, 0);
  assert.equal(valoareCota(r.cota, (r.cota.puncte ?? []).map((a) => punctAncora(a, lume).p)), 100);
  // Restul cotei rămâne (felul, linia, textul).
  assert.equal(r.cota.text, '<> x');
  assert.deepEqual(r.cota.linie, { d: 10 });
  // Cota dată rămâne neatinsă.
  assert.equal(c.puncte?.[0]?.legatura?.instanta, 'i1');
});

test('un capăt fără punct numit acolo rămâne dezlegat; celălalt se leagă', () => {
  const doc = document();
  const r = leaga(doc, cota(dezlegat(10, 20, 0), dezlegat(55, 50, 1)));
  assert.ok(r);
  assert.equal(r.legate, 1);
  assert.equal(r.ramase, 1);
  assert.deepEqual(stari(doc, r.cota), ['legata', 'dezlegata']);
});

test('doar exact acolo (1a): la peste TOLERANTA_LEGARE de colț, capătul rămâne dezlegat', () => {
  const doc = document();
  assert.ok(TOLERANTA_LEGARE <= 0.001);
  const r = leaga(doc, cota(dezlegat(10 + 3 * TOLERANTA_LEGARE, 20, 0), dezlegat(110, 20 + TOLERANTA_LEGARE / 2, 1)));
  assert.ok(r);
  assert.equal(r.legate, 1);
  assert.deepEqual(stari(doc, r.cota), ['dezlegata', 'legata']);
});

test('centrul cercului se leagă ca centru; un capăt legat sau liber nu se atinge; fără capete dezlegate, nimic', () => {
  const doc = document();
  const legat: AncoraCota = { x: 0, y: 0, legatura: { instanta: 'i3', nod: 'e', loc: { fel: 'varf', k: 0 }, n: 4 } };
  const r = leaga(doc, cota(legat, dezlegat(200, 50)));
  assert.ok(r);
  assert.equal(r.legate, 1);
  assert.deepEqual(r.cota.puncte?.[0], legat);
  assert.equal(r.cota.puncte?.[1]?.legatura?.instanta, 'i2');
  assert.equal(r.cota.puncte?.[1]?.legatura?.loc.fel, 'centru');
  assert.equal(leaga(doc, cota(legat, { x: 300, y: 300 })), null);
  // Un capăt liber pe colț nu se leagă (nu era legat: omul l-a vrut liber).
  assert.equal(leaga(doc, cota({ x: 10, y: 20 }, legat)), null);
});
