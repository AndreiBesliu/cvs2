/**
 * Traseul băncii de burghie (ADR 0309 §5, felia 17.C↑d), pe hârtie: motorul pornit; la fiecare coborâre, capul la Z-ul la care
 * vârfurile coborâte stau la Z-ul sigur (zSigur − dz), deasupra poziției axului; burghiele jos, pauza pistonului; ciocănirea
 * capului, cu pașii și retragerile găuririi (ADR 0087) mutați cu −dz; capul sus, burghiele ridicate, pauza; la urmă, motorul
 * oprit. Fără coborâri, nimic. Cu burghie de dz diferit, fiecare coborâre își are înălțimea ei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Miscare } from '../../src/ir/ir.ts';
import type { Coborare } from '../../src/cam/bancaPlan.ts';
import { traseuBanca } from '../../src/cam/bancaTraseu.ts';

const C1: Coborare = {
  x: 50, y: 100, adancime: 12, dz: -30, pas: 6, retragere: 1,
  perechi: [{ burghiu: 1, gaura: 'g0' }, { burghiu: 2, gaura: 'g1' }],
};
const P = { zSigur: 5, avansPlonjare: 300, pauza: 0.5 };

test('pe hârtie: o coborâre cu două burghie, două treceri, ieșirea la fiecare pas', () => {
  const m = traseuBanca([C1], P);
  const asteptat: Miscare[] = [
    { tip: 'banca', pornita: true },
    { tip: 'eticheta', text: 'banca: coborârea 1, B1 B2, 12 mm' },
    { tip: 'rapida', la: { Z: 35 } },
    { tip: 'rapida', la: { X: 50, Y: 100 } },
    { tip: 'burghie', jos: [1, 2] },
    { tip: 'pauza', secunde: 0.5 },
    // Vârful la −6 (capul la 24), sus la Z-ul sigur (capul la 35), înapoi la 0,5 deasupra fundului, apoi −12 (capul la 18).
    { tip: 'taiere', la: { Z: 24 }, avans: 300 },
    { tip: 'rapida', la: { Z: 35 } },
    { tip: 'rapida', la: { Z: 24.5 } },
    { tip: 'taiere', la: { Z: 18 }, avans: 300 },
    { tip: 'rapida', la: { Z: 35 } },
    { tip: 'burghie', jos: [] },
    { tip: 'pauza', secunde: 0.5 },
    { tip: 'banca', pornita: false },
  ];
  assert.deepEqual(m, asteptat);
});

test('fără coborâri, nimic; două coborâri cu dz diferit, fiecare la înălțimea ei; retragerea la al doilea pas', () => {
  assert.deepEqual(traseuBanca([], P), []);
  const C2: Coborare = { x: 10, y: 10, adancime: 9, dz: -20, pas: 3, retragere: 2, perechi: [{ burghiu: 3, gaura: 'g2' }] };
  const m = traseuBanca([C1, C2], P);
  if (typeof m === 'string') throw new Error(m);
  const z = m.filter((x): x is Extract<Miscare, { tip: 'rapida' | 'taiere' }> => (x.tip === 'rapida' || x.tip === 'taiere') && x.la.Z !== undefined)
    .map((x) => `${x.tip === 'taiere' ? 'T' : 'R'}${x.la.Z}`);
  // A doua: capul la 25 (5 + 20); pașii −3, −6, −9; după primul, 1 mm (retragerea parțială); după al doilea, ieșirea.
  assert.deepEqual(z, ['R35', 'T24', 'R35', 'R24.5', 'T18', 'R35', 'R25', 'T17', 'R18', 'T14', 'R25', 'R14.5', 'T11', 'R25']);
  assert.equal(m.filter((x) => x.tip === 'banca').length, 2);
  assert.deepEqual(m.filter((x) => x.tip === 'burghie').map((x) => (x.tip === 'burghie' ? x.jos : [])), [[1, 2], [], [3], []]);
});

test('capul nu coboară sub fața foii (planul o cere) și nici traseul nu-l lasă: refuzul, cu motiv', () => {
  const r = traseuBanca([{ ...C1, adancime: 31 }], P);
  assert.equal(typeof r, 'string');
  assert.match(String(r), /sub fața foii/);
});
