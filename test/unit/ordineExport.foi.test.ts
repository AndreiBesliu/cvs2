/**
 * Felia 28.9↑g (constatarea R1 a auditului ferestrei exportului din 26.12): ordinea „A mea” a foii active trece în „Toate
 * foile” și înapoi, pe hârtie. Rândurile foii active își iau, în fiecare foaie, locurile pe care le ocupau acolo, în ordinea
 * omului; restul rândurilor nu se mișcă; o foaie nu se amestecă cu alta.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuOrdineaFoii, intrareToate, iesireToate } from '../../src/ui/ordineExport.ts';

const foaieDe = (foi: Record<string, number>): Map<string, number> => new Map(Object.entries(foi));

test('cuOrdineaFoii: rândurile foii active, în ordinea ei, pe locurile lor din foaia lor; celelalte foi, neatinse', () => {
  const pe = foaieDe({ a1: 0, a2: 0, b1: 1, b2: 1, b3: 1 });
  assert.deepEqual(cuOrdineaFoii(['a1', 'a2', 'b1', 'b2', 'b3'], ['b3', 'b1', 'b2'], pe), ['a1', 'a2', 'b3', 'b1', 'b2']);
  // Foaia activă e prima: a doua rămâne cum era.
  assert.deepEqual(cuOrdineaFoii(['a1', 'a2', 'b2', 'b1', 'b3'], ['a2', 'a1'], pe), ['a2', 'a1', 'b2', 'b1', 'b3']);
  // Un rând al ordinii foii care nu e în „Toate foile” nu intră.
  assert.deepEqual(cuOrdineaFoii(['a1', 'a2'], ['x', 'a2', 'a1'], pe), ['a2', 'a1']);
});

test('cuOrdineaFoii: o piesă pusă și pe o foaie de dinainte (comună) se mută doar între locurile rândurilor foii active de acolo', () => {
  // s1 și s2 stau, cu „Toate foile”, la prima foaie (0); foaia activă (1) le are și ea, în ordinea ei: s2 înaintea lui s1.
  const pe = foaieDe({ s1: 0, a1: 0, s2: 0, b1: 1, b2: 1 });
  assert.deepEqual(cuOrdineaFoii(['s1', 'a1', 's2', 'b1', 'b2'], ['b2', 's2', 'b1', 's1'], pe), ['s2', 'a1', 's1', 'b2', 'b1']);
  // a1 nu e al foii active: rămâne pe locul lui.
});

test('intrareToate: totul automat rămâne null; altfel ordinea de pornire, cu foaia activă în ordinea ei (sau cea automată)', () => {
  const pe = foaieDe({ a1: 0, a2: 0, b1: 1, b2: 1 });
  const automataToate = ['a1', 'a2', 'b1', 'b2'];
  // Nimic de mână, nici în foaie, nici pe celelalte: automată (null), ca înainte.
  assert.equal(intrareToate(null, automataToate, null, ['b1', 'b2'], pe), null);
  // Foaia activă (1) în ordinea omului, celelalte fără ranguri: pornește din cea automată.
  assert.deepEqual(intrareToate(null, automataToate, ['b2', 'b1'], ['b1', 'b2'], pe), ['a1', 'a2', 'b2', 'b1']);
  // Foaia activă pe Automată, alta cu ranguri: foaia activă rămâne în ordinea ei automată, celelalte ca în ranguri.
  assert.deepEqual(intrareToate(['a2', 'a1', 'b2', 'b1'], automataToate, null, ['b1', 'b2'], pe), ['a2', 'a1', 'b1', 'b2']);
  // Ambele de mână: foaia activă după om, celelalte după ranguri.
  assert.deepEqual(intrareToate(['a2', 'a1', 'b1', 'b2'], automataToate, ['b2', 'b1'], ['b1', 'b2'], pe), ['a2', 'a1', 'b2', 'b1']);
});

test('iesireToate: rândurile foii active, cum stau în „Toate foile”; cele lipsă, la capăt; Automată rămâne null', () => {
  // s1 e comună cu prima foaie: acolo se taie înaintea rândurilor foii active, deci și în ordinea ei.
  assert.deepEqual(iesireToate(['s1', 'a1', 'b2', 'b1'], ['b1', 'b2', 's1']), ['s1', 'b2', 'b1']);
  assert.deepEqual(iesireToate(['a1', 'b2'], ['b1', 'b2']), ['b2', 'b1']);
  assert.equal(iesireToate(null, ['b1', 'b2']), null);
  assert.deepEqual(iesireToate(['a1', 'b2', 'b1'], ['b1', 'b2']), ['b2', 'b1']);
});

test('dus-întors: o ordine a foii active, dusă în „Toate foile” și adusă înapoi, e aceeași (fără piese comune)', () => {
  const pe = foaieDe({ a1: 0, a2: 0, b1: 1, b2: 1, b3: 1 });
  const foaie = ['b3', 'b1', 'b2'];
  const toate = intrareToate(null, ['a1', 'a2', 'b1', 'b2', 'b3'], foaie, ['b1', 'b2', 'b3'], pe);
  assert.deepEqual(iesireToate(toate, ['b1', 'b2', 'b3']), foaie);
});
