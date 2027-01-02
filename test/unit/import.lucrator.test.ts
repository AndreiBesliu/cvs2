import { test } from 'node:test';
import assert from 'node:assert/strict';

/**
 * Workerul importului (ADR 0157, feliile 3.Bx-6 și 3.Bx-7): spune „gata” la pornire, apoi trimite răspunsul; ce nu se poate
 * trimite (DataCloneError) devine refuz, nu tăcere. `self` e înlocuit aici, fiindcă în Node nu există.
 */
test('workerul anunță pornirea, iar un răspuns care nu se poate trimite devine refuz cu stivă', { timeout: 10_000 }, async () => {
  const trimise: unknown[] = [];
  let sosit = (): void => undefined;
  const al3lea = new Promise<void>((r) => { sosit = r; });
  const fals = {
    onmessage: null as ((e: { data: unknown }) => void) | null,
    postMessage(m: { ok?: boolean }): void {
      if (m.ok === true) throw new DOMException('nu se poate copia', 'DataCloneError');
      trimise.push(m);
      if (trimise.length === 2) sosit();
    },
  };
  (globalThis as { self?: unknown }).self = fals;
  await import('../../src/jobs/lucratorImport.ts');
  assert.deepEqual(trimise, [{ gata: true }]);
  fals.onmessage?.({ data: { fel: 'eps', octeti: new TextEncoder().encode('%!PS-Adobe-3.0 EPSF-3.0\n') } });
  await al3lea;
  const r = trimise[1] as unknown as { ok: boolean; motiv: string; stiva?: string };
  assert.equal(r.ok, false);
  assert.match(r.motiv, /^DataCloneError: /);
  assert.ok(r.stiva);
});
