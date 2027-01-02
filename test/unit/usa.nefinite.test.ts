/**
 * Ușa refuză ce nu se mai poate salva (felia 3.Bv, ADR 0155): un număr nefinit oriunde în document (un câmp necunoscut cu
 * `1e999`, venit dintr-un fișier scris de alt program, devine Infinity, iar `jsonCanonic` cade la fiecare salvare) și un
 * `rev` peste 2⁵², care n-ar mai lăsa loc reviziilor următoare.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { incarca, jsonCanonic } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { docDin, ID } from './ajutor-document.ts';
import { categoriiO, verificaO, verificaV1, verificaV10, verificaV2, verificaV3 } from '../oracles/document.ts';
import { CAZURI_0155 } from '../oracles/document.cazuri.ts';

const doc = docDin({ latime: 100, inaltime: 100, grosime: 10 }, { id: 'e1', matrice: ID, forma: { tip: 'cerc', raza: 5 } });
/** Documentul ca text, cu `__X__` înlocuit de `text`: ca la citirea unui fișier. */
const din = (x: unknown, text: string): unknown => JSON.parse(JSON.stringify(x).replace('"__X__"', text));
const motiv = (brut: unknown): string => {
  const r = incarcaCurent(brut);
  assert.ok(r && !r.ok, 'ușa a primit documentul');
  return r.motiv;
};

test('un număr nefinit într-un câmp necunoscut, oriunde ar fi, e refuzat', () => {
  const [p] = doc.piese, [f] = doc.foi;
  const cazuri: Record<string, unknown> = {
    'pe document': { ...doc, altceva: '__X__' },
    'adânc într-un câmp necunoscut': { ...doc, altceva: { a: [1, { b: '__X__' }] } },
    'pe o piesă': { ...doc, piese: [{ ...p, nota: '__X__' }] },
    'pe stocul foii': { ...doc, foi: [{ ...f, stoc: { ...f!.stoc, nota: ['__X__'] } }] },
  };
  for (const [nume, x] of Object.entries(cazuri)) {
    for (const text of ['1e999', '-1e999']) assert.match(motiv(din(x, text)), /nefinit/, `${nume} ${text}`);
    // Martorul: cu un număr finit, documentul trece și se poate serializa.
    const r = incarcaCurent(din(x, '1e308'));
    assert.ok(r?.ok, nume);
    if (r.ok) jsonCanonic(r.doc);
  }
});

test('un număr nefinit dintr-un document vechi (v1), migrat, e refuzat', () => {
  const v1 = { schema: 1, rev: 0, foaie: { latime: 100, inaltime: 100, grosime: 10 }, elemente: [], autor: '__X__' };
  const r = incarca(din(v1, '1e999'));
  assert.ok(!r.ok && /nefinit/.test(r.motiv), JSON.stringify(r));
  assert.ok(incarca(din(v1, '1')).ok);
});

test('rev: cel mult 2⁵², ca reviziile următoare să rămână întregi siguri', () => {
  assert.ok(incarcaCurent({ ...doc, rev: 2 ** 52 })?.ok);
  for (const rev of [2 ** 52 + 1, Number.MAX_SAFE_INTEGER]) assert.match(motiv({ ...doc, rev }), /rev/, String(rev));
});

/** Ușa oracolului pentru versiunea cazului; cele curente, prin `verificaO`. */
const oracol = (x: unknown): string[] => ({ 1: verificaV1, 2: verificaV2, 3: verificaV3, 10: verificaV10 }[(x as { schema: number }).schema] ?? verificaO)(x);

test('oracolul documentului (independent) judecă la fel cazurile pe hârtie ale ADR 0155, la fiecare versiune', () => {
  for (const { nume, doc: x, categorie } of CAZURI_0155) {
    const migrat = incarca(x);
    const refuz = oracol(x);
    assert.equal(migrat.ok, categorie === 'v', `ușa: ${nume}`);
    assert.deepEqual(categoriiO(refuz), categorie === 'v' ? [] : [categorie], `oracolul: ${nume}: ${refuz.join('; ')}`);
  }
  // Și prin ușa întreagă a oracolului (lanțul de migrări), nu doar pe contractul versiunii.
  for (const { nume, doc: x, categorie } of CAZURI_0155) assert.equal(verificaO(x).length === 0, categorie === 'v', `verificaO: ${nume}`);
});

test('o listă de sute de mii de numere într-un câmp necunoscut: oracolul judecă, nu cade (felia 3.Bv-3)', () => {
  const x = { ...doc, nota: new Array<number>(300_000).fill(1) };
  assert.ok(incarcaCurent(x)?.ok);
  assert.deepEqual(verificaO(x), []);
  x.nota[299_999] = Infinity;
  assert.deepEqual(verificaO(x), ['[finit] un număr nefinit în document']);
});
