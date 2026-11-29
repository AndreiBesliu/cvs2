import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteSetariPanza, SETARI_PANZA_IMPLICITE, textSetariPanza } from '../../src/app/setariPanza.ts';

/** Setările pânzei (felia 10.4↑j): previzualizarea vie a transformării e pornită implicit; orice text stricat dă implicitele. */
test('implicit, previzualizarea vie e pornită; citită înapoi exact, cu versiunea în text', () => {
  assert.deepEqual(SETARI_PANZA_IMPLICITE, { previzualizare: true });
  assert.deepEqual(citesteSetariPanza(null), { previzualizare: true });
  const text = textSetariPanza({ previzualizare: false });
  assert.equal((JSON.parse(text) as { v: number }).v, 1);
  assert.deepEqual(citesteSetariPanza(text), { previzualizare: false });
  assert.deepEqual(citesteSetariPanza(textSetariPanza({ previzualizare: true })), { previzualizare: true });
});

test('un text stricat sau un câmp de alt fel: implicitul', () => {
  for (const t of ['nu e JSON', '[1]', 'null', '{"previzualizare":"nu"}', '{"previzualizare":0}', '{}']) {
    assert.deepEqual(citesteSetariPanza(t), { previzualizare: true }, t);
  }
});
