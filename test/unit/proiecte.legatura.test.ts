/**
 * Felia 15.C↑d (ADR 0370 §4): legătura unui proiect cu fișierul lui `.cvs2`, pe hârtie. Ce e o legătură citită din bază,
 * când e fișierul la zi față de proiect, când s-a schimbat pe disc de la ultima noastră scriere sau citire, ce fișiere se
 * leagă și ce spune rândul de pe cartonaș. Scrierea în fișier și fereastra se probează în browser
 * (`test/e2e/proiecte.legat.spec.ts`), cu fișiere adevărate.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esteLegatura, legaturaNoua, schimbatPeDisc, seLeaga, stareLegatura, type LegaturaFisier } from '../../src/app/legaturaFisier.ts';

const MANER = { kind: 'file', name: 'raft.cvs2' };
const leg = (peste: Partial<LegaturaFisier> = {}): LegaturaFisier => ({
  id: 'p-1', maner: MANER, fisier: 'raft.cvs2', faraResurse: false, scris: { rev: 7, la: 1_700_000_000_000, modificat: 1_700_000_000_500, marime: 4096 }, ...peste,
});

test('legătura nouă: proiectul, mânerul, numele fișierului și ce s-a scris; numele e cel al fișierului de pe disc', () => {
  assert.deepEqual(legaturaNoua('p-1', MANER, 'raft.cvs2', true, { rev: 3, la: 10, modificat: 20, marime: 30 }),
    { id: 'p-1', maner: MANER, fisier: 'raft.cvs2', faraResurse: true, scris: { rev: 3, la: 10, modificat: 20, marime: 30 } });
});

test('o legătură citită din bază are forma ei: altfel nu e o legătură (proiectul se vede nelegat)', () => {
  assert.equal(esteLegatura(leg()), true);
  assert.equal(esteLegatura(leg({ faraResurse: true })), true);
  const s = leg().scris;
  for (const rau of [null, undefined, 5, 'x', [], {},
    { ...leg(), id: '' }, { ...leg(), id: 7 }, { ...leg(), maner: null }, { ...leg(), maner: 'raft.cvs2' }, { ...leg(), fisier: '' }, { ...leg(), fisier: 7 },
    { ...leg(), fisier: 'a'.repeat(256) }, { ...leg(), faraResurse: 'da' }, { ...leg(), scris: null }, { ...leg(), scris: {} },
    { ...leg(), scris: { ...s, rev: -1 } }, { ...leg(), scris: { ...s, rev: 1.5 } }, { ...leg(), scris: { ...s, rev: '7' } },
    { ...leg(), scris: { ...s, la: Number.NaN } }, { ...leg(), scris: { ...s, modificat: Number.POSITIVE_INFINITY } },
    { ...leg(), scris: { ...s, marime: -1 } }, { ...leg(), scris: { ...s, marime: 0.5 } }]) {
    assert.equal(esteLegatura(rau), false, JSON.stringify(rau));
  }
  // Un fișier gol și revizia 0 sunt valori bune.
  assert.equal(esteLegatura(leg({ scris: { rev: 0, la: 0, modificat: 0, marime: 0 } })), true);
});

test('fișierul e la zi cât ultima versiune a proiectului e cea scrisă în el; orice altă versiune îl lasă în urmă', () => {
  assert.equal(stareLegatura(leg(), 7), 'la-zi');
  assert.equal(stareLegatura(leg(), 8), 'in-urma');
  // O versiune mai veche decât cea scrisă (proiectul adus înapoi din altă filă) tot nu e cea din fișier.
  assert.equal(stareLegatura(leg(), 6), 'in-urma');
  // Proiectul fără nicio versiune păstrată n-are ce scrie.
  assert.equal(stareLegatura(leg(), null), 'la-zi');
});

test('schimbat pe disc: altă clipă a modificării sau altă mărime decât după ultima noastră scriere sau citire', () => {
  assert.equal(schimbatPeDisc(leg(), { lastModified: 1_700_000_000_500, size: 4096 }), false);
  assert.equal(schimbatPeDisc(leg(), { lastModified: 1_700_000_000_501, size: 4096 }), true);
  // Și o clipă mai veche: fișierul a fost înlocuit cu o copie de dinainte.
  assert.equal(schimbatPeDisc(leg(), { lastModified: 1_700_000_000_499, size: 4096 }), true);
  assert.equal(schimbatPeDisc(leg(), { lastModified: 1_700_000_000_500, size: 4097 }), true);
});

test('se leagă doar arhiva `.cvs2`: documentul simplu și cel comprimat se aduc, dar nu se scriu înapoi', () => {
  assert.equal(seLeaga('cvs2'), true);
  assert.equal(seLeaga('gzip'), false);
  assert.equal(seLeaga('text'), false);
});
