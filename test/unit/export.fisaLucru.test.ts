/**
 * Fișa de lucru (ADR 0293, felia 28.8↑u): rândurile ei vin din rezumatul jobului exportat, nu din fereastră. Frezele stau în
 * ordinea montării (a rezumatului), operațiile în ordinea în care începe tăierea lor (tot a rezumatului), fiecare cu timpul
 * lui; numele, freza și adâncimea tăiată ale unei operații vin din fereastră, după cheie. Valorile sunt scrise pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AMPRENTA_FISA, fisaLucru, paginiFisa, type IntrareFisa } from '../../src/ui/fisaLucru.ts';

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

/*
 * O pagină pe foaie, la „Toate foile” (ADR 0293, 2b, felia 28.8↑y): câte o pagină pe fiecare foaie din arhivă, în ordinea
 * arhivei, fiecare cu frezele, operațiile și timpii rezumatului ei, cu foile identice numite și cu fișierele ei din arhivă,
 * fiecare cu începutul amprentei lui (cel pe care îl vede mașina, nu al arhivei).
 */
const doar = (operatie: string, secunde: number) => ({
  ...intrare.rezumat, total: timp(secunde + 5), peOperatie: [{ operatie, ...timp(secunde) }],
});

test('o pagină pe foaie, în ordinea arhivei, cu rezumatul, foile identice și fișierele ei', () => {
  const pagini = paginiFisa({
    operatii: intrare.operatii,
    foi: {
      arhiva: 'cncvs2-stanga-jos-foile.zip',
      foi: [
        { id: 'f1', nume: 'Foaia 1', identice: ['Foaia 3'], fisiere: ['cncvs2-stanga-jos-foaia-1-x2.nc'], amprente: ['1'.repeat(64)], rezumat: doar('e1/e1', 75) },
        { id: 'f2', nume: 'Foaia 2', identice: [], fisiere: ['F2-T1.nc', 'F2-T2.nc'], amprente: ['2'.repeat(64), '3'.repeat(64)], rezumat: doar('e2/e2', 40) },
      ],
    },
  });
  assert.equal(pagini.length, 2);
  const [p1, p2] = pagini;
  assert.deepEqual([p1!.idFoaie, p1!.numeFoaie, p1!.identice, p1!.arhiva], ['f1', 'Foaia 1', ['Foaia 3'], 'cncvs2-stanga-jos-foile.zip']);
  assert.deepEqual(p1!.fisiere, [{ nume: 'cncvs2-stanga-jos-foaia-1-x2.nc', amprenta: '111111111111' }]);
  assert.deepEqual(p1!.fisa?.operatii.map((o) => [o.cheie, o.freza, o.secunde]), [['e1/e1', 'T1 Ø6', 75]]);
  assert.equal(p1!.fisa?.total, 80);
  assert.deepEqual([p2!.idFoaie, p2!.identice], ['f2', []]);
  assert.deepEqual(p2!.fisiere, [{ nume: 'F2-T1.nc', amprenta: '222222222222' }, { nume: 'F2-T2.nc', amprenta: '333333333333' }]);
  assert.deepEqual(p2!.fisa?.operatii.map((o) => [o.cheie, o.nume, o.secunde]), [['e2/e2', 'cerc R15,00', 40]]);
});

test('o foaie fără timp socotit își are pagina, cu fișierele și motivul, fără tabele', () => {
  const [p] = paginiFisa({
    operatii: intrare.operatii,
    foi: {
      arhiva: 'a.zip',
      foi: [{ id: 'f1', nume: 'Foaia 1', identice: [], fisiere: ['x.nc'], amprente: ['4'.repeat(64)], rezumat: { ok: false, motiv: 'setările nu se citesc', sursa: 'setari', linie: 3 } }],
    },
  });
  assert.equal(p!.fisa, null);
  assert.equal(p!.motiv, 'setările nu se citesc');
  assert.deepEqual(p!.fisiere, [{ nume: 'x.nc', amprenta: '444444444444' }]);
});

test('o foaie fără amprente (un rezultat mai vechi): fișierele doar cu numele', () => {
  const [p] = paginiFisa({ operatii: new Map(), foi: { arhiva: 'a.zip', foi: [{ nume: 'Foaia 1', identice: [], fisiere: ['x.nc'], rezumat: doar('e1/e1', 1) }] } });
  assert.deepEqual(p!.fisiere, [{ nume: 'x.nc', amprenta: '' }]);
  assert.equal(p!.idFoaie, undefined);
});
