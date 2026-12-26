/**
 * Textele ferestrei exportului, la zi (audit, felia 28.9↑h-3; decizia „Da, toate 8”): R7 (turația, avansul, plonjarea și
 * Z-ul sigur se aleg, deci nicăieri nu mai scrie că sunt fixe), M5 (pasul aliniat: mărit, exact sau rotunjit în jos).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enExport } from '../../src/i18n/export.en.ts';
import { roExport } from '../../src/i18n/export.ro.ts';
import { felPasAliniat } from '../../src/cam/celuleAliniate.ts';

test('nimic nu mai spune că regimul e fix: fereastra și manualul, în ambele limbi', () => {
  assert.doesNotMatch(roExport['export.grup.setari.text'], /fixe/);
  assert.doesNotMatch(enExport['export.grup.setari.text'], /fixed/);
  assert.doesNotMatch(readFileSync(new URL('../../docs/manual/ro.md', import.meta.url), 'utf8'), /Regimul e fix/);
  assert.doesNotMatch(readFileSync(new URL('../../docs/manual/en.md', import.meta.url), 'utf8'), /feeds and speeds are fixed/);
});

test('pasul aliniat, față de cel cerut (ADR 0314): sub o celulă e mărit, un număr întreg de celule e exact, altfel în jos', () => {
  assert.equal(felPasAliniat(0.6, 1), 'marit');
  assert.equal(felPasAliniat(0.4, 1), 'marit');
  assert.equal(felPasAliniat(1, 1), 'exact');
  assert.equal(felPasAliniat(0.3, 0.1), 'exact', '0,3 / 0,1 iese 2,9999999999999996 în virgulă mobilă');
  assert.equal(felPasAliniat(2.4, 1), 'jos');
});
