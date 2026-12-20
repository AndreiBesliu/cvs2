import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { tintaFocusAspect } from '../../src/app/aspectFocus.ts';
import { LATIME_TELEFON } from '../../src/app/pornireTelefon.ts';

test('Aspectul: focusul pe aranjamentul ales; pe unul oprit („în curând”), pe primul oferit (28.2↑-23)', () => {
  assert.equal(tintaFocusAspect('clasic', ['modern', 'clasic', 'atelier']), 'clasic');
  assert.equal(tintaFocusAspect('pasi', ['modern', 'clasic', 'atelier']), 'modern');
  assert.equal(tintaFocusAspect('clasic', ['atelier', 'modern']), 'atelier');
  assert.equal(tintaFocusAspect('modern', [] as string[]), undefined);
});

test('Clasicul și carcasa citesc telefonul cu aceeași interogare: niciun gol între 40 și 40,0625 rem (28.2↑-23)', () => {
  const css = readFileSync('src/ui/clasic.css', 'utf8');
  const interogari = [...css.matchAll(/@media\s+([^{]+?)\s*\{/g)].map((m) => m[1]);
  assert.ok(interogari.length > 0);
  for (const q of interogari) assert.equal(q, `not ${LATIME_TELEFON}`, `interogarea „${q}” din clasic.css`);
});
