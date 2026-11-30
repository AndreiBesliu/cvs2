/**
 * Vectorii unei plase așezate (ADR 0342, felia 3.Ct), pe hârtie: plasa vine în mm, cu colțul de jos al cutiei în 0 (cum o dă
 * `asaza`), iar vectorii ies în același sistem, gata de pus în foaie:
 * - „trepte”: câte un grup pe fiecare treaptă, cu înălțimile ei (z0, z1) și contururile ei;
 * - „umbra”: un singur grup, conturul văzut de sus, pe toată înălțimea;
 * - „secțiunea”: un singur grup, la înălțimea cerută (ținută în plasă: sub fund, primul strat; peste vârf, ultimul).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asaza } from '../../src/model3d/asezare.ts';
import { vectoriPlasei } from '../../src/model3d/vectori.ts';
import { aproape, cutie, plasa } from './ajutor-sectiuni.ts';

/** Placa 20 × 20 × 2 cu turnul 10 × 10 până la 5, mutată la (100, 50, 7), ca așezarea s-o aducă în colț. */
const turn = (): Float64Array => asaza(plasa(cutie(100, 50, 7, 120, 70, 9), cutie(105, 55, 8.85, 115, 65, 12))).T;

test('trepte: un grup pe treaptă, cu înălțimile și contururile ei, în sistemul plasei așezate', () => {
  const r = vectoriPlasei(turn(), { fel: 'trepte', strat: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.grupuri.length, 2);
  const [jos, sus] = r.grupuri;
  aproape(jos!.z0, 0);
  aproape(jos!.z1, 2, 1e-5);
  aproape(sus!.z0, 2, 1e-5);
  aproape(sus!.z1, 5, 1e-5);
  assert.equal(jos!.contururi.length, 1);
  assert.deepEqual(jos!.contururi[0]!.varfuri.map((v) => [v.p.x, v.p.y]), [[0, 0], [20, 0], [20, 20], [0, 20]]);
  const xs = sus!.contururi[0]!.varfuri.map((v) => v.p.x);
  aproape(Math.min(...xs), 5, 1e-5);
  aproape(Math.max(...xs), 15, 1e-5);
});

test('umbra: un singur grup, pe toată înălțimea', () => {
  const r = vectoriPlasei(turn(), { fel: 'umbra', strat: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.grupuri.length, 1);
  aproape(r.grupuri[0]!.z0, 0);
  aproape(r.grupuri[0]!.z1, 5, 1e-5);
  assert.equal(r.grupuri[0]!.contururi.length, 1);
});

test('secțiunea: la înălțimea cerută; în afara plasei, ținută la primul sau la ultimul strat', () => {
  const r = vectoriPlasei(turn(), { fel: 'sectiune', strat: 0.2, z: 3 });
  assert.ok(r.ok);
  assert.equal(r.grupuri.length, 1);
  aproape(r.grupuri[0]!.z0, 3);
  const xs = r.grupuri[0]!.contururi[0]!.varfuri.map((v) => v.p.x);
  aproape(Math.max(...xs) - Math.min(...xs), 10, 1e-5);
  const sub = vectoriPlasei(turn(), { fel: 'sectiune', strat: 0.2, z: -4 });
  assert.ok(sub.ok);
  aproape(sub.grupuri[0]!.z0, 0.1, 1e-9);
  const peste = vectoriPlasei(turn(), { fel: 'sectiune', strat: 0.2, z: 40 });
  assert.ok(peste.ok);
  aproape(peste.grupuri[0]!.z0, 4.9, 1e-5);
});

test('o plasă deschisă se refuză, cu înălțimea la care s-a văzut', () => {
  const t = cutie(0, 0, 0, 10, 10, 5);
  const r = vectoriPlasei(new Float64Array(t.slice(0, t.length - 9)), { fel: 'trepte', strat: 0.2 });
  assert.ok(!r.ok);
  assert.equal(r.motiv, 'deschisa');
});
