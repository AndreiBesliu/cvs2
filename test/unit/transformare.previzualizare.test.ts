import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentTransformat, transforma } from '../../src/model/transformare.ts';
import { indexLume, masuraCota, punctAncora } from '../../src/model/cote.ts';
import type { Cota, Document } from '../../src/model/document.ts';
import { cutieElement } from '../../src/model/forme.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * Previzualizarea vie a transformării (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑j): documentul cum ar arăta
 * după o scalare sau o rotire reușită, fără să intre în istoric. Cât se trage de un mâner, formele alese și cotele legate de
 * ele se desenează din el. Valorile sunt pe hârtie: dreptunghiul „p”, 100 × 60, cu colțul stânga-jos în (20, 20), și cercul
 * „c”, R15, cu centrul în (200, 100); cota orizontală „c1” e legată de vârfurile de sus ale dreptunghiului ((20, 80), (120, 80)).
 */
const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const cota: Cota = {
  id: 'c1', fel: 'orizontala', linie: { d: 15 },
  puncte: [
    { x: 20, y: 80, legatura: { instanta: 'p', nod: 'p', loc: { fel: 'varf', k: 3 }, n: 4 } },
    { x: 120, y: 80, legatura: { instanta: 'p', nod: 'p', loc: { fel: 'varf', k: 2 }, n: 4 } },
  ],
};
function document(): Document {
  const d = docDin(STOC,
    { id: 'p', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } },
    { id: 'c', forma: { tip: 'cerc', raza: 15 }, matrice: { ...ID, e: 200, f: 100 } });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  return { ...d, foi: [{ ...f, cote: [cota] }] };
}
const cutia = (d: Document, id: string) => {
  const e = elementeFoaie(d, 0).find((x) => x.instanta === id);
  if (!e) throw new Error(`fără ${id}`);
  return cutieElement(e);
};
const valoarea = (d: Document): number | null => {
  const lume = indexLume(d, 0), c = d.foi[0]?.cote?.[0];
  if (!c) return null;
  return masuraCota(c, (c.puncte ?? []).map((a) => punctAncora(a, lume)), lume);
};

test('scalarea: forma aleasă e cea de după, celelalte rămân chiar aceleași; cota legată măsoară forma nouă', () => {
  const d = document();
  assert.equal(valoarea(d), 100, 'înainte');
  const r = transforma(d, 0, ['p'], { fel: 'scalare', sx: 2, sy: 1.5, ancora: { x: 20, y: 20 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  const p = documentTransformat(d, 0, r);
  assert.deepEqual(cutia(p, 'p'), { minX: 20, minY: 20, maxX: 220, maxY: 110 }, 'de două ori mai lat, o dată și jumătate mai înalt, din colț');
  assert.equal(valoarea(p), 200, 'cota urmează vârfurile de sus');
  // Documentul de la care s-a pornit e neatins.
  assert.deepEqual(cutia(d, 'p'), { minX: 20, minY: 20, maxX: 120, maxY: 80 });
  assert.equal(valoarea(d), 100);
  // Ce nu s-a transformat rămâne același obiect (nimic copiat degeaba la fiecare cadru).
  assert.equal(p.piese.find((x) => x.id === 'c'), d.piese.find((x) => x.id === 'c'));
  assert.equal(p.foi[0]?.instante.find((x) => x.id === 'c'), d.foi[0]?.instante.find((x) => x.id === 'c'));
  assert.equal(p.foi[0]?.cote, d.foi[0]?.cote);
  assert.deepEqual(p.foi[0]?.instante.map((x) => x.id), ['p', 'c'], 'ordinea instanțelor rămâne');
  assert.deepEqual(p.piese.map((x) => x.id), ['p', 'c'], 'și a pieselor');
});

test('rotirea: instanța aleasă se rotește în jurul centrului; piesele rămân aceleași obiecte', () => {
  const d = document();
  const r = transforma(d, 0, ['p'], { fel: 'rotire', unghi: 90, centru: { x: 20, y: 20 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  const p = documentTransformat(d, 0, r);
  const c = cutia(p, 'p');
  // În jurul colțului (20, 20), cu 90° trigonometric: (x, y) → (20 − (y − 20), 20 + (x − 20)).
  assert.ok(Math.abs(c.minX - -40) < 1e-9 && Math.abs(c.maxX - 20) < 1e-9 && Math.abs(c.minY - 20) < 1e-9 && Math.abs(c.maxY - 120) < 1e-9, JSON.stringify(c));
  assert.equal(p.piese, d.piese, 'rotirea nu schimbă piesele');
  assert.equal(valoarea(p), 0, 'vârfurile de sus ajung unul sub altul: orizontala măsoară zero');
});

test('o foaie care nu există, sau un rezultat fără nimic, lasă documentul chiar același', () => {
  const d = document();
  assert.equal(documentTransformat(d, 5, { ok: true, instante: [], piese: [] }), d);
  assert.equal(documentTransformat(d, 0, { ok: true, instante: [], piese: [] }), d);
  // Și cu un rezultat plin: pe o foaie care nu există nu e nimic de arătat.
  const r = transforma(d, 0, ['p'], { fel: 'scalare', sx: 2, sy: 2, ancora: { x: 20, y: 20 } });
  assert.ok(r.ok);
  if (r.ok) assert.equal(documentTransformat(d, 5, r), d);
});
