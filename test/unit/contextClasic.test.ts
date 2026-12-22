/**
 * Bara de context a Transformării în Clasic (ADR 0254 §2, felia 28.2↑-5), pe hârtie: lacătul ține proporția, o latură plată
 * nu se împarte la zero, numerele în română se citesc, rotirea scrisă se aduce sub o tură.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rotireDinText, scalareDinMarime } from '../../src/app/contextClasic.ts';

const cutie = { latime: 100, inaltime: 50 };

test('lacătul închis: lățimea scrisă scalează ambele laturi la fel', () => {
  assert.deepEqual(scalareDinMarime(cutie, 'latime', '150', true), { ok: true, fel: 'scalare', sx: 1.5, sy: 1.5 });
  assert.deepEqual(scalareDinMarime(cutie, 'inaltime', '25', true), { ok: true, fel: 'scalare', sx: 0.5, sy: 0.5 });
});

test('lacătul deschis: doar latura scrisă se schimbă', () => {
  assert.deepEqual(scalareDinMarime(cutie, 'latime', '200', false), { ok: true, fel: 'scalare', sx: 2, sy: 1 });
  assert.deepEqual(scalareDinMarime(cutie, 'inaltime', '75', false), { ok: true, fel: 'scalare', sx: 1, sy: 1.5 });
});

test('virgula zecimală se citește; textul greșit, zero și negativul se refuză', () => {
  assert.deepEqual(scalareDinMarime(cutie, 'latime', '12,5', false), { ok: true, fel: 'scalare', sx: 0.125, sy: 1 });
  assert.deepEqual(scalareDinMarime(cutie, 'latime', 'abc', true), { ok: false, motiv: 'context.numar' });
  assert.deepEqual(scalareDinMarime(cutie, 'latime', '-5', true), { ok: false, motiv: 'context.numar' });
  assert.deepEqual(scalareDinMarime(cutie, 'latime', '0', true), { ok: false, motiv: 'context.zero' });
  assert.deepEqual(scalareDinMarime(cutie, 'latime', '100', true), { ok: false, motiv: 'context.nimic' });
});

test('o latură plată (o linie orizontală) nu se scalează pe axa ei', () => {
  const linie = { latime: 80, inaltime: 0 };
  assert.deepEqual(scalareDinMarime(linie, 'inaltime', '10', false), { ok: false, motiv: 'context.plata' });
  assert.deepEqual(scalareDinMarime(linie, 'latime', '40', true), { ok: true, fel: 'scalare', sx: 0.5, sy: 0.5 });
});

test('rotirea scrisă: cu semn, sub o tură, zero e nimic', () => {
  assert.deepEqual(rotireDinText('15'), { ok: true, fel: 'rotire', unghi: 15 });
  assert.deepEqual(rotireDinText('-22,5'), { ok: true, fel: 'rotire', unghi: -22.5 });
  assert.deepEqual(rotireDinText('370'), { ok: true, fel: 'rotire', unghi: 10 });
  assert.deepEqual(rotireDinText('720'), { ok: false, motiv: 'context.nimic' });
  assert.deepEqual(rotireDinText('x'), { ok: false, motiv: 'context.numar' });
});

test('„aceeași valoare” se judecă față de ce arată câmpul (două zecimale), nu la 1e-9 (recenzia lui -5)', () => {
  // 100,004 se arată „100”: scris „100”, nu scalează cu 0,99996.
  assert.deepEqual(scalareDinMarime({ latime: 100.004, inaltime: 50 }, 'latime', '100', true), { ok: false, motiv: 'context.nimic' });
  assert.deepEqual(scalareDinMarime({ latime: 40, inaltime: 33.3349 }, 'inaltime', '33,33', false), { ok: false, motiv: 'context.nimic' });
  // Altă valoare decât cea arătată: scalarea e față de mărimea adevărată.
  const r = scalareDinMarime({ latime: 100.004, inaltime: 50 }, 'latime', '100,01', false);
  assert.ok(r.ok && r.fel === 'scalare');
  assert.ok(Math.abs(r.sx - 100.01 / 100.004) < 1e-12 && r.sy === 1);
});
