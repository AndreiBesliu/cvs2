import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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

test('nicio foaie de stil nu citește „peste telefon” altfel decât ca negația lui: fără 40,0625 rem (28.2↑-25)', () => {
  const css = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.css'));
  assert.ok(css.length > 10);
  for (const f of css) {
    const text = readFileSync(`src/${f}`, 'utf8');
    for (const m of text.matchAll(/@media\s+([^{]+?)\s*\{/g)) {
      const q = m[1]!;
      assert.ok(!/min-width:\s*40(\.\d+)?rem/.test(q), `src/${f}: „${q}” citește telefonul cu min-width; folosește not ${LATIME_TELEFON}`);
    }
  }
});

