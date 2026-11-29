/**
 * Peretele teșirii schimbat din panou (ADR 0306 §3, felia 16.B↑d-3): felul (V, rotunjit, scobit; linia frântă doar arătată),
 * valorile păstrate la o schimbare care le are (raza între rotunjit și scobit), cele implicite altfel (90° la V, adâncimea la un
 * sfert de cerc nou); o operație care nu e teșire rămâne aceeași.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { operatieImplicita, type Operatie, type SectiuneTesireDoc } from '../../src/model/document.ts';
import { cuSectiune, felPerete, sectiuneCuFel } from '../../src/model/tesireDoc.ts';

const V: SectiuneTesireDoc = { fel: 'v', unghi: 60 };
const CONVEX: SectiuneTesireDoc = { fel: 'rotund', raza: 3, spre: 'convex' };
const PUNCTE: SectiuneTesireDoc = { fel: 'puncte', puncte: [[0, 0], [2, 1]] };

test('felul peretelui', () => {
  assert.equal(felPerete(V), 'v');
  assert.equal(felPerete(CONVEX), 'convex');
  assert.equal(felPerete({ fel: 'rotund', raza: 3, spre: 'concav' }), 'concav');
  assert.equal(felPerete(PUNCTE), 'puncte');
});

test('felul nou: V la 90°; rotunjit sau scobit cu raza de dinainte, altfel cu adâncimea; același fel, aceeași secțiune', () => {
  assert.deepEqual(sectiuneCuFel(CONVEX, 'v', 4), { fel: 'v', unghi: 90 });
  assert.equal(sectiuneCuFel(V, 'v', 4), V);
  assert.deepEqual(sectiuneCuFel(V, 'convex', 4), { fel: 'rotund', raza: 4, spre: 'convex' });
  assert.deepEqual(sectiuneCuFel(CONVEX, 'concav', 4), { fel: 'rotund', raza: 3, spre: 'concav' });
  assert.deepEqual(sectiuneCuFel(PUNCTE, 'concav', 5), { fel: 'rotund', raza: 5, spre: 'concav' });
});

test('cuSectiune schimbă doar o teșire', () => {
  const baza = { ...operatieImplicita('a', { tip: 'dreptunghi', latime: 10, inaltime: 10, razaColt: 0 }), latura: 'interior' as const, adancime: 4 };
  const tes: Operatie = { ...baza, tip: 'tesire', pasLateral: 0.5, tesire: { sectiune: V } };
  assert.deepEqual(cuSectiune(tes, (s, o) => sectiuneCuFel(s, 'convex', o.adancime)).tesire, { sectiune: { fel: 'rotund', raza: 4, spre: 'convex' } });
  const prof: Operatie = { ...baza, tip: 'profil' };
  assert.equal(cuSectiune(prof, () => CONVEX), prof);
  // Și o operație care nu e teșire, dar poartă (rămas, nevalid) câmpul `tesire`, rămâne aceeași: doar felul decide.
  const rest = { ...baza, tip: 'vcarve', tesire: { sectiune: V } } as Operatie;
  assert.equal(cuSectiune(rest, () => CONVEX), rest);
});
