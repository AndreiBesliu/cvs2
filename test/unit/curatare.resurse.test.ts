/**
 * Curățarea de la pornire (felia 3.Bv-2): când versiunile nu se pot citi (IndexedDB stricat), nimic nu se șterge, iar
 * eroarea de mediu ajunge în jurnalul local, nu la raportor.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { curata } from '../../src/app/curatareResurse.ts';
import type { Jurnal } from '../../src/app/jurnalErori.ts';
import { ro } from '../../src/i18n/mesaje.ro.ts';
import { incarcaLimba } from '../../src/i18n/t.ts';
import { docDin, ID } from './ajutor-document.ts';

await incarcaLimba('ro', async () => ro);

test('versiunile care nu se pot citi: nimic de șters, eroarea de mediu rămâne în jurnalul local', async () => {
  const stricat = (): never => { throw new DOMException('baza e stricată (probă)', 'UnknownError'); };
  let deschideri = 0;
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { databases: async () => [{ name: 'cncvs2-proiecte' }], open: () => { deschideri += 1; return stricat(); } } });
  const local: string[] = [], trimise: string[] = [];
  const jurnal = { adaugaLocala: (_t: string, e: unknown) => { local.push((e as Error).name); }, adauga: (_t: string, e: unknown) => { trimise.push((e as Error).name); } } as unknown as Jurnal;
  const d = docDin({ latime: 100, inaltime: 100, grosime: 10 }, { id: 'e1', matrice: ID, forma: { tip: 'cerc', raza: 5 } });
  await curata(() => d, 'proiect', jurnal);
  assert.deepEqual(trimise, []);
  assert.ok(local.length >= 1 && local.every((n) => n === 'UnknownError'), local.join());
  assert.ok(deschideri <= 2, `curățarea a continuat: ${deschideri} deschideri`);
});
