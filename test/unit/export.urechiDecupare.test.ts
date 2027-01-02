/**
 * Felia 20.2↑a-4: fișa exportului judecă urechile decupării 3D cu marginea lucrării (D + 0,5 mm, ADR 0352 §3): aceeași
 * constantă în fereastră și în lucrare, pragul de o parte și de alta, doar pe decupare (profilul 2D rămâne la D).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PUNTE_MIN_DECUPARE } from '../../src/cam/job.ts';
import { PUNTE_MIN_DECUPARE_RAND, urechiGresite, urechiGresitePeFoi } from '../../src/ui/exportRand.ts';

type RandU = Parameters<typeof urechiGresite>[0];
const rand = (latime: string): RandU => ({
  tip: 'profil', urechi: true, modUrechi: 'egale', adancime: '18', grosimeUreche: '2', latimeUreche: latime, diametruScula: '6',
});

test('marginea punții pe decupare: aceeași în fereastră și în lucrare', () => {
  assert.equal(PUNTE_MIN_DECUPARE_RAND, PUNTE_MIN_DECUPARE);
});

test('urechile decupării, la prag: 6,499 mm cu Ø6, prea scurte (cu semnul decupării); 6,5 mm, bune; pe 2D, 6 mm bune', () => {
  assert.deepEqual(urechiGresite(rand('6,499'), 18, 0, true), [{ fel: 'scurte', latime: 6.499, freza: 6, grosime: 2, decupare: true }]);
  assert.deepEqual(urechiGresite(rand('6'), 18, 0, true), [{ fel: 'scurte', latime: 6, freza: 6, grosime: 2, decupare: true }]);
  assert.deepEqual(urechiGresite(rand('6,5'), 18, 0, true), []);
  assert.deepEqual(urechiGresite(rand('6'), 18, 0, false), []);
  assert.deepEqual(urechiGresite(rand('5,9'), 18, 0), [{ fel: 'scurte', latime: 5.9, freza: 6, grosime: 2 }]);
});

test('pe foi, semnul decupării vine din rând', () => {
  const o = { grosime: 18, valori: {}, decupare3d: true } as unknown as Parameters<typeof urechiGresitePeFoi>[1];
  assert.deepEqual(urechiGresitePeFoi(rand('6,25'), o).map((x) => x.g), [{ fel: 'scurte', latime: 6.25, freza: 6, grosime: 2, decupare: true }]);
  const o2 = { grosime: 18, valori: {} } as unknown as Parameters<typeof urechiGresitePeFoi>[1];
  assert.deepEqual(urechiGresitePeFoi(rand('6,25'), o2).map((x) => x.g), []);
});
