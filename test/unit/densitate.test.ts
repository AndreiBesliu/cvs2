/**
 * Felia 28.1↑v-3: urmărirea densității de pixeli (`src/ui/densitate.ts`), cu un `matchMedia` fals. La o schimbare a
 * densității: interogarea veche își scoate ascultătorul, se pune una nouă, pe densitatea nouă, și pleacă un singur `resize`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

interface Interogare {
  readonly media: string;
  ascultatori: Set<() => void>;
  addEventListener(tip: string, f: () => void): void;
  removeEventListener(tip: string, f: () => void): void;
}

test('o schimbare a densității reface interogarea pe densitatea nouă și trimite un singur resize', async () => {
  const interogari: Interogare[] = [];
  const trimise: string[] = [];
  const fereastra = { devicePixelRatio: 1, dispatchEvent: (e: Event) => { trimise.push(e.type); return true; } };
  const g = globalThis as unknown as Record<string, unknown>;
  g['window'] = fereastra;
  g['matchMedia'] = (media: string): Interogare => {
    const q: Interogare = {
      media,
      ascultatori: new Set(),
      addEventListener(tip, f) { if (tip === 'change') q.ascultatori.add(f); },
      removeEventListener(tip, f) { if (tip === 'change') q.ascultatori.delete(f); },
    };
    interogari.push(q);
    return q;
  };
  try {
    const { urmaresteDensitatea } = await import('../../src/ui/densitate.ts');
    urmaresteDensitatea();
    urmaresteDensitatea(); // a doua chemare nu mai pune nimic
    assert.equal(interogari.length, 1);
    assert.equal(interogari[0]?.media, '(resolution: 1dppx)');
    assert.equal(interogari[0]?.ascultatori.size, 1);
    // Fereastra mutată pe un monitor cu densitatea 2.
    fereastra.devicePixelRatio = 2;
    for (const f of [...(interogari[0]?.ascultatori ?? [])]) f();
    assert.equal(interogari.length, 2);
    assert.equal(interogari[0]?.ascultatori.size, 0, 'interogarea veche își scoate ascultătorul');
    assert.equal(interogari[1]?.media, '(resolution: 2dppx)');
    assert.equal(interogari[1]?.ascultatori.size, 1);
    assert.deepEqual(trimise, ['resize']);
    // Și înapoi, la 1,5.
    fereastra.devicePixelRatio = 1.5;
    for (const f of [...(interogari[1]?.ascultatori ?? [])]) f();
    assert.equal(interogari[2]?.media, '(resolution: 1.5dppx)');
    assert.deepEqual(trimise, ['resize', 'resize']);
  } finally {
    delete g['window'];
    delete g['matchMedia'];
  }
});
