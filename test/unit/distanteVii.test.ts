import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutieMutata, distanteVii, type Cutie } from '../../src/model/distanteVii.ts';

/**
 * Distanțele vii (ADR 0331 §2, felia 10.4↑s), pe hârtie: forma (20..60, 30..50) și vecinii ei; pragul 50 mm.
 */
const forma: Cutie = { minX: 20, minY: 30, maxX: 60, maxY: 50 };

test('până la marginea foii: stânga 20 pe mijlocul vertical (y 40), jos 30 pe mijlocul orizontal (x 40)', () => {
  const d = distanteVii(forma, [], 50);
  assert.deepEqual(d, [
    { axa: 'x', fel: 'foaie', a: { x: 0, y: 40 }, b: { x: 20, y: 40 }, valoare: 20 },
    { axa: 'y', fel: 'foaie', a: { x: 40, y: 0 }, b: { x: 40, y: 30 }, valoare: 30 },
  ]);
});

test('pe margine sau în afara foii: fără linia aceea', () => {
  assert.deepEqual(distanteVii({ minX: 0, minY: 30, maxX: 40, maxY: 50 }, [], 50).map((x) => x.axa), ['y']);
  assert.deepEqual(distanteVii({ minX: -5, minY: -1, maxX: 40, maxY: 50 }, [], 50), []);
});

test('vecinul cel mai apropiat pe X, la dreapta și la stânga; linia la mijlocul suprapunerii pe Y', () => {
  const dreapta: Cutie = { minX: 75, minY: 40, maxX: 90, maxY: 80 }; // 15 mm, suprapunere y 40..50
  const stanga: Cutie = { minX: -40, minY: 0, maxX: 10, maxY: 35 }; // 10 mm, suprapunere y 30..35
  const departe: Cutie = { minX: 200, minY: 30, maxX: 210, maxY: 50 }; // 140 mm, peste prag
  const d = distanteVii(forma, [dreapta, stanga, departe], 50).filter((x) => x.fel === 'vecin');
  assert.deepEqual(d, [{ axa: 'x', fel: 'vecin', a: { x: 10, y: 32.5 }, b: { x: 20, y: 32.5 }, valoare: 10 }]);
  const doar = distanteVii(forma, [dreapta, departe], 50).filter((x) => x.fel === 'vecin');
  assert.deepEqual(doar, [{ axa: 'x', fel: 'vecin', a: { x: 60, y: 45 }, b: { x: 75, y: 45 }, valoare: 15 }]);
});

test('vecinul pe Y, deasupra și dedesubt; fără suprapunere pe cealaltă axă, nimic', () => {
  const sus: Cutie = { minX: 50, minY: 58, maxX: 100, maxY: 70 }; // 8 mm, suprapunere x 50..60
  const jos: Cutie = { minX: 0, minY: 0, maxX: 30, maxY: 10 }; // 20 mm, suprapunere x 20..30
  const piezis: Cutie = { minX: 61, minY: 51, maxX: 70, maxY: 60 }; // doar colțul: fără suprapunere
  const d = distanteVii(forma, [sus, jos, piezis], 50).filter((x) => x.fel === 'vecin');
  assert.deepEqual(d, [{ axa: 'y', fel: 'vecin', a: { x: 55, y: 50 }, b: { x: 55, y: 58 }, valoare: 8 }]);
  assert.deepEqual(distanteVii(forma, [piezis], 50).filter((x) => x.fel === 'vecin'), []);
});

test('pragul: exact la prag se arată, peste nu; atingerea (zero) nu se arată', () => {
  const la50: Cutie = { minX: 110, minY: 30, maxX: 120, maxY: 50 };
  assert.equal(distanteVii(forma, [la50], 50).filter((x) => x.fel === 'vecin').length, 1);
  assert.equal(distanteVii(forma, [la50], 49.9).filter((x) => x.fel === 'vecin').length, 0);
  const lipit: Cutie = { minX: 60, minY: 30, maxX: 80, maxY: 50 };
  assert.equal(distanteVii(forma, [lipit], 50).filter((x) => x.fel === 'vecin').length, 0);
});

test('doi vecini din aceeași parte: cel mai apropiat, oricare ar fi ordinea; vecinul doar de dedesubt', () => {
  const la30: Cutie = { minX: 90, minY: 30, maxX: 100, maxY: 50 };
  const la15: Cutie = { minX: 75, minY: 30, maxX: 85, maxY: 50 };
  for (const alte of [[la30, la15], [la15, la30]]) {
    assert.deepEqual(distanteVii(forma, alte, 50).filter((x) => x.fel === 'vecin').map((x) => x.valoare), [15]);
  }
  const dedesubt: Cutie = { minX: 0, minY: 0, maxX: 30, maxY: 10 }; // 20 mm, suprapunere x 20..30
  assert.deepEqual(distanteVii(forma, [dedesubt], 50).filter((x) => x.fel === 'vecin'),
    [{ axa: 'y', fel: 'vecin', a: { x: 25, y: 10 }, b: { x: 25, y: 30 }, valoare: 20 }]);
});

test('cutia mutată', () => {
  assert.deepEqual(cutieMutata(forma, 5, -10), { minX: 25, minY: 20, maxX: 65, maxY: 40 });
});
