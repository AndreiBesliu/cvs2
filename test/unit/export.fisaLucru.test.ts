/**
 * Fișa de lucru (ADR 0293, felia 28.8↑u): rândurile ei vin din rezumatul jobului exportat, nu din fereastră. Frezele stau în
 * ordinea montării (a rezumatului), operațiile în ordinea în care începe tăierea lor (tot a rezumatului), fiecare cu timpul
 * lui; numele, freza și adâncimea tăiată ale unei operații vin din fereastră, după cheie. Valorile sunt scrise pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AMPRENTA_FISA, fisaLucru, type IntrareFisa } from '../../src/ui/fisaLucru.ts';

const timp = (secunde: number) => ({ secunde, pauze: 0, taiere: 0, rapide: 0 });

/** Un job pe hârtie: întâi cercul (T2, 40 s), apoi dreptunghiul (T1, 75 s); pornirea și finalul, 5 s; o schimbare de freză. */
const intrare: IntrareFisa = {
  rezumat: {
    ok: true,
    total: timp(120),
    peOperatie: [{ operatie: 'e2/e2', ...timp(40) }, { operatie: 'e1/e1', ...timp(75) }],
    restul: timp(5),
    peScula: [{ numar: 2, nume: 'Plată Ø3', diametru: 3, ...timp(42) }, { numar: 1, nume: 'Plată Ø6', diametru: 6, ...timp(78) }],
    opriri: 1,
    masina: { nume: 'GRBL', sursa: 'implicit', vitezaMaxima: [5000, 5000, 1000], acceleratie: [500, 500, 100] },
    liniiLimitate: 0,
  },
  // În ordinea ferestrei (dreptunghiul întâi): fișa ia ordinea rezumatului, nu pe a hărții.
  operatii: new Map([
    ['e1/e1', { nume: 'dreptunghi 100,00 × 60,00', freza: 'T1 Ø6', adancime: 18.5 }],
    ['e2/e2', { nume: 'cerc R15,00', freza: 'T2 Ø3', adancime: null }],
  ]),
  fisiere: [{ nume: 'cncvs2-stanga-jos.nc', sha256: 'a'.repeat(12) + 'b'.repeat(52) }],
};

test('frezele în ordinea montării, operațiile în ordinea tăierii, fiecare cu timpul ei', () => {
  const f = fisaLucru(intrare);
  assert.deepEqual(f.scule, [
    { nr: 1, numar: 2, nume: 'Plată Ø3', diametru: 3, secunde: 42 },
    { nr: 2, numar: 1, nume: 'Plată Ø6', diametru: 6, secunde: 78 },
  ]);
  assert.deepEqual(f.operatii, [
    { nr: 1, cheie: 'e2/e2', nume: 'cerc R15,00', freza: 'T2 Ø3', adancime: null, secunde: 40 },
    { nr: 2, cheie: 'e1/e1', nume: 'dreptunghi 100,00 × 60,00', freza: 'T1 Ø6', adancime: 18.5, secunde: 75 },
  ]);
  assert.equal(f.restul, 5);
  assert.equal(f.total, 120);
  assert.equal(f.opriri, 1);
});

test('fișierele cu începutul amprentei, cât să se poată compara cu cel din mașină', () => {
  assert.equal(AMPRENTA_FISA, 12);
  assert.deepEqual(fisaLucru(intrare).fisiere, [{ nume: 'cncvs2-stanga-jos.nc', amprenta: 'aaaaaaaaaaaa' }]);
});

test('o operație a rezumatului fără rând în fereastră: cheia ei, fără freză și fără adâncime', () => {
  const f = fisaLucru({ ...intrare, operatii: new Map() });
  assert.deepEqual(f.operatii.map((o) => [o.nume, o.freza, o.adancime]), [['e2/e2', '—', null], ['e1/e1', '—', null]]);
});

test('fără operații în rezumat: fișa are doar frezele și timpul', () => {
  const f = fisaLucru({ ...intrare, rezumat: { ...intrare.rezumat, peOperatie: [] } });
  assert.deepEqual(f.operatii, []);
  assert.equal(f.scule.length, 2);
  assert.equal(f.total, 120);
});
