/**
 * Felia 28.9↑g-7 (ADR 0133, precizarea din 27.12): riscul `gaura` al ordinii omului. O gaură prin foaie a unei piese (`prin`),
 * tăiată înaintea unui rând al altei piese care stă în ea (`inauntru`), cere bifa; o gaură care nu trece prin foaie, nu.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { riscuri, riscuriToate, type RandOrdine } from '../../src/ui/ordineExport.ts';

const r = (piesa: string, latura: RandOrdine['latura'], extra: Partial<RandOrdine> = {}): RandOrdine => ({ piesa, latura, despartire: false, vcarve: null, ...extra });

const RAND = new Map<string, RandOrdine>([
  ['p/gaura', r('p', 'interior', { prin: true, inauntru: ['m/ext', 'm/gravura'] })],
  ['p/ext', r('p', 'exterior', { inauntru: ['m/ext', 'm/gravura'] })],
  ['m/ext', r('m', 'exterior')],
  ['m/gravura', r('m', 'pe-linie')],
]);

test('gaura prin foaie înaintea piesei din ea: riscul `gaura`, cu toate rândurile ei; piesa întâi, niciun risc', () => {
  assert.deepEqual(riscuri(['m/gravura', 'm/ext', 'p/gaura', 'p/ext'], RAND), []);
  assert.deepEqual(riscuri(['p/gaura', 'm/gravura', 'm/ext', 'p/ext'], RAND), [{ fel: 'gaura', a: 1, b: 2, alte: [3] }]);
  // Și o operație a piesei din gaură care nu e exteriorul (gravura) e pusă în pericol; exteriorul lui M înaintea gravurii lui
  // rămâne riscul `exterior` de până acum.
  assert.deepEqual(riscuri(['m/ext', 'p/gaura', 'm/gravura', 'p/ext'], RAND), [{ fel: 'gaura', a: 2, b: 3 }, { fel: 'exterior', a: 1, b: 3 }]);
});

test('o gaură care nu trece prin foaie nu eliberează nimic: niciun risc', () => {
  const fara = new Map(RAND);
  fara.set('p/gaura', r('p', 'interior', { inauntru: ['m/ext', 'm/gravura'] }));
  assert.deepEqual(riscuri(['p/gaura', 'm/gravura', 'm/ext', 'p/ext'], fara), []);
});

test('riscul găurii e separat de al exteriorului aceleiași piese; două găuri ale piesei, un risc, cu locul primei', () => {
  const doua = new Map(RAND);
  doua.set('p/gaura2', r('p', 'interior', { prin: true, inauntru: ['m/gravura'] }));
  assert.deepEqual(riscuri(['p/gaura', 'p/gaura2', 'p/ext', 'm/gravura'], doua), [
    { fel: 'gaura', a: 1, b: 4 },
    { fel: 'exterior', a: 3, b: 4 },
  ]);
});

test('cu „Toate foile”, riscul găurii se spune pe foaia lui, cu locurile din lista ei', () => {
  const { riscuri: rz } = riscuriToate([['m/ext', 'p/ext'], ['p/gaura', 'm/gravura']], () => RAND);
  assert.deepEqual(rz, [{ fel: 'gaura', a: 1, b: 2, foaie: 1 }]);
});
