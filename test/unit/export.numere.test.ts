/**
 * Numerele ferestrei exportului (28.9↑h-4, recenzia lui 28.9↑h): laturile ieșirii din foaie și numerele simulării fără separator
 * de mii; avertismentele deja traduse își păstrează numerele, iar numele de foaie dat de om, punctul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { adaugaMesaje, schimbaLimba } from '../../src/i18n/t.ts';
import { enExport } from '../../src/i18n/export.en.ts';
import { roExport } from '../../src/i18n/export.ro.ts';
import { laturi, numarSimulare } from '../../src/ui/exportRand.ts';
import { avertismentPeInteles, motivPeInteles } from '../../src/ui/motivCalcul.ts';

adaugaMesaje({ ro: roExport, en: enExport });

test('laturile pe care freza iese din foaie, peste 999 mm, fără separator de mii', () => {
  const d = { stanga: 1234.5, dreapta: 0, jos: 0, sus: 0 };
  schimbaLimba('ro');
  assert.match(laturi(d, 'ro'), /1234,500 mm/);
  schimbaLimba('en');
  assert.match(laturi(d, 'en'), /1234\.500 mm/);
});

test('numerele simulării: celulele, volumul și timpul peste 999, fără separator de mii', () => {
  assert.equal(numarSimulare('ro', 0).format(1200), '1200');
  assert.equal(numarSimulare('en', 0).format(1200), '1200');
  assert.equal(numarSimulare('ro', 1).format(1234.56), '1234,6');
  assert.equal(numarSimulare('en', 1).format(1234.56), '1234.6');
});

const goale = new Map<string, string>();

test('cu virgula pusă, numele de foaie de la începutul textului rămâne cum l-a scris omul; numerele lucrării primesc virgula', () => {
  const r = motivPeInteles('Raft 1.2: freza trece cu 0.5 mm', goale, goale, true, ['Raft 1', 'Raft 1.2']);
  assert.equal(r.text, 'Raft 1.2: freza trece cu 0,5 mm');
  // Un nume care conține „: ”: cel mai lung prefix câștigă.
  assert.equal(motivPeInteles('A: 1.5: 2.5 mm', goale, goale, true, ['A', 'A: 1.5']).text, 'A: 1.5: 2,5 mm');
  // Fără nume de foaie, ca până acum.
  assert.equal(motivPeInteles('freza trece cu 0.5 mm', goale, goale, true, []).text, 'freza trece cu 0,5 mm');
});

test('un avertisment deja tradus (fără virgulă) își păstrează numerele și numele', () => {
  const a = 'Raft 1.2: piesa „bloc 2.0” se desprinde';
  // Cu fereastra în română: cel din `traduse` rămâne întreg (numele piesei are punct), cel al lucrării primește virgula.
  assert.equal(avertismentPeInteles(a, [a], true, goale, goale, ['Raft 1.2']).text, a);
  assert.equal(avertismentPeInteles('Raft 1.2: freza trece cu 0.5 mm', [a], true, goale, goale, ['Raft 1.2']).text, 'Raft 1.2: freza trece cu 0,5 mm');
  // În engleză, nimic nu se schimbă.
  assert.equal(avertismentPeInteles('freza trece cu 0.5 mm', [], false, goale, goale, []).text, 'freza trece cu 0.5 mm');
});
