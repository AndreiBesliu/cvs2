/**
 * Textul salvat al documentului (felia 3.Bv): aceiași octeți ca `jsonCanonic`, cu piesele și foile neatinse serializate o
 * singură dată (ținute pe obiect).
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { textDocument } from '../../src/app/proiectLocal.ts';
import { jsonCanonic } from '../../src/model/jsonCanonic.ts';
import type { Document } from '../../src/model/document.ts';
import { docDin, ID } from './ajutor-document.ts';

test('textul documentului e JSON-ul canonic, și cu câmpuri necunoscute cu chei ciudate', () => {
  const d = docDin({ latime: 100, inaltime: 100, grosime: 10 }, { id: 'e1', matrice: ID, forma: { tip: 'cerc', raza: 5 } });
  const x = { ...d, 'z"\\': 'é', gol: undefined, __alt: { b: 1, a: [null, true] } } as unknown as Document;
  assert.equal(textDocument(x), jsonCanonic(x));
  assert.deepEqual(JSON.parse(textDocument(x)), JSON.parse(jsonCanonic(x)));
});

test('o piesă neschimbată (același obiect) nu se serializează din nou; una nouă, da', () => {
  const d = docDin({ latime: 100, inaltime: 100, grosime: 10 }, { id: 'e1', matrice: ID, forma: { tip: 'cerc', raza: 5 } });
  textDocument(d);
  let citiri = 0;
  const p = d.piese[0]!;
  // Aceeași piesă, cu un câmp care își numără citirile: ținută, nu se mai citește.
  Object.defineProperty(p, 'numarat', { enumerable: true, configurable: true, get: () => { citiri += 1; return 1; } });
  textDocument(d);
  assert.equal(citiri, 0);
  textDocument({ ...d, piese: [{ ...p }] });
  assert.equal(citiri, 1);
});
