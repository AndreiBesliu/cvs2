import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planseGoale, proiecteleLaPornire } from '../../src/app/pornireTelefon.ts';

/**
 * Pornirea pe telefon (ADR 0371 §5, felia 15.C↑e-5), partea pură: proiectele din cont se arată la pornire doar pe telefon,
 * cu contul deschis și pe o planșă goală (nicio instanță pe nicio foaie); altfel, aplicația pornește cum pornea.
 */

const foaie = (instante: number) => ({ instante: Array.from({ length: instante }, (_, i) => ({ id: `i${i}` })) });

test('planșa goală: nicio instanță pe nicio foaie (o foaie cu ceva pe ea o face plină)', () => {
  assert.equal(planseGoale({ foi: [foaie(0)] }), true);
  assert.equal(planseGoale({ foi: [foaie(0), foaie(0)] }), true);
  assert.equal(planseGoale({ foi: [foaie(1)] }), false);
  assert.equal(planseGoale({ foi: [foaie(0), foaie(2)] }), false);
});

test('proiectele din cont la pornire: doar pe telefon, cu contul deschis, pe o planșă goală', () => {
  assert.equal(proiecteleLaPornire({ telefon: true, cont: true, gol: true }), true);
  for (const [telefon, cont, gol] of [[false, true, true], [true, false, true], [true, true, false], [false, false, false]] as const) {
    assert.equal(proiecteleLaPornire({ telefon, cont, gol }), false, JSON.stringify({ telefon, cont, gol }));
  }
});
