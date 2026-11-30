import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORII_BARA, CULORI_BARA, SETARI_BARA_IMPLICITE, TARII_BARA, citesteSetariBara, culoareCategorie, eImplicitBara, textSetariBara,
} from '../../src/app/setariBara.ts';

/**
 * Culorile categoriilor din extensia barei (felia 3.Be, cererea owner-ului din 30.11.2026: „elementele din submeniu sa poata
 * avea culori pe fundal in functie de categorie […] configurabil de catre user”), partea pură: ce se ține în browser, cum se
 * citește un text vechi sau stricat și ce culoare are, până la urmă, fiecare categorie.
 */

test('implicit: culorile sunt pornite, fiecare categorie are culoarea ei, toate din paletă și diferite între ele', () => {
  const s = SETARI_BARA_IMPLICITE;
  assert.equal(s.culori, true);
  assert.equal(s.tarie, 'normala');
  const date = CATEGORII_BARA.map((c) => s.categorii[c]);
  for (const x of date) assert.ok(x !== 'fara' && CULORI_BARA.includes(x), String(x));
  assert.equal(new Set(date).size, CATEGORII_BARA.length, 'două categorii cu aceeași culoare nu se mai deosebesc');
  assert.deepEqual(citesteSetariBara(null), s);
  assert.ok(eImplicitBara(s));
});

test('categoriile sunt grupurile extensiei, în ordinea de pe ecran', () => {
  assert.deepEqual(CATEGORII_BARA, ['aliniere', 'oglindire', 'copiere', 'forme', 'taiere', 'verificare', 'vedere']);
});

test('ce se ține se citește la fel (dus-întors), cu versiunea în text', () => {
  const s = { culori: false, tarie: 'puternica' as const, categorii: { ...SETARI_BARA_IMPLICITE.categorii, aliniere: 'rosu' as const, vedere: 'fara' as const } };
  const text = textSetariBara(s);
  assert.equal((JSON.parse(text) as { v: number }).v, 1);
  assert.deepEqual(citesteSetariBara(text), s);
  assert.equal(eImplicitBara(s), false);
  // O singură culoare schimbată, ori doar tăria: nu mai sunt implicitele.
  const i = SETARI_BARA_IMPLICITE;
  assert.equal(eImplicitBara({ ...i, categorii: { ...i.categorii, forme: 'gri' } }), false);
  assert.equal(eImplicitBara({ ...i, tarie: 'discreta' }), false);
  assert.equal(eImplicitBara({ ...i, categorii: { ...i.categorii } }), true);
});

test('un text stricat, alt fel de valoare sau altă versiune: implicitele', () => {
  for (const text of ['', '{', 'null', '[]', '"albastru"', '42', JSON.stringify({ v: 2, culori: false })]) {
    assert.deepEqual(citesteSetariBara(text), SETARI_BARA_IMPLICITE, text);
  }
});

test('fiecare câmp se judecă singur: unul greșit își ia implicitul, celelalte rămân', () => {
  const s = citesteSetariBara(JSON.stringify({ v: 1, culori: 'da', tarie: 'discreta', categorii: { aliniere: 'verde', oglindire: 'mov-inchis', copiere: 7, necunoscuta: 'rosu' } }));
  assert.equal(s.culori, true, 'o bifă care nu e bifă: implicitul');
  assert.equal(s.tarie, 'discreta');
  assert.equal(s.categorii.aliniere, 'verde');
  assert.equal(s.categorii.oglindire, SETARI_BARA_IMPLICITE.categorii.oglindire, 'o culoare din afara paletei');
  assert.equal(s.categorii.copiere, SETARI_BARA_IMPLICITE.categorii.copiere);
  assert.deepEqual(Object.keys(s.categorii).sort(), [...CATEGORII_BARA].sort(), 'o categorie necunoscută nu se ține');
  assert.equal(citesteSetariBara(JSON.stringify({ v: 1, tarie: 'orbitoare' })).tarie, 'normala');
  assert.equal(citesteSetariBara(JSON.stringify({ v: 1, categorii: [] })).categorii.aliniere, SETARI_BARA_IMPLICITE.categorii.aliniere);
});

test('culoarea unei categorii: cea aleasă; fără culori (bifa oprită) sau cu „fără”, niciuna', () => {
  const s = SETARI_BARA_IMPLICITE;
  assert.equal(culoareCategorie(s, 'aliniere'), s.categorii.aliniere);
  assert.equal(culoareCategorie({ ...s, culori: false }, 'aliniere'), null);
  assert.equal(culoareCategorie({ ...s, categorii: { ...s.categorii, forme: 'fara' } }, 'forme'), null);
  assert.equal(culoareCategorie({ ...s, categorii: { ...s.categorii, forme: 'fara' } }, 'taiere'), s.categorii.taiere, 'celelalte rămân');
});

test('paleta și tăriile, cum le arată fereastra Setări', () => {
  assert.deepEqual(CULORI_BARA, ['albastru', 'turcoaz', 'verde', 'galben', 'portocaliu', 'rosu', 'roz', 'violet', 'gri']);
  assert.deepEqual(TARII_BARA, ['discreta', 'normala', 'puternica']);
});
