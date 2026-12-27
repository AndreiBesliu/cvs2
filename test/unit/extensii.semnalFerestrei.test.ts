/**
 * Semnalul ferestrelor instalării și bibliotecii (felia 3.Bu-14): sub `StrictMode`, în dezvoltare, React montează, demontează și
 * montează din nou fiecare componentă. Cu controlerul făcut o dată și oprit la demontare (3.Bu-12, 3.Bu-13), semnalul era oprit
 * chiar de la montare, deci instalarea nu făcea nimic în `vite dev` (probele recenzenților, într-o pagină cu `StrictMode`).
 * Aici, ciclul lui React, pas cu pas: montarea, demontarea, montarea din nou.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { semnalFerestrei } from '../../src/extensii/semnalFerestrei.ts';

test('montat, demontat și montat din nou (StrictMode): semnalul de acum e viu; demontarea finală îl oprește', () => {
  const s = semnalFerestrei();
  const d1 = s.monteaza();
  d1();
  assert.equal(s.signal.aborted, true, 'demontarea oprește controlerul de atunci');
  const d2 = s.monteaza();
  assert.equal(s.signal.aborted, false, 'montat din nou: un semnal viu');
  const prins = s.signal;
  d2();
  assert.equal(prins.aborted, true, 'demontarea finală oprește ce a pornit fereastra');
});

test('„Renunță” oprește semnalul de acum; o singură montare (producția) nu-l schimbă', () => {
  const s = semnalFerestrei();
  s.monteaza();
  const prins = s.signal;
  assert.equal(prins.aborted, false);
  s.abort();
  assert.equal(prins.aborted, true);
  assert.equal(s.signal, prins);
});
