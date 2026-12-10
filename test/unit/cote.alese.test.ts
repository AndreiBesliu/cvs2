import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alegeCota, comutaCota, stareCote } from '../../src/ui/coteVedere.ts';

/** Mai multe cote alese (ADR 0331 §3, felia 10.4↑u): Shift + clic adaugă sau scoate; un clic simplu le uită pe celelalte. */
test('Shift + clic: adaugă, scoate; scoasă prima, îi ia locul următoarea; alt clic sau altă foaie le uită', () => {
  alegeCota('f', null);
  comutaCota('f', 'a');
  assert.deepEqual([stareCote().aleasa, stareCote().alteAlese], [{ foaie: 'f', id: 'a' }, []]);
  comutaCota('f', 'b');
  comutaCota('f', 'c');
  assert.deepEqual(stareCote().alteAlese, ['b', 'c']);
  comutaCota('f', 'b');
  assert.deepEqual(stareCote().alteAlese, ['c']);
  comutaCota('f', 'b');
  // Prima scoasă: următoarea (c) devine referința, b rămâne aleasă.
  comutaCota('f', 'a');
  assert.deepEqual([stareCote().aleasa, stareCote().alteAlese], [{ foaie: 'f', id: 'c' }, ['b']]);
  // Pe altă foaie: o alegere nouă, singură.
  comutaCota('g', 'x');
  assert.deepEqual([stareCote().aleasa, stareCote().alteAlese], [{ foaie: 'g', id: 'x' }, []]);
  comutaCota('g', 'y');
  // Un clic simplu (chiar pe aceeași cotă) le uită pe celelalte.
  alegeCota('g', 'x');
  assert.deepEqual([stareCote().aleasa, stareCote().alteAlese], [{ foaie: 'g', id: 'x' }, []]);
  alegeCota('g', null);
  assert.equal(stareCote().aleasa, null);
});
