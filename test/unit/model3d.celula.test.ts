/**
 * Celula („Precizia”) aleasă singură la import (ADR 0350 §4, felia 20.1↑c): latura mare / 4000, cel puțin 0,05 mm, rotunjită
 * în sus la o valoare din șirul 0,05 / 0,1 / 0,2 / 0,25 / 0,5 (același șir pe fiecare decadă, peste 0,5: 1, 2, 2,5, 5, 10…).
 * Valorile, pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { celulaAutomata, grilaModel, LATURA_MAXIMA } from '../../src/model3d/camp.ts';

test('celula automată: valorile pe hârtie', () => {
  const caz: [number, number][] = [
    [1, 0.05], [100, 0.05], [200, 0.05], [200.4, 0.1], [400, 0.1], [401, 0.2], [800, 0.2], [801, 0.25], [1000, 0.25],
    [1001, 0.5], [2000, 0.5], [2001, 1], [4000, 1], [4001, 2], [8000, 2], [8001, 2.5], [10_000, 2.5], [10_001, 5], [20_001, 10],
  ];
  for (const [L, c] of caz) assert.equal(celulaAutomata([L, L / 3, L / 7]), c, `L = ${L}`);
});

test('celula automată: latura mare decide, pe oricare axă; o cutie goală ori nefinită (și infinită) primește minimul', () => {
  assert.equal(celulaAutomata([10, 900, 5]), 0.25);
  assert.equal(celulaAutomata([10, 5, 900]), 0.05, 'Z nu contează: grila e în plan');
  assert.equal(celulaAutomata([0, 0, 0]), 0.05);
  assert.equal(celulaAutomata([Number.NaN, 1, 1]), 0.05);
  assert.equal(celulaAutomata([Infinity, 1, 1]), 0.05, 'fără buclă fără capăt');
});

test('celula automată: grila iese mereu cel mult 4000 pe latură, deci sub plafonul de 8192', () => {
  for (let L = 0.5; L < 1e6; L *= 1.37) {
    const g = grilaModel([L, L, 1], celulaAutomata([L, L, 1]));
    assert.ok(g.nx <= 4000 && g.nx <= LATURA_MAXIMA, `L = ${L}: ${g.nx}`);
  }
});
