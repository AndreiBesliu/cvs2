import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importInBazin, ImportAnulat, ImportNeincarcat, ImportOprit, TERMEN_IMPORT_MS } from '../../src/jobs/bazinImport.ts';
import type { CerereImport } from '../../src/jobs/calculImport.ts';
import { imagineaPentruFoaie, previzualizare } from '../../src/ui/actiuniImportCalcul.ts';

/**
 * Plasa de sub plafoanele ușilor (ADR 0157, feliile 3.Bx-6 și 3.Bx-7): citirea PDF, EPS și DXF stă într-un worker oprit la
 * un termen. În Node nu există `Worker`, deci aici îl înlocuiește unul fals, care răspunde, tace sau cade.
 */

/** Ce face workerul fals după ce primește cererea. Fără „neincarcat”, întâi spune „gata” (scriptul a pornit). */
type Fel = 'tace' | 'raspunde' | 'refuza' | 'cade' | 'necitibil' | 'neincarcat';
type Purtare = Fel | ((c: CerereImport) => { readonly raspuns: unknown } | 'tace');

function cuWorkerFals<T>(fel: Purtare, f: (w: { opriri: number; cereri: CerereImport[] }) => Promise<T>): Promise<T> {
  const w = { opriri: 0, cereri: [] as CerereImport[] };
  class Fals {
    onmessage: ((e: { data: unknown }) => void) | null = null;
    onerror: ((e: { message: string; preventDefault(): void }) => void) | null = null;
    onmessageerror: (() => void) | null = null;
    postMessage(c: CerereImport): void {
      w.cereri.push(c);
      queueMicrotask(() => {
        if (fel !== 'neincarcat') this.onmessage?.({ data: { gata: true } });
        if (typeof fel === 'function') {
          const r = fel(c);
          if (r !== 'tace') this.onmessage?.({ data: { ok: true, raspuns: r.raspuns } });
          return;
        }
        if (fel === 'raspunde') this.onmessage?.({ data: { ok: true, raspuns: { ok: true, probe: c.fel } } });
        if (fel === 'refuza') this.onmessage?.({ data: { ok: false, motiv: 'Error: greșeală din cititor', stiva: 'Error: greșeală din cititor\n    at cititor (pdf.ts:1:1)' } });
        if (fel === 'cade' || fel === 'neincarcat') this.onerror?.({ message: fel === 'cade' ? 'Script error' : '', preventDefault() {} });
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
const fisier = (nume: string, text: string) => ({ nume, octeti: new TextEncoder().encode(text) });
const FISIERE = [fisier('a.dxf', '0\nSECTION\n'), fisier('a.eps', '%!PS-Adobe-3.0 EPSF-3.0\n'), fisier('a.pdf', '%PDF-1.7\n')];

test('răspunsul workerului trece mai departe, iar workerul e oprit', () => cuWorkerFals('raspunde', async (w) => {
  assert.deepEqual(await importInBazin(cerere), { ok: true, probe: 'dxf' });
  assert.equal(w.opriri, 1);
  assert.equal(w.cereri.length, 1);
}));

test('termenul implicit e de 60 s', () => {
  assert.equal(TERMEN_IMPORT_MS, 60_000);
});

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

test('un worker căzut după pornire sau cu mesaj necitibil dă ImportOprit; unul care n-a pornit, ImportNeincarcat', async () => {
  for (const fel of ['cade', 'necitibil'] as const) {
    await cuWorkerFals(fel, async (w) => {
      await assert.rejects(importInBazin(cerere, { termenMs: 10_000 }), ImportOprit, fel);
      assert.equal(w.opriri, 1, fel);
    });
  }
  await cuWorkerFals('neincarcat', async () => {
    await assert.rejects(importInBazin(cerere, { termenMs: 10_000 }), ImportNeincarcat);
  });
});

test('o greșeală a cititorului rămâne greșeală, cu stiva ei din worker', () => cuWorkerFals('refuza', async () => {
  await assert.rejects(importInBazin(cerere), (e: Error) => !(e instanceof ImportOprit)
    && e.message === 'Error: greșeală din cititor' && (e.stack ?? '').includes('at cititor (pdf.ts:1:1)'));
}));

test('fereastra de import primește „termen” la un worker căzut și „neincarcat” la unul care nu pornește, pe DXF, EPS și PDF', async () => {
  for (const [fel, cod, detaliu] of [['cade', 'plafon', 'termen'], ['neincarcat', 'neincarcat', undefined]] as const) {
    for (const f of FISIERE) {
      await cuWorkerFals(fel, async (w) => {
        const r = await previzualizare(f, { pxPeTol: 96, limba: 'ro' });
        assert.ok(!r.ok, f.nume);
        assert.deepEqual([r.cod, (r as { detaliu?: string }).detaliu], [cod, detaliu], f.nume);
        assert.equal(w.cereri[0]?.fel, f.nume.slice(2), f.nume);
      });
    }
  }
});

test('o citire nouă oprește workerul pe DXF, EPS și PDF, cu „anulat”, nu cu o eroare', { timeout: 20_000 }, async () => {
  for (const f of FISIERE) {
    await cuWorkerFals('tace', async (w) => {
      const c = new AbortController();
      const p = previzualizare(f, { pxPeTol: 96, limba: 'ro', semnal: c.signal });
      setImmediate(() => { c.abort(); });
      const r = await p;
      assert.deepEqual([r.ok, !r.ok && r.cod], [false, 'anulat'], f.nume);
      assert.equal(w.opriri, 1, f.nume);
    });
  }
});

/** Un PDF fără vectori, dar cu o imagine: ușa cere apoi imaginea paginii, în al doilea worker, care tace. */
const paginaScanata = (c: CerereImport) => (c.fel === 'pdf' ? { raspuns: { ok: false, cod: 'gol', imagini: 1, avertismente: {}, pagini: 1 } } : 'tace' as const);

test('și citirea imaginii paginii unui PDF se oprește la anulare, din previzualizare și pentru foaie', { timeout: 20_000 }, async () => {
  const f = fisier('a.pdf', '%PDF-1.7\n');
  for (const cere of [
    async (semnal: AbortSignal) => {
      const r = await previzualizare(f, { pxPeTol: 96, limba: 'ro', semnal });
      assert.deepEqual([r.ok, !r.ok && r.cod], [false, 'anulat']);
    },
    async (semnal: AbortSignal) => { assert.equal(await imagineaPentruFoaie(f, { semnal }), null); },
  ]) {
    await cuWorkerFals(paginaScanata, async (w) => {
      const c = new AbortController();
      const p = cere(c.signal);
      // Anularea vine după ce a pornit cererea imaginii.
      const pas = (): void => {
        if (w.cereri.some((x) => x.fel === 'imagine-pdf')) c.abort();
        else setImmediate(pas);
      };
      setImmediate(pas);
      await p;
      assert.equal(w.opriri, w.cereri.length);
    });
  }
});

test('în Node, fără worker, citirea merge în proces, pe o copie a cererii', async (ctx) => {
  const copii = ctx.mock.method(globalThis, 'structuredClone');
  const o = { fel: 'eps', octeti: new TextEncoder().encode('%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 10 10\n0 0 moveto 10 0 lineto stroke\n') } as const;
  const r = await importInBazin(o);
  assert.ok(r.ok);
  assert.ok(copii.mock.calls.some((x) => x.arguments[0] === o));
});
