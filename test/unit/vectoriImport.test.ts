/**
 * Importul vectorilor unei piese 3D (ADR 0342, felia 3.Ct): câte o piesă pe grup (pe treaptă), toate din aceeași pagină
 * (cutia plasei așezate), deci aliniate, intrate împreună (`impreuna`) într-un singur pas de anulare; laturile din imbricare
 * (exteriorul, gaura); numele îl dă fereastra (cu înălțimile, în limba ei). Fără grupuri, nimic de importat.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINIE, type Contur } from '../../src/geom/contur.ts';
import { pregatitVectori } from '../../src/app/vectoriImport.ts';

const patrat = (x0: number, y0: number, l: number, orar = false): Contur => {
  const p = [[x0, y0], [x0 + l, y0], [x0 + l, y0 + l], [x0, y0 + l]];
  return { inchis: true, varfuri: (orar ? p.reverse() : p).map(([x, y]) => ({ p: { x: x!, y: y! }, s: LINIE })) };
};

test('o piesă pe treaptă, aliniate în aceeași pagină, cu numele date de fereastră', () => {
  const grupuri = [{ z0: 0, z1: 2, contururi: [patrat(0, 0, 20)] }, { z0: 2, z1: 5, contururi: [patrat(5, 5, 10)] }];
  const p = pregatitVectori(grupuri, { latime: 20, inaltime: 20 }, (g) => `turn ${g.z0}–${g.z1}`);
  assert.ok(p && p !== 'includeri');
  assert.equal(p.nume, 'turn 0–2');
  assert.deepEqual(p.pagina, { latime: 20, inaltime: 20 });
  assert.equal(p.impreuna?.length, 1);
  assert.equal(p.impreuna![0]!.nume, 'turn 2–5');
  assert.deepEqual(p.impreuna![0]!.pagina, { latime: 20, inaltime: 20 });
  assert.deepEqual(p.laturi, ['exterior']);
  assert.equal(p.cai[0]!.inchis, true);
});

test('o treaptă cu o gaură: exteriorul și gaura, cu laturile lor', () => {
  const p = pregatitVectori([{ z0: 0, z1: 3, contururi: [patrat(0, 0, 30), patrat(6, 6, 18, true)] }], { latime: 30, inaltime: 30 }, () => 'rama');
  assert.ok(p && p !== 'includeri');
  assert.equal(p.impreuna, undefined);
  assert.deepEqual(p.laturi, ['exterior', 'interior']);
});

test('un grup fără contururi nu face o piesă goală', () => {
  const grupuri = [{ z0: 0, z1: 2, contururi: [patrat(0, 0, 20)] }, { z0: 2, z1: 3, contururi: [] }, { z0: 3, z1: 5, contururi: [patrat(5, 5, 10)] }];
  const p = pregatitVectori(grupuri, { latime: 20, inaltime: 20 }, (g) => `${g.z0}`);
  assert.ok(p && p !== 'includeri');
  assert.deepEqual([p.nume, ...(p.impreuna ?? []).map((x) => x.nume)], ['0', '3']);
  assert.equal(pregatitVectori([{ z0: 0, z1: 1, contururi: [] }], { latime: 1, inaltime: 1 }, () => 'x'), null);
});

test('fără grupuri, nimic de importat', () => {
  assert.equal(pregatitVectori([], { latime: 1, inaltime: 1 }, () => 'x'), null);
});
