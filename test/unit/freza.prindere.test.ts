/**
 * Lungimea liberă și coada frezei în „Frezele mele” (ADR 0392 §1, felia 21.A↑b-2): două câmpuri opționale ale frezei din
 * bibliotecă, cu marginile ușii documentului (lungimea liberă în (0, 1 000], coada în (0, 100]); ținute în JSON și în CSV
 * (coloanele `lungime_libera` și `coada`), copiate pe freza din proiect odată cu tăișul și puse înapoi în bibliotecă din copia de
 * pe rând. Potrivirea lor (lungimea liberă față de tăiș, coada față de freză) e a judecății de la export, nu a bibliotecii.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteFisierFreze, COLOANE_CSV, textFisierFreze } from '../../src/io/frezeFisier.ts';
import { sculaDinBiblioteca } from '../../src/model/alegereFreza.ts';
import { frezaDinCopie, frezaImportata, MARGINI_FREZA, problemeFreza, type Freza, type FrezaSalvata } from '../../src/model/freza.ts';
import { operatieInMargini } from '../../src/model/schemaDocument.ts';
import { operatieImplicita } from '../../src/model/document.ts';

const PLATA6: Freza = {
  nume: 'Plată Ø6', fel: 'plata', diametru: 6, tais: 22, taisuri: 2, numar: 2,
  turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40, lungimeLibera: 25, coada: 6,
};
const enc = (s: string): Uint8Array => new TextEncoder().encode(s);

test('marginile: lungimea liberă cât adâncimea unei operații (1 000), coada cât diametrul frezei (100)', () => {
  assert.equal(MARGINI_FREZA.lungimeLibera, 1_000);
  assert.equal(MARGINI_FREZA.coada, 100);
  assert.deepEqual(problemeFreza(PLATA6), {});
  assert.deepEqual(problemeFreza({ ...PLATA6, lungimeLibera: 1_000, coada: 100 }), {});
  assert.deepEqual(problemeFreza({ ...PLATA6, lungimeLibera: 0.001, coada: 0.001 }), {});
  // Lipsă: nimic de judecat (ca tăișul).
  const { lungimeLibera: _l, coada: _c, ...fara } = PLATA6;
  void _l; void _c;
  assert.deepEqual(problemeFreza(fara), {});
});

test('refuzurile, pe câmpul lor: 0, negativ, peste margine, nefinit', () => {
  for (const [v, m] of [[0, 'margini'], [-1, 'margini'], [1_000.001, 'margini'], [Number.NaN, 'lipsa'], [Number.POSITIVE_INFINITY, 'lipsa']] as const) {
    assert.deepEqual(problemeFreza({ ...PLATA6, lungimeLibera: v }), { lungimeLibera: m }, `lungimea liberă ${v}`);
  }
  for (const [v, m] of [[0, 'margini'], [-6, 'margini'], [100.001, 'margini'], [Number.NaN, 'lipsa']] as const) {
    assert.deepEqual(problemeFreza({ ...PLATA6, coada: v }), { coada: m }, `coada ${v}`);
  }
  // Potrivirea nu e a bibliotecii: lungimea liberă sub tăiș și coada mai lată decât freza trec (le judecă exportul).
  assert.deepEqual(problemeFreza({ ...PLATA6, lungimeLibera: 10, coada: 12 }), {});
});

test('o freză adusă din date: câmpurile ca numere rămân; ca text, freza nu are forma bună', () => {
  assert.deepEqual(frezaImportata(PLATA6), PLATA6);
  assert.equal(frezaImportata({ ...PLATA6, lungimeLibera: '25' }), null);
  assert.equal(frezaImportata({ ...PLATA6, coada: null }), null);
});

test('JSON-ul: dus-întors cu lungimea liberă și coada', () => {
  const lista: FrezaSalvata[] = [{ ...PLATA6, id: 'a', rev: 1, schimbatLa: 1 }];
  const r = citesteFisierFreze(enc(textFisierFreze(lista)));
  assert.ok(r.ok);
  assert.deepEqual(r.freze, [PLATA6]);
});

test('CSV-ul: coloanele `lungime_libera` și `coada` (cu virgula zecimală pe `;`), opționale', () => {
  assert.ok((COLOANE_CSV as readonly string[]).includes('lungime_libera'));
  assert.ok((COLOANE_CSV as readonly string[]).includes('coada'));
  const csv = 'nume;fel;diametru;tais;lungime_libera;coada\nPlată Ø6;plata;6;22;25,5;6\nFără prindere;plata;3;12;;\n';
  const r = citesteFisierFreze(enc(csv));
  assert.ok(r.ok);
  assert.equal(r.sarite, 0);
  assert.equal(r.freze[0]!.lungimeLibera, 25.5);
  assert.equal(r.freze[0]!.coada, 6);
  assert.equal(Object.hasOwn(r.freze[1]!, 'lungimeLibera'), false);
  assert.equal(Object.hasOwn(r.freze[1]!, 'coada'), false);
  // O valoare greșită sare freza (judecata ei).
  const rau = citesteFisierFreze(enc('nume;fel;diametru;lungime_libera\nX;plata;6;0\n'));
  assert.ok(rau.ok);
  assert.equal(rau.freze.length, 0);
  assert.equal(rau.sarite, 1);
});

test('copia în proiect: lungimea liberă și coada vin odată cu tăișul și trec de schema documentului (v42)', () => {
  const f: FrezaSalvata = { ...PLATA6, id: 'p6', rev: 3, schimbatLa: 1 };
  const s = sculaDinBiblioteca(f, 4);
  assert.deepEqual(s, {
    numar: 4, nume: 'Plată Ø6', diametru: 6, biblioteca: { id: 'p6', rev: 3 }, regim: { turatie: 18000, avans: 1000, plonjare: 300 },
    tais: 22, lungimeLibera: 25, coada: 6,
  });
  assert.ok(operatieInMargini({ ...operatieImplicita('e', { tip: 'dreptunghi', latime: 30, inaltime: 20, razaColt: 0 }), scula: s }));
  // Fără ele în bibliotecă, fără ele în copie.
  const { lungimeLibera: _l, coada: _c, ...fara } = f;
  void _l; void _c;
  const s2 = sculaDinBiblioteca(fara, 4);
  assert.equal(Object.hasOwn(s2, 'lungimeLibera'), false);
  assert.equal(Object.hasOwn(s2, 'coada'), false);
});

test('pusă înapoi în bibliotecă din copia de pe rând: lungimea liberă și coada rămân', () => {
  const f = frezaDinCopie({ nume: 'Plată Ø6', numar: 2, diametru: 6, tais: 22, lungimeLibera: 25, coada: 6, pas: 3, pasLateral: 2.4 });
  assert.equal(f.lungimeLibera, 25);
  assert.equal(f.coada, 6);
  assert.deepEqual(problemeFreza(f), {});
  const g = frezaDinCopie({ nume: 'Plată Ø6', numar: 2, diametru: 6, pas: 3, pasLateral: 2.4 });
  assert.equal(Object.hasOwn(g, 'lungimeLibera'), false);
  assert.equal(Object.hasOwn(g, 'coada'), false);
});
