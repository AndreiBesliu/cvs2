import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';

/**
 * Cererea `din-grila` a workerului reliefului („Fă relief din model”, ADR 0350, felia 20.1↑k): valorile date (câmpul
 * modelului) devin un strat pe aceeași grilă, cu golurile păstrate (NaN = fără plasă = planul zero), rotunjite cu cel mult
 * (M − m) / 131 068 pe dală; o grilă greșită se refuză, iar o listă de altă lungime aruncă.
 */

test('valorile câmpului trec prin dale cu cel mult (M − m) / 131 068, golurile rămân goluri', async () => {
  // 300 × 2: două dale pe X, cu pante diferite, un gol pe fiecare.
  const nx = 300, ny = 2, v = new Float32Array(nx * ny);
  for (let k = 0; k < v.length; k++) v[k] = (k % nx) * 0.04 + Math.floor(k / nx) * 0.5;
  v[7] = NaN; v[nx + 290] = NaN;
  const r = await reliefInBazin({ tip: 'din-grila', nx, ny, celula: 0.05, valori: v.slice() });
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  assert.deepEqual([r.nx, r.ny, r.celula], [nx, ny, 0.05]);
  assert.match(r.amprenta, /^[0-9a-f]{64}$/);
  const d = daleDinHarta(hartaDinText(r.harta)!, (a) => r.octeti[a]);
  if (!d.ok) assert.fail('dale');
  const g = grilaDinDale(nx, ny, d.dale);
  for (let k = 0; k < v.length; k++) {
    const a = v[k] ?? NaN, b = g[k] ?? NaN;
    if (a !== a) { assert.ok(b !== b, `[${k}] gol: ${b}`); continue; }
    // Dala 0: x 0…255, plaja 255 · 0,04 + 0,5; dala 1: x 256…299.
    const plaja = (k % nx) < 256 ? 255 * 0.04 + 0.5 : 43 * 0.04 + 0.5;
    // Dalele conversiei se cuantizează în sus (documentul v47, linia 3D): cel mult un pas de cod peste, niciodată sub.
    assert.ok(b >= a, `[${k}] ${b} sub ${a}`);
    assert.ok(b - a <= plaja / 65_534 + 1e-6, `[${k}] ${b} față de ${a}`);
  }
  assert.ok(r.z !== null && Math.abs(r.z.min - 0) < 1e-6 && Math.abs(r.z.max - (299 * 0.04 + 0.5)) < 1e-3, JSON.stringify(r.z));
});

test('o celulă greșită se refuză; o listă de altă lungime e greșeala celui care cere (aruncă)', async () => {
  await assert.rejects(reliefInBazin({ tip: 'din-grila', nx: 4, ny: 4, celula: 1, valori: new Float32Array(15) }), /15 valori pentru 4 × 4/);
  const celula = await reliefInBazin({ tip: 'din-grila', nx: 4, ny: 4, celula: 0, valori: new Float32Array(16) });
  assert.deepEqual(celula, { ok: false, cod: 'celula' });
});
