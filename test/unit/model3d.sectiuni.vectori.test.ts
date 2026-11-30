/**
 * Vectorii unei piese 3D în foaie (ADR 0342, felia 3.Ct), pe hârtie:
 * - treptele fără consolă (`trepte` din `sectiuni.ts`): aceleași trepte ca la imprimantă, fără offset, deci workerul care face
 *   vectorii nu aduce Cavalier; consola rămâne a imprimantei (`treptePrint`, în `consola.ts`);
 * - umbra piesei văzută de sus: reuniunea secțiunilor de pe fiecare strat și de lângă fața de jos și cea de sus;
 * - plasa în dublă precizie trimisă de Easy 3Draw (`.cvd`): „CVD1”, numărul triunghiurilor, apoi 9 numere Float64 pe
 *   triunghi, little-endian; un fișier care nu e așa se refuză cu motivul lui.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { arieCuSemn } from '../../src/geom/contur.ts';
import { citesteCvd } from '../../src/model3d/cvd.ts';
import { treptePrint } from '../../src/model3d/consola.ts';
import { trepte, umbra } from '../../src/model3d/sectiuni.ts';
import { aproape, cutie, plasa, trunchi } from './ajutor-sectiuni.ts';

/** Octeții unui `.cvd` scris de mână, ca în descrierea formatului (nu prin codul aplicației). */
function cvd(numere: readonly number[], n = numere.length / 9, magic = 'CVD1'): Uint8Array {
  const o = new Uint8Array(8 + 8 * numere.length), d = new DataView(o.buffer);
  for (let i = 0; i < 4; i++) o[i] = magic.charCodeAt(i);
  d.setUint32(4, n, true);
  numere.forEach((x, k) => { d.setFloat64(8 + 8 * k, x, true); });
  return o;
}

test('treptele fără consolă: aceleași trepte ca la imprimantă, fără consolă socotită', () => {
  const T = plasa(cutie(5, 5, 0, 15, 15, 2), cutie(0, 0, 2, 20, 20, 4));
  const r = trepte(T, { strat: 0.2 });
  const p = treptePrint(T, { strat: 0.2, toleranta: 0.2 });
  assert.ok(r.ok && p.ok);
  assert.equal(r.consola, null);
  assert.ok(p.consola, 'la imprimantă, placa de peste picior e consolă');
  assert.equal(r.trepte.length, 2);
  assert.deepEqual(r.trepte.map((t) => [t.z0, t.z1, t.arie]), p.trepte.map((t) => [t.z0, t.z1, t.arie]));
});

test('fără cererea consolei, nici golul dintre două corpuri nu e consolă (vectorii nu întreabă)', () => {
  const T = plasa(cutie(0, 0, 0, 10, 10, 1), cutie(0, 0, 2, 10, 10, 3));
  const r = trepte(T, { strat: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.consola, null);
  assert.equal(r.trepte.length, 2);
  const p = treptePrint(T, { strat: 0.2, toleranta: 0.2 });
  assert.ok(p.ok && p.consola);
  aproape(p.consola.z, 2.1, 1e-6);
});

test('modulul secțiunilor nu aduce offsetul (Cavalier): workerul care face vectorii rămâne mic', () => {
  const sursa = readFileSync(new URL('../../src/model3d/sectiuni.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(sursa, /from '\.\.\/geom\/(offset|cavalier)/);
});

test('umbra cutiei e dreptunghiul ei', () => {
  const r = umbra(plasa(cutie(0, 0, 0, 10, 20, 5)), { strat: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.contururi.length, 1);
  aproape(r.arie, 200);
});

test('umbra piramidei e baza ei; a piramidei întoarse, fața de sus (nu stratul de sub ea)', () => {
  const p = umbra(plasa(trunchi(10, 0, 0, 2)), { strat: 0.2 });
  assert.ok(p.ok);
  aproape(p.arie, 100, 1e-3);
  // latura crește de la 10 la 16 pe 2 mm: pe mijlocul stratului de sus ar fi 15,7² = 246,5; fața de sus e 256
  const i = umbra(plasa(trunchi(10, 16, 0, 2)), { strat: 0.2 });
  assert.ok(i.ok);
  aproape(i.arie, 256, 1e-2);
});

test('umbra unei plăci peste un picior e placa; a unei rame cu gaura de jos până sus, rama cu gaura', () => {
  const r = umbra(plasa(cutie(5, 5, 0, 15, 15, 2), cutie(0, 0, 2, 20, 20, 4)), { strat: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.contururi.length, 1);
  aproape(r.arie, 400);
  const rama = [cutie(0, 0, 0, 30, 6, 3), cutie(0, 24, 0, 30, 30, 3), cutie(0, 0, 0, 6, 30, 3), cutie(24, 0, 0, 30, 30, 3)];
  const g = umbra(plasa(...rama), { strat: 0.2 });
  assert.ok(g.ok);
  assert.equal(g.contururi.length, 2);
  aproape(g.arie, 900 - 324);
  assert.equal(g.contururi.filter((c) => arieCuSemn(c) < 0).length, 1, 'gaura, orară');
});

test('umbra a două corpuri cu un gol între ele le cuprinde pe amândouă', () => {
  const r = umbra(plasa(cutie(0, 0, 0, 10, 10, 1), cutie(20, 0, 2, 30, 10, 3)), { strat: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.contururi.length, 2);
  aproape(r.arie, 200);
});

test('umbra unei piese înalte (1 000 de straturi) se strânge pe rând, fără să treacă de plafonul unirii', () => {
  // toate deodată, cele 1 002 secțiuni ale cutiei ar fi 4 008 laturi suprapuse: peste plafonul perechilor al unirii
  const r = umbra(plasa(cutie(0, 0, 0, 10, 10, 200), cutie(2, 2, 199.5, 8, 8, 200.3)), { strat: 0.2 });
  assert.ok(r.ok, r.ok ? '' : `${r.motiv}: ${r.detaliu ?? ''}`);
  assert.equal(r.contururi.length, 1);
  aproape(r.arie, 100);
});

test('umbra unei plase deschise se refuză, ca secțiunea', () => {
  const t = cutie(0, 0, 0, 10, 10, 5);
  const r = umbra(new Float32Array(t.slice(0, t.length - 9)), { strat: 0.2 });
  assert.ok(!r.ok && r.motiv === 'deschisa');
});

test('plasa în dublă precizie (.cvd): citită la bit, în Float64', () => {
  const numere = cutie(0, 0, 0, 10, 10, 1.1).map((x) => x + 1e-12);
  const r = citesteCvd(cvd(numere));
  assert.ok(r.ok);
  assert.ok(r.T instanceof Float64Array);
  assert.deepEqual(Array.from(r.T), numere);
  assert.equal(r.T.length / 9, 12);
});

test('un .cvd greșit se refuză cu motivul lui', () => {
  const bun = cutie(0, 0, 0, 1, 1, 1);
  const motiv = (o: Uint8Array): string => { const r = citesteCvd(o); return r.ok ? 'ok' : r.motiv; };
  assert.equal(motiv(cvd(bun, 12, 'CVM1')), 'format', 'altă semnătură');
  assert.equal(motiv(cvd(bun, 12, 'CVD2')), 'format', 'altă versiune a formatului');
  assert.equal(motiv(new Uint8Array([0x43, 0x56, 0x44])), 'format', 'mai scurt decât antetul');
  assert.equal(motiv(cvd(bun, 13)), 'format', 'numărul triunghiurilor nu se potrivește cu lungimea');
  assert.equal(motiv(cvd([], 0)), 'fara-triunghiuri');
  assert.equal(motiv(cvd([...bun.slice(0, 8), Number.NaN, ...bun.slice(9)])), 'format', 'un număr nefinit');
  assert.equal(motiv(cvd(bun)), 'ok');
  // plafonul triunghiurilor, înaintea alocării (ca la STL)
  const mare = citesteCvd(cvd(bun), 11);
  assert.ok(!mare.ok && mare.motiv === 'prea-mare' && mare.triunghiuri === 12);
  // octeții trunchiați
  assert.equal(motiv(cvd(bun).subarray(0, 8 + 72 * 12 - 1)), 'format');
});
