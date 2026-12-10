/**
 * Ce ar ajunge (ADR 0395 §6, felia 21.D↑a): pe fiecare freză atinsă, cât trebuie scoasă în plus din mandrină (mandrina și
 * motorul: cea mai mare lipsă a lor, pe toate operațiile frezei, fiindcă ridicarea mandrinei cu X scade exact cu X lipsa
 * amândurora) și cât de lung ar trebui tăișul (coada: cea mai mare lipsă a ei). Rotunjit în sus la 0,1 mm, ca valoarea
 * spusă să ajungă; un rest sub 1e-7 mm (zgomotul calculului) nu urcă la zecimea următoare. Pe hârtie, fără simulare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { propuneriLungime, zecimeInSus } from '../../src/ui/propuneriColiziune.ts';

type P = 'coada' | 'mandrina' | 'motorul';
const loc = (lipsa: number) => ({ x: 0, y: 0, z: -10, lipsa });
const at = (numar: number, parte: P, lipsa: number, operatie = 'p/o') => ({ numar, parte, operatie, prima: loc(lipsa / 2), maxima: loc(lipsa) });

test('zecimea în sus: 6 → 6, 6,01 → 6,1, 6 + 1e-9 → 6, 0,04 → 0,1, 5,04 → 5,1', () => {
  assert.equal(zecimeInSus(6), 6);
  assert.equal(zecimeInSus(6.01), 6.1);
  assert.equal(zecimeInSus(6 + 1e-9), 6);
  assert.equal(zecimeInSus(0.04), 0.1);
  assert.equal(zecimeInSus(5.04), 5.1);
  assert.equal(zecimeInSus(3.2), 3.2);
});

test('o atingere a mandrinei, lipsa 6: T1, scoasă cu încă 6 mm, nimic despre tăiș', () => {
  assert.deepEqual(propuneriLungime([at(1, 'mandrina', 6)]), [{ numar: 1, scoate: 6 }]);
});

test('mandrina 3,21 pe o operație și motorul 5,04 pe alta, la același T: scoasă cu încă 5,1 (cea mai mare)', () => {
  assert.deepEqual(propuneriLungime([at(2, 'mandrina', 3.21, 'p/a'), at(2, 'motorul', 5.04, 'p/b')]), [{ numar: 2, scoate: 5.1 }]);
});

test('cea mai mare lipsă, oricare ar fi ordinea atingerilor (mandrina 5 întâi, motorul 2 după; coada 4 întâi, 1 după)', () => {
  assert.deepEqual(propuneriLungime([at(4, 'mandrina', 5, 'p/a'), at(4, 'motorul', 2, 'p/b'), at(4, 'coada', 4, 'p/a'), at(4, 'coada', 1, 'p/b')]),
    [{ numar: 4, scoate: 5, tais: 4 }]);
});

test('coada 1,5: un tăiș mai lung cu 1,5; cu mandrina alături, amândouă', () => {
  assert.deepEqual(propuneriLungime([at(3, 'coada', 1.5)]), [{ numar: 3, tais: 1.5 }]);
  assert.deepEqual(propuneriLungime([at(3, 'coada', 1.5), at(3, 'mandrina', 0.3)]), [{ numar: 3, scoate: 0.3, tais: 1.5 }]);
});

test('mai multe freze: câte un rând pe T, în ordinea numerelor', () => {
  const r = propuneriLungime([at(7, 'mandrina', 2), at(1, 'coada', 0.5), at(7, 'mandrina', 4.4, 'p/x'), at(1, 'motorul', 9.99)]);
  assert.deepEqual(r, [{ numar: 1, scoate: 10, tais: 0.5 }, { numar: 7, scoate: 4.4 }]);
});

test('fără atingeri: nimic', () => {
  assert.deepEqual(propuneriLungime([]), []);
});
