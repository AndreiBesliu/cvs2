import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutieDesenului, cutieUnita, cutieVie } from '../../src/app/distanteViiCalcul.ts';
import { formaDesenata } from '../../src/app/desenCalcul.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * Cutia distanțelor vii (ADR 0331 §2, felia 10.4↑s-2), pe hârtie: forma desenată, formele alese din documentul gestului
 * (mânerele) și selecția mutată, în ordinea aceasta.
 */
const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const doc = docDin(STOC,
  { id: 'r', forma: { tip: 'dreptunghi', latime: 40, inaltime: 20, razaColt: 0 }, matrice: { ...ID, e: 50, f: 60 } },
  { id: 'c', forma: { tip: 'cerc', raza: 10 }, matrice: { ...ID, e: 200, f: 100 } });
const FARA = { shift: false, ctrl: false, alt: false };

test('desenul: dreptunghiul tras de la (30, 40) la (10, 90) are cutia 10..30 × 40..90; cercul, centrul ± raza', () => {
  assert.deepEqual(cutieDesenului(formaDesenata('dreptunghi', { x: 30, y: 40 }, { x: 10, y: 90 }, 6, 0, FARA)),
    { minX: 10, minY: 40, maxX: 30, maxY: 90 });
  const c = cutieDesenului(formaDesenata('cerc', { x: 100, y: 50 }, { x: 103, y: 54 }, 6, 0, FARA));
  assert.ok(c && Math.abs(c.minX - 95) < 1e-9 && Math.abs(c.maxX - 105) < 1e-9 && Math.abs(c.minY - 45) < 1e-9 && Math.abs(c.maxY - 55) < 1e-9);
  assert.equal(cutieDesenului(null), null);
});

test('unirea cutiilor; fără niciuna, null', () => {
  assert.deepEqual(cutieUnita([{ cutie: { minX: 0, minY: 5, maxX: 10, maxY: 6 } }, { cutie: { minX: -2, minY: 8, maxX: 3, maxY: 20 } }]),
    { minX: -2, minY: 5, maxX: 10, maxY: 20 });
  assert.equal(cutieUnita([]), null);
});

test('desenul câștigă și nu ține nicio selecție (toate formele sunt vecini); o tragere degenerată nu arată nimic', () => {
  const desen = formaDesenata('dreptunghi', { x: 10, y: 10 }, { x: 20, y: 30 }, 6, 0, FARA);
  const v = cutieVie({ desen, previz: doc, selectie: ['r'], indexFoaie: 0, cutie: null, deplasare: { dx: 5, dy: 0 } });
  assert.deepEqual(v, { selectie: [], cutie: { minX: 10, minY: 10, maxX: 20, maxY: 30 } });
  // La apăsare, tragerea are lungimea 0: cu minimul gestului, forma e null (fără el, un dreptunghi de 0 × 0 aruncă).
  assert.equal(formaDesenata('dreptunghi', { x: 10, y: 10 }, { x: 10, y: 10 }, 6, 0.5, FARA), null);
  assert.equal(cutieVie({ desen: null, previz: doc, selectie: ['r'], indexFoaie: 0, cutie: null, deplasare: null }), null);
});

test('mânerele: cutia formelor alese din documentul gestului, fără selecție nimic', () => {
  assert.deepEqual(cutieVie({ desen: undefined, previz: doc, selectie: ['r', 'c'], indexFoaie: 0, cutie: null, deplasare: null }),
    { selectie: ['r', 'c'], cutie: { minX: 50, minY: 60, maxX: 210, maxY: 110 } });
  assert.equal(cutieVie({ desen: undefined, previz: doc, selectie: [], indexFoaie: 0, cutie: null, deplasare: null }), null);
});

test('mutarea: cutia mutată; pe loc (0, 0), nimic', () => {
  const cutie = { minX: 50, minY: 60, maxX: 90, maxY: 80 };
  assert.deepEqual(cutieVie({ desen: undefined, previz: null, selectie: ['r'], indexFoaie: 0, cutie, deplasare: { dx: -5, dy: 2 } }),
    { selectie: ['r'], cutie: { minX: 45, minY: 62, maxX: 85, maxY: 82 } });
  assert.equal(cutieVie({ desen: undefined, previz: null, selectie: ['r'], indexFoaie: 0, cutie, deplasare: { dx: 0, dy: 0 } }), null);
  assert.deepEqual(cutieVie({ desen: undefined, previz: null, selectie: ['r'], indexFoaie: 0, cutie, deplasare: { dx: 0, dy: 3 } })?.cutie,
    { minX: 50, minY: 63, maxX: 90, maxY: 83 });
});
