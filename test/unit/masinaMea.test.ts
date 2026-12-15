/**
 * „Mașina mea” (ADR 0295, felia 28.9↑a): alegerile ferestrei exportului ținute în browser (`cncvs2.masina`), pentru toate
 * proiectele: postul, unitățile, schimbarea sculei, originea XY0, Z0, Z-ul sigur și parcarea, supracursa cu bifa ei și `$$`-ul
 * lipit. Citirea merge câmp cu câmp: un câmp stricat ia implicita lui, nu le strică pe celelalte; o schimbare ține doar o
 * valoare bună, iar una greșită lasă valoarea de dinainte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHEIE_MASINA, cuSchimbare, LUNGIME_SETARI_MASINA, MASINA_IMPLICITA, masinaDin, textMasina, type MasinaMea,
} from '../../src/app/masinaMea.ts';

const ATELIER: MasinaMea = {
  post: 'grblhal', unitati: 'inch', strategie: 'fisiere-separate', origine: 'centru', z0: 'jos',
  aer: { zSigur: '12,5', parcare: 'punct', x: '-10', y: '250,5' }, supracursa: '0,3', prinFoaie: false,
  setari: '$110=3000.000\n$111=3000.000\n$112=600.000',
};

test('implicitele sunt fereastra de azi: GRBL 1.1, mm, stânga-jos, sus, Z sigur 5, fără parcare, fără supracursă', () => {
  assert.equal(CHEIE_MASINA, 'cncvs2.masina');
  assert.deepEqual(MASINA_IMPLICITA, {
    post: 'grbl-11', unitati: 'mm', strategie: null, origine: 'stanga-jos', z0: 'sus',
    aer: { zSigur: '5', parcare: 'nu', x: '0', y: '0' }, supracursa: '0', prinFoaie: true, setari: '',
  });
  // Nimic ținut (prima pornire, stocarea goală): implicitele.
  assert.deepEqual(masinaDin(null), MASINA_IMPLICITA);
});

test('dus-întors: ce se scrie se citește înapoi la fel, cu versiunea în text', () => {
  const t = textMasina(ATELIER);
  assert.equal((JSON.parse(t) as { v: unknown }).v, 1);
  assert.deepEqual(masinaDin(t), ATELIER);
});

test('un text stricat, altă versiune sau altceva decât un obiect dau implicitele', () => {
  for (const t of ['{', '', 'null', '[]', '"grbl-11"', '7', JSON.stringify({ ...ATELIER, v: 2 }), JSON.stringify({ ...ATELIER })]) {
    assert.deepEqual(masinaDin(t), MASINA_IMPLICITA, t.slice(0, 40));
  }
});

test('câmp cu câmp: unul stricat ia implicita lui, celelalte rămân', () => {
  const cu = (x: Record<string, unknown>): MasinaMea => masinaDin(JSON.stringify({ v: 1, ...ATELIER, ...x }));
  const fara = <K extends keyof MasinaMea>(k: K): MasinaMea => ({ ...ATELIER, [k]: MASINA_IMPLICITA[k] });
  assert.deepEqual(cu({ post: 'Mach 3; rm -rf' }), fara('post'));
  assert.deepEqual(cu({ post: 42 }), fara('post'));
  assert.deepEqual(cu({ unitati: 'cm' }), fara('unitati'));
  assert.deepEqual(cu({ strategie: 'm7' }), fara('strategie'));
  assert.deepEqual(cu({ origine: 'mijloc' }), fara('origine'));
  assert.deepEqual(cu({ z0: 'masa' }), fara('z0'));
  assert.deepEqual(cu({ supracursa: '2,5' }), fara('supracursa'));
  assert.deepEqual(cu({ supracursa: '-1' }), fara('supracursa'));
  assert.deepEqual(cu({ supracursa: 0.3 }), fara('supracursa'));
  assert.deepEqual(cu({ prinFoaie: 'nu' }), fara('prinFoaie'));
  assert.deepEqual(cu({ setari: 5 }), fara('setari'));
  assert.deepEqual(cu({ setari: 'x'.repeat(LUNGIME_SETARI_MASINA + 1) }), fara('setari'));
  // Aerul se ține întreg: un Z sigur în afara marginilor (1–100) sau un punct de parcare de necitit îl dau pe cel implicit.
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, zSigur: '0,5' } }), fara('aer'));
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, zSigur: '101' } }), fara('aer'));
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, x: '-10500' } }), fara('aer'));
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, y: 'abc' } }), fara('aer'));
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, parcare: 'masa' } }), fara('aer'));
  assert.deepEqual(cu({ aer: 'sus' }), fara('aer'));
  // Fără punct ales, X și Y nu se judecă (fereastra nu le arată), dar rămân texte.
  assert.deepEqual(cu({ aer: { zSigur: '7', parcare: 'origine', x: 'abc', y: '' } }), { ...ATELIER, aer: { zSigur: '7', parcare: 'origine', x: 'abc', y: '' } });
  assert.deepEqual(cu({ aer: { zSigur: '7', parcare: 'nu', x: 3, y: '' } }), fara('aer'));
  // Strategia lipsă e cea a postului (null), ca în fereastră.
  assert.deepEqual(cu({ strategie: null }), fara('strategie'));
  // Marginile bune trec: supracursa 0 și 2, Z sigur 1 și 100, parcarea ±10 000.
  assert.deepEqual(cu({ supracursa: '2' }).supracursa, '2');
  assert.deepEqual(cu({ supracursa: '0' }).supracursa, '0');
  assert.deepEqual(cu({ aer: { zSigur: '1', parcare: 'punct', x: '-10000', y: '10000' } }).aer, { zSigur: '1', parcare: 'punct', x: '-10000', y: '10000' });
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, zSigur: '100' } }).aer.zSigur, '100');
});

test('o schimbare ține doar valorile bune; una greșită lasă valoarea de dinainte', () => {
  const m = cuSchimbare(MASINA_IMPLICITA, { origine: 'centru', supracursa: '0,5' });
  assert.equal(m.origine, 'centru');
  assert.equal(m.supracursa, '0,5');
  assert.equal(m.post, 'grbl-11');
  // Un text încă greșit (în timp ce omul scrie) nu se ține.
  assert.equal(cuSchimbare(m, { supracursa: '' }).supracursa, '0,5');
  assert.equal(cuSchimbare(m, { supracursa: '3' }).supracursa, '0,5');
  assert.deepEqual(cuSchimbare(m, { aer: { zSigur: '', parcare: 'nu', x: '0', y: '0' } }).aer, MASINA_IMPLICITA.aer);
  // O schimbare bună lângă una greșită: cea bună se ține.
  const n = cuSchimbare(m, { z0: 'jos', supracursa: 'abc' });
  assert.equal(n.z0, 'jos');
  assert.equal(n.supracursa, '0,5');
  // Fără nicio valoare bună nouă, același obiect (ascultătorii nu se trezesc degeaba).
  assert.equal(cuSchimbare(m, { supracursa: 'abc' }), m);
  assert.equal(cuSchimbare(m, { origine: 'centru' }), m);
  // `$$` se ține cum e lipit, cu golul lui (și gol, la „scoate”), până la marginea de lungime.
  assert.equal(cuSchimbare(m, { setari: ' $110=3000 \n' }).setari, ' $110=3000 \n');
  assert.equal(cuSchimbare(cuSchimbare(m, { setari: '$110=3000' }), { setari: '' }).setari, '');
  assert.equal(cuSchimbare(m, { setari: 'x'.repeat(LUNGIME_SETARI_MASINA + 1) }).setari, '');
  // Toate deodată: mașina atelierului.
  assert.deepEqual(cuSchimbare(MASINA_IMPLICITA, ATELIER), ATELIER);
});

test('lista posturilor din Setări are aceleași id-uri și nume, în aceeași ordine, ca fereastra exportului', async () => {
  const { POSTURI_MASINA } = await import('../../src/app/masinaMea.ts');
  const { POSTURI_EXPORT } = await import('../../src/ui/actiuniExportTipuri.ts');
  assert.deepEqual(POSTURI_MASINA.map(([id, nume]) => [id, nume]), POSTURI_EXPORT.map((p) => [p.id, p.nume]));
});

test('implicitele: `eMasinaImplicita` le recunoaște câmp cu câmp (Setări oprește „Înapoi la implicite” pe ele)', async () => {
  const { eMasinaImplicita } = await import('../../src/app/masinaMea.ts');
  assert.ok(eMasinaImplicita(MASINA_IMPLICITA));
  assert.ok(eMasinaImplicita(masinaDin(textMasina(MASINA_IMPLICITA))));
  for (const k of Object.keys(ATELIER) as (keyof MasinaMea)[]) {
    assert.ok(!eMasinaImplicita({ ...MASINA_IMPLICITA, [k]: ATELIER[k] }), k);
  }
});
