/**
 * Bazinul cotelor, la prima cădere (felia 3.By; ADR 0323): un lot căzut oprește celelalte workere (ca la câmpurile modelelor),
 * apoi calculul merge mai departe fără cote, cu același program ca fără bazin. Workerele sunt imitate aici: planul și exportul se
 * fac în proces, primul lot de cote cade, restul nu mai răspund niciodată.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { raspunde } from '../../src/jobs/calculCam.ts';
import { CalculAnulat, exportInBazin } from '../../src/jobs/bazinCam.ts';
import { documentLitofanie, PARAMETRI_LIT } from '../placi/placa-18/genereaza-litofanie.ts';
import { textProgram } from '../../src/post/octeti.ts';
import type { MesajCam, RaspunsMesajCam } from '../../src/jobs/protocolCam.ts';

type Facut = { fel: string; oprit: boolean };

function workereImitate(primulCade: boolean, laCote: () => void = () => {}): { workere: Facut[]; scoate: () => void } {
  const workere: Facut[] = [];
  let cote = 0;
  class Imitat {
    onmessage: ((e: { data: RaspunsMesajCam }) => void) | null = null;
    onerror: ((e: { message: string; preventDefault: () => void }) => void) | null = null;
    onmessageerror: (() => void) | null = null;
    private readonly eu: Facut = { fel: '', oprit: false };
    constructor() { workere.push(this.eu); }
    terminate(): void { this.eu.oprit = true; }
    postMessage(m: MesajCam): void {
      this.eu.fel = m.cerere.fel;
      if (m.cerere.fel === 'cote') {
        const k = cote++;
        if (k === 0 && primulCade) setImmediate(() => this.onerror?.({ message: 'memorie', preventDefault: () => {} }));
        else setImmediate(laCote);
        return;
      }
      void raspunde(structuredClone(m.cerere)).then((r) => {
        if (!this.eu.oprit) this.onmessage?.({ data: { id: m.id, ok: true, raspuns: r.raspuns } as RaspunsMesajCam });
      });
    }
  }
  const vechi = (globalThis as { Worker?: unknown }).Worker;
  (globalThis as { Worker?: unknown }).Worker = Imitat;
  return { workere, scoate: () => { (globalThis as { Worker?: unknown }).Worker = vechi; } };
}

test('primul lot de cote căzut oprește celelalte workere; exportul iese ca fără bazin, octet cu octet', async () => {
  const { doc, resurse } = await documentLitofanie();
  const fara = await exportInBazin(doc, PARAMETRI_LIT, { fireCote: 1 }, resurse);
  assert.ok(fara.ok);
  const { workere, scoate } = workereImitate(true);
  try {
    let loturi = -1;
    const cu = await exportInBazin(doc, PARAMETRI_LIT, { fireCote: 3, pragCote: 0, termenMs: 60_000, laCote: (n) => { loturi = n; } }, resurse);
    assert.equal(workere.filter((w) => w.fel === 'cote').length, 3);
    assert.deepEqual(workere.map((w) => w.oprit), workere.map(() => true), 'un worker al cotelor a rămas pornit');
    assert.equal(loturi, -1);
    assert.ok(cu.ok);
    if (fara.ok && cu.ok) assert.deepEqual(cu.fisiere.map((f) => textProgram(f)), fara.fisiere.map((f) => textProgram(f)));
  } finally {
    scoate();
  }
});

test('anularea apelantului, cu loturile în lucru, le oprește pe toate', async () => {
  const { doc, resurse } = await documentLitofanie();
  const ac = new AbortController();
  const { workere, scoate } = workereImitate(false, () => ac.abort());
  try {
    // Loturile nu răspund niciodată: oprirea vine din semnal, nu din termenul lor.
    const pornit = performance.now();
    await assert.rejects(exportInBazin(doc, PARAMETRI_LIT, { fireCote: 3, pragCote: 0, termenMs: 60_000, semnal: ac.signal }, resurse), CalculAnulat);
    assert.ok(performance.now() - pornit < 10_000, 'anularea a așteptat termenul loturilor');
    assert.equal(workere.filter((w) => w.fel === 'cote').length, 3);
    assert.deepEqual(workere.map((w) => w.oprit), workere.map(() => true));
  } finally {
    scoate();
  }
});

test('un semnal deja anulat nu pornește niciun worker; la capăt, bazinul nu lasă ascultători pe semnal', async () => {
  const { doc, resurse } = await documentLitofanie();
  const anulat = new AbortController();
  anulat.abort();
  const a = workereImitate(false);
  try {
    await assert.rejects(exportInBazin(doc, PARAMETRI_LIT, { fireCote: 3, pragCote: 0, termenMs: 60_000, semnal: anulat.signal }, resurse), CalculAnulat);
    assert.equal(a.workere.length, 0);
  } finally {
    a.scoate();
  }
  const ac = new AbortController();
  const ascultatori = new Set<unknown>();
  const { signal } = ac, adauga = signal.addEventListener.bind(signal), scoate = signal.removeEventListener.bind(signal);
  signal.addEventListener = ((t: string, f: EventListener, o?: AddEventListenerOptions) => { ascultatori.add(f); adauga(t, f, o); }) as typeof signal.addEventListener;
  signal.removeEventListener = ((t: string, f: EventListener) => { ascultatori.delete(f); scoate(t, f); }) as typeof signal.removeEventListener;
  const b = workereImitate(true);
  try {
    const r = await exportInBazin(doc, PARAMETRI_LIT, { fireCote: 3, pragCote: 0, termenMs: 60_000, semnal: signal }, resurse);
    assert.ok(r.ok);
    assert.equal(ascultatori.size, 0);
  } finally {
    b.scoate();
  }
});
