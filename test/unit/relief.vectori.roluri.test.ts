/**
 * Rolurile vectorilor pentru relieful din vectori (ADR 0380 §2–§4, răspunsul 1a, felia 21.E↑): în ordinea alegerii, fără
 * relief; profilul e ultima formă aleasă (o singură cale deschisă), calea extrudării cea dinainte (o singură cale, deschisă
 * sau închisă); restul, sărite și numărate.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { roluriVectori, vectoriAlesi } from '../../src/model/vectoriRelief.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const linie = (x0: number, y0: number, x1: number, y1: number) => ({
  tip: 'cale', inchis: false, varfuri: [{ p: { x: x0, y: y0 }, s: { tip: 'L' } }, { p: { x: x1, y: y1 }, s: { tip: 'L' } }],
});

function doc() {
  const relief = { tip: 'relief', nx: 10, ny: 10, celula: 1, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: '0'.repeat(64) }] };
  const r = incarca({
    schema: 32, rev: 0,
    piese: [
      { id: 'pr', operatii: [], radacina: { tip: 'element', id: 'r', matrice: I, forma: relief } },
      { id: 'pa', operatii: [], radacina: { tip: 'element', id: 'a', matrice: I, forma: linie(0, 0, 5, 0) } },
      { id: 'pb', operatii: [], radacina: { tip: 'element', id: 'b', matrice: I, forma: linie(0, 1, 4, 3) } },
      { id: 'pc', operatii: [], radacina: { tip: 'element', id: 'c', matrice: I, forma: { tip: 'cerc', raza: 2 } } },
      { id: 'pd', operatii: [], radacina: { tip: 'element', id: 'd', matrice: I, forma: linie(0, 6, 5, 7) } },
      { id: 'pm', operatii: [], radacina: { tip: 'grup', id: 'm', matrice: I, copii: [
        { tip: 'element', id: 'm1', matrice: I, forma: relief }, { tip: 'element', id: 'm2', matrice: I, forma: linie(0, 8, 5, 9) },
      ] } },
      { id: 'pg', operatii: [], radacina: { tip: 'grup', id: 'g', matrice: I, copii: [
        { tip: 'element', id: 'g1', matrice: I, forma: linie(0, 0, 1, 1) },
        { tip: 'element', id: 'g2', matrice: I, forma: linie(2, 0, 3, 1) },
      ] } },
    ],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [
      { id: 'ir', piesa: 'pr', x: 0, y: 0, rotire: 0 }, { id: 'ia', piesa: 'pa', x: 0, y: 0, rotire: 0 },
      { id: 'ib', piesa: 'pb', x: 0, y: 0, rotire: 0 }, { id: 'ic', piesa: 'pc', x: 9, y: 9, rotire: 0 },
      { id: 'ig', piesa: 'pg', x: 0, y: 0, rotire: 0 }, { id: 'id', piesa: 'pd', x: 0, y: 0, rotire: 0 },
      { id: 'im', piesa: 'pm', x: 0, y: 0, rotire: 0 },
    ] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

test('vectorii aleși: în ordinea alegerii, fără relief și fără dubluri, cu contururile lor', () => {
  const d = doc(), f = d.foi[0];
  // „im” are un relief și o linie: e relieful, deci nu intră printre vectori.
  assert.deepEqual(vectoriAlesi(d, f, ['ib', 'ir', 'im', 'ia', 'ib', 'ic', 'ig', 'inexistent']), [
    { instanta: 'ib', contururi: 1, deschise: 1 }, { instanta: 'ia', contururi: 1, deschise: 1 },
    { instanta: 'ic', contururi: 1, deschise: 0 }, { instanta: 'ig', contururi: 2, deschise: 2 },
  ]);
});

test('rolurile: profilul e ultima formă aleasă, calea cea dinainte; altfel, de ce nu', () => {
  const d = doc(), f = d.foi[0], r = (fel: 'extrudare' | 'spin' | 'turn', alese: string[]) => roluriVectori(fel, vectoriAlesi(d, f, alese));
  assert.deepEqual(r('extrudare', ['ir', 'ia', 'ib']), { ok: true, profil: 'ib', cale: 'ia', caleInchisa: false, sarite: 0 });
  assert.deepEqual(r('extrudare', ['ic', 'ir', 'ib']), { ok: true, profil: 'ib', cale: 'ic', caleInchisa: true, sarite: 0 });
  assert.deepEqual(r('extrudare', ['ia', 'ic', 'ib']), { ok: true, profil: 'ib', cale: 'ic', caleInchisa: true, sarite: 1 });
  assert.deepEqual(r('spin', ['ia', 'ib']), { ok: true, profil: 'ib', sarite: 1 });
  assert.deepEqual(r('turn', ['ir', 'ia']), { ok: true, profil: 'ia', sarite: 0 });
  assert.deepEqual(r('spin', ['ir']), { ok: false, motiv: 'fara-profil' });
  assert.deepEqual(r('spin', ['ib', 'ic']), { ok: false, motiv: 'profil-inchis' });
  assert.deepEqual(r('turn', ['ig']), { ok: false, motiv: 'profil-mai-multe' });
  assert.deepEqual(r('extrudare', ['ib']), { ok: false, motiv: 'fara-cale' });
  assert.deepEqual(r('extrudare', ['ig', 'ib']), { ok: false, motiv: 'cale-mai-multe' });
});

test('rolurile la două șine: profilul e ultima formă aleasă, șinele cele două dinainte, în ordinea alegerii', () => {
  const d = doc(), f = d.foi[0], r = (alese: string[]) => roluriVectori('sine', vectoriAlesi(d, f, alese));
  assert.deepEqual(r(['ir', 'ib', 'id', 'ia']), { ok: true, profil: 'ia', sine: ['ib', 'id'], sarite: 0 });
  assert.deepEqual(r(['ia', 'ib', 'id', 'ia', 'ic']), { ok: false, motiv: 'profil-inchis' });
  assert.deepEqual(r(['ic', 'ia', 'ib', 'id']), { ok: true, profil: 'id', sine: ['ia', 'ib'], sarite: 1 });
  assert.deepEqual(r(['ig', 'ib', 'ia']), { ok: false, motiv: 'sina-mai-multe' });
  assert.deepEqual(r(['ic', 'ib', 'ia']), { ok: false, motiv: 'sina-inchisa' });
  assert.deepEqual(r(['ir', 'ia']), { ok: false, motiv: 'fara-sine' });
  assert.deepEqual(r(['ic']), { ok: false, motiv: 'profil-inchis' });
});
