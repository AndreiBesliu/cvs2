/**
 * Plafonul inserărilor în matrice (felia 3.Bx): rândurile × coloanele se judecă înainte de parcurgere. Un bloc gol nu mai
 * înghețează citirea, iar o matrice care ar trece de plafonul de lucru e refuzată imediat.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteDxf } from '../../src/io/dxf.ts';
import { dxf, insert, linie, octeti } from './ajutor-dxf.ts';

const citeste = (entitati: string, bloc: string): ReturnType<typeof citesteDxf> =>
  citesteDxf(octeti(dxf({ antet: [['$INSUNITS', 70, 4]], blocuri: [{ nume: 'B', entitati: bloc }], entitati })));
const matrice = (coloane: number, randuri: number) => ({ matrice: { coloane, randuri, dx: 5, dy: 5 } });

test('MINSERT cu un bloc gol și 10^18 celule: citit imediat, fără nimic în plus', () => {
  const t = performance.now();
  const r = citeste(insert('B', 0, 0, matrice(1e9, 1e9)) + linie(0, 0, 3, 3), '');
  assert.ok(performance.now() - t < 2000);
  if (!r.ok) assert.fail(r.cod);
  assert.equal(r.cai.length, 1);
});

test('MINSERT peste plafonul de lucru: refuz „plafon” înainte de parcurgere; sub el, fiecare celulă', () => {
  const t = performance.now();
  const r = citeste(insert('B', 0, 0, matrice(1e9, 1e9)), linie(0, 0, 3, 0));
  assert.ok(performance.now() - t < 1500);
  assert.deepEqual([r.ok, !r.ok && r.cod], [false, 'plafon']);
  // 400 × 100 linii de 3 mm, la 5 mm: 40 000 de căi.
  const sub = citeste(insert('B', 0, 0, matrice(400, 100)), linie(0, 0, 3, 0));
  if (!sub.ok) assert.fail(sub.cod);
  assert.equal(sub.cai.length, 40_000);
});

test('MINSERT: refuzul vine și când celulele încap, dar entitățile blocului nu', () => {
  const t = performance.now();
  const r = citeste(insert('B', 0, 0, matrice(1000, 1000)), linie(0, 0, 3, 0) + linie(0, 1, 3, 1));
  assert.ok(performance.now() - t < 1500);
  assert.deepEqual([r.ok, !r.ok && r.cod], [false, 'plafon']);
});
