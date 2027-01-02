/**
 * Textul salvat al documentului (felia 3.Bv): aceiași octeți ca `jsonCanonic`, cu piesele și foile neatinse serializate o
 * singură dată (ținute pe obiect).
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import v8 from 'node:v8';
import vm from 'node:vm';
import { textDeSalvat, textDocument } from '../../src/app/textDocument.ts';
import { servesteMesajele } from './ajutor-mesaje.ts';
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

test('textele ținute nu cresc cu istoricul: o piesă mare cu 60 de stări în anulare ocupă cât documentul de acum (felia 3.Bv-2)', () => {
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc') as () => void;
  const d = docDin({ latime: 1000, inaltime: 1000, grosime: 10 }, { id: 'e1', matrice: ID, forma: { tip: 'cerc', raza: 5 } });
  const p0 = d.piese[0]!;
  // Aceeași rădăcină mare în fiecare stare (ca `document.aplica-operatii`): istoricul o ține o singură dată.
  const radacina = { tip: 'grup', id: 'g', matrice: ID, copii: Array.from({ length: 4000 }, (_, i) => ({ tip: 'element', id: `c${i}`, matrice: ID, forma: { tip: 'cerc', raza: i + 1 } })) };
  const istoric: unknown[] = [];
  const stare = (k: number): Document => {
    const piesa = { ...p0, radacina, operatii: [], nume: `v${k}` };
    istoric.push(piesa);
    return { ...d, rev: k, piese: [piesa] } as unknown as Document;
  };
  const lungime = textDocument(stare(0)).length;
  gc();
  const inainte = process.memoryUsage().heapUsed;
  for (let k = 1; k <= 60; k++) textDocument(stare(k));
  gc();
  const crestere = process.memoryUsage().heapUsed - inainte;
  assert.ok(istoric.length === 61);
  assert.ok(crestere < 8 * lungime, `heap +${crestere} la un text de ${lungime}`);
});

test('depozitul nu scrie o versiune pe care ușa n-o mai primește: rev peste 2⁵² e refuzat cu motiv pe înțeles (felia 3.Bv-2, 3.Bv-3)', async () => {
  servesteMesajele();
  const d = docDin({ latime: 100, inaltime: 100, grosime: 10 }, { id: 'e1', matrice: ID, forma: { tip: 'cerc', raza: 5 } });
  assert.ok((await textDeSalvat({ ...d, rev: 2 ** 52 })).includes('"rev":4503599627370496'));
  await assert.rejects(textDeSalvat({ ...d, rev: 2 ** 52 + 1 }), (e: Error) => /prea multe revizii|too many revisions/.test(e.message));
});
