/**
 * Starea butoanelor de export. „Exportă” (`export.gcode`, ADR 0294) deschide fereastra exportului: activ cu forme pe foaie,
 * și fără operații (vectorii nu cer una), cu dreptul `export-vectori`. Programul G-code (`export.program`, ADR 0025) cere în
 * plus o operație și dreptul `export-gcode`. Motivul se vede în titlul butonului și, pentru G-code, în fereastră.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, type Document } from '../../src/model/document.ts';
import { creeazaRegistru, stare } from '../../src/ui/actiuni.ts';
import { ACTIUNI_EXPORT, type ContextExport } from '../../src/ui/actiuniExport.ts';
import type { Capabilitate } from '../../shared/capabilitati.ts';
import { docDin, ID } from './ajutor-document.ts';

const ctx = (d: Document): ContextExport => ({
  document: () => d,
  parametri: () => ({ origine: 'stanga-jos', z0: 'sus' }),
  rezultat: () => undefined,
});

const gol = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
const cuCerc = docDin({ latime: 300, inaltime: 200, grosime: 18 }, { id: 'e1', forma: { tip: 'cerc', raza: 15 }, matrice: { ...ID, e: 70, f: 50 } });
const faraOp: Document = { ...cuCerc, piese: cuCerc.piese.map((p) => ({ ...p, operatii: [] })) };

test('programul G-code (`export.program`): inactiv fără forme, inactiv cu forme fără operații (alt motiv), activ cu o tăietură', () => {
  const r = creeazaRegistru(ACTIUNI_EXPORT, () => true);
  assert.deepEqual(stare(r, 'export.program', ctx(gol)), { ok: false, motiv: 'motiv.nimic-de-exportat' });
  assert.deepEqual(stare(r, 'export.program', ctx(cuCerc)), { ok: true });
  assert.deepEqual(stare(r, 'export.program', ctx(faraOp)), { ok: false, motiv: 'motiv.nicio-operatie' });
});

test('„Exportă” (`export.gcode`): inactiv fără forme; activ cu forme, și fără operații (vectorii nu cer una)', () => {
  const r = creeazaRegistru(ACTIUNI_EXPORT, () => true);
  assert.deepEqual(stare(r, 'export.gcode', ctx(gol)), { ok: false, motiv: 'motiv.nimic-de-exportat' });
  assert.deepEqual(stare(r, 'export.gcode', ctx(cuCerc)), { ok: true });
  assert.deepEqual(stare(r, 'export.gcode', ctx(faraOp)), { ok: true });
});

test('drepturile: „Exportă” cere `export-vectori`, programul `export-gcode` (un plan expirat le desparte)', () => {
  const expirat = new Set<Capabilitate>(['desen', 'cam', 'export-vectori']);
  const r = creeazaRegistru(ACTIUNI_EXPORT, (c) => expirat.has(c));
  assert.deepEqual(stare(r, 'export.gcode', ctx(cuCerc)), { ok: true });
  assert.deepEqual(stare(r, 'export.program', ctx(cuCerc)), { ok: false, motiv: 'motiv.fara-capabilitate' });
  const faraVectori = creeazaRegistru(ACTIUNI_EXPORT, (c) => c !== 'export-vectori');
  assert.deepEqual(stare(faraVectori, 'export.gcode', ctx(cuCerc)), { ok: false, motiv: 'motiv.fara-capabilitate' });
  const ids = ACTIUNI_EXPORT.map((a) => a.id);
  assert.equal(ACTIUNI_EXPORT.find((a) => a.id === 'export.gcode')?.capabilitate, 'export-vectori');
  assert.equal(ACTIUNI_EXPORT.find((a) => a.id === 'export.program')?.capabilitate, 'export-gcode');
  assert.ok(ids.includes('export.trimite'));
});
