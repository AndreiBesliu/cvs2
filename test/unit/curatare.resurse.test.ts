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
  // Toate bazele există: o curățare care ar merge mai departe le-ar deschide, ca să șteargă din ele.
  const baze = ['cncvs2-proiecte', 'cncvs2-imagini', 'cncvs2-relief', 'cncvs2-modele'];
  const deschise: string[] = [];
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { databases: async () => baze.map((name) => ({ name })), open: (nume: string) => { deschise.push(nume); return stricat(); } } });
  const local: string[] = [], trimise: string[] = [];
  const jurnal = { adaugaLocala: (_t: string, e: unknown) => { local.push((e as Error).name); }, adauga: (_t: string, e: unknown) => { trimise.push((e as Error).name); } } as unknown as Jurnal;
  const d = docDin({ latime: 100, inaltime: 100, grosime: 10 }, { id: 'e1', matrice: ID, forma: { tip: 'cerc', raza: 5 } });
  await curata(() => d, 'proiect', jurnal);
  assert.deepEqual(trimise, []);
  assert.ok(local.length >= 1 && local.every((n) => n === 'UnknownError'), local.join());
  assert.deepEqual(deschise.filter((n) => n !== 'cncvs2-proiecte' && n !== 'cncvs2-proiecte-lista'), [], 'nicio bază de resurse deschisă');
});
