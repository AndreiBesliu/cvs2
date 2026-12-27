import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importInBazin, ImportAnulat, ImportOprit } from '../../src/jobs/bazinImport.ts';
import type { CerereImport } from '../../src/jobs/calculImport.ts';
import { previzualizare } from '../../src/ui/actiuniImportCalcul.ts';

/**
 * Plasa de sub plafoanele ușilor (ADR 0157, felia 3.Bx-6): citirea PDF, EPS și DXF stă într-un worker oprit la un termen.
 * În Node nu există `Worker`, deci aici îl înlocuiește unul fals, care răspunde, tace sau cade.
 */

type Fel = 'tace' | 'raspunde' | 'refuza' | 'cade' | 'necitibil';

function cuWorkerFals<T>(fel: Fel, f: (w: { opriri: number; cereri: CerereImport[] }) => Promise<T>): Promise<T> {
  const w = { opriri: 0, cereri: [] as CerereImport[] };
  class Fals {
    onmessage: ((e: { data: unknown }) => void) | null = null;
    onerror: ((e: { message: string; preventDefault(): void }) => void) | null = null;
    onmessageerror: (() => void) | null = null;
    postMessage(c: CerereImport): void {
      w.cereri.push(c);
      queueMicrotask(() => {
        if (fel === 'raspunde') this.onmessage?.({ data: { ok: true, raspuns: { ok: true, probe: c.fel } } });
        if (fel === 'refuza') this.onmessage?.({ data: { ok: false, motiv: 'greșeală din cititor' } });
        if (fel === 'cade') this.onerror?.({ message: 'out of memory', preventDefault() {} });
        if (fel === 'necitibil') this.onmessageerror?.();
      });
    }
    terminate(): void { w.opriri++; }
  }
  const g = globalThis as { Worker?: unknown };
  g.Worker = Fals;
  return f(w).finally(() => { delete g.Worker; });
}

const cerere = { fel: 'dxf', octeti: new Uint8Array([1, 2, 3]) } as const;

test('răspunsul workerului trece mai departe, iar workerul e oprit', () => cuWorkerFals('raspunde', async (w) => {
  assert.deepEqual(await importInBazin(cerere), { ok: true, probe: 'dxf' });
  assert.equal(w.opriri, 1);
  assert.equal(w.cereri.length, 1);
}));

test('un worker care tace e oprit la termen, cu ImportOprit', { timeout: 10_000 }, () => cuWorkerFals('tace', async (w) => {
  await assert.rejects(importInBazin(cerere, { termenMs: 20 }), ImportOprit);
  assert.equal(w.opriri, 1);
}));

test('anularea oprește workerul; o cerere deja anulată nu-l mai pornește', () => cuWorkerFals('tace', async (w) => {
  const c = new AbortController();
  const p = importInBazin(cerere, { semnal: c.signal, termenMs: 10_000 });
  c.abort();
  await assert.rejects(p, ImportAnulat);
  assert.equal(w.opriri, 1);
  await assert.rejects(importInBazin(cerere, { semnal: c.signal }), ImportAnulat);
  assert.equal(w.cereri.length, 1);
}));

test('un worker căzut sau cu mesaj necitibil dă ImportOprit; o greșeală a cititorului rămâne greșeală', async () => {
  for (const fel of ['cade', 'necitibil'] as const) {
    await cuWorkerFals(fel, async (w) => {
      await assert.rejects(importInBazin(cerere, { termenMs: 10_000 }), ImportOprit, fel);
      assert.equal(w.opriri, 1, fel);
    });
  }
  await cuWorkerFals('refuza', async () => {
    await assert.rejects(importInBazin(cerere), (e: Error) => !(e instanceof ImportOprit) && e.message === 'greșeală din cititor');
  });
});

test('fereastra de import primește refuzul „termen” la un worker căzut, pe toate ușile: DXF, EPS, PDF', async () => {
  const f = (nume: string, text: string) => ({ nume, octeti: new TextEncoder().encode(text) });
  const fisiere = [f('a.dxf', '0\nSECTION\n'), f('a.eps', '%!PS-Adobe-3.0 EPSF-3.0\n'), f('a.pdf', '%PDF-1.7\n')];
  for (const fisier of fisiere) {
    await cuWorkerFals('cade', async (w) => {
      const r = await previzualizare(fisier, { pxPeTol: 96, limba: 'ro' });
      assert.ok(!r.ok, fisier.nume);
      assert.deepEqual([r.cod, (r as { detaliu?: string }).detaliu], ['plafon', 'termen'], fisier.nume);
      assert.equal(w.cereri[0]?.fel, fisier.nume.slice(2), fisier.nume);
    });
  }
});

test('în Node, fără worker, citirea merge în proces, pe o copie a octeților', async () => {
  const octeti = new TextEncoder().encode('%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 10 10\n0 0 moveto 10 0 lineto stroke\n');
  const r = await importInBazin({ fel: 'eps', octeti });
  assert.ok(r.ok);
  assert.equal(octeti.byteLength > 0, true);
});
