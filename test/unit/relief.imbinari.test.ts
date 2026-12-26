/**
 * Îmbinările reliefului (ADR 0382), pure, față de oracolul independent (`test/oracles/imbinari.ts`) și pe hârtie:
 * - oglindirea (§1, felia 22.B↑a): fiecare direcție, cu nx și ny pare și impare, golul copiat; rampa devine acoperiș;
 * apoi în worker, pe un relief rotit și mărit, celulă cu celulă, în toleranța cuantizării dalei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { motivImbinare, oglindeste, type DirectieOglinda, type Imbinare } from '../../src/relief/imbinari.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { oglindaO, type DirectieO } from '../oracles/imbinari.ts';

const sir = (a: ArrayLike<number>): (number | 'gol')[] => Array.from(a, (x) => (x !== x ? 'gol' : x));
const DIRECTII: readonly DirectieOglinda[] = ['stanga-dreapta', 'dreapta-stanga', 'jos-sus', 'sus-jos'];

/** Valorile unui strat din răspunsul workerului (gol = NaN). */
export function valori(r: RaspunsRelief, nx: number, ny: number): { readonly v: Float32Array; readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string } {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta');
  const d = daleDinHarta(h, (a) => r.octeti[a]);
  if (!d.ok) assert.fail('dale');
  return { v: grilaDinDale(nx, ny, d.dale), harta: r.harta, octeti: { ...r.octeti }, amprenta: r.amprenta };
}
export async function strat(v: ArrayLike<number>, nx: number, ny: number): Promise<{ readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string }> {
  const s = await stratDinGrila(v, nx, ny);
  return { harta: s.text, octeti: Object.fromEntries(s.octeti), amprenta: s.amprenta };
}

test('oglindirea: fiecare direcție, cu laturile pare și impare, bit cu bit față de oracol; golul copiat', () => {
  for (const [nx, ny] of [[4, 3], [5, 4], [7, 7], [1, 2]] as const) {
    const g = { nx, ny, celula: 0.5 }, v = new Float32Array(nx * ny);
    for (let k = 0; k < v.length; k++) v[k] = k % 5 === 3 ? NaN : Math.fround(0.25 * k - 1);
    for (const d of DIRECTII) {
      assert.deepEqual(sir(oglindeste(v, g, d)), sir(oglindaO(v, g, d as DirectieO)), `${nx} × ${ny}, ${d}`);
    }
  }
});

test('oglindirea pe hârtie: rampa z = u, stânga peste dreapta, dă acoperișul min(u, W − u); jos peste sus, z = v', () => {
  const nx = 8, ny = 3, c = 2, g = { nx, ny, celula: c }, v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = (i + 0.5) * c;
  const o = oglindeste(v, g, 'stanga-dreapta');
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = (i + 0.5) * c;
    assert.equal(o[j * nx + i], Math.min(u, nx * c - u), `(${i}, ${j})`);
  }
  // Pe o rampă pe X, jos peste sus nu schimbă nimic; pe una pe Y, sus devine oglinda de jos.
  assert.deepEqual(sir(oglindeste(v, g, 'jos-sus')), sir(v));
  const w = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) w[j * nx + i] = j;
  assert.deepEqual(sir(oglindeste(w, g, 'jos-sus')).slice(2 * nx), Array(nx).fill(0));
  assert.deepEqual(sir(oglindeste(w, g, 'sus-jos')).slice(0, nx), Array(nx).fill(2));
});

test('motivul: o direcție necunoscută se refuză; cele patru, nu', () => {
  for (const d of DIRECTII) assert.equal(motivImbinare({ fel: 'oglinda', directie: d }), null, d);
  assert.match(motivImbinare({ fel: 'oglinda', directie: 'diagonal' } as unknown as Imbinare) ?? '', /direc/);
});

test('în worker: oglindirea pe un strat cu goluri, celulă cu celulă față de oracol, în toleranța dalei; harta altei grile, refuzul', async () => {
  const nx = 37, ny = 26, c = 0.5, n = nx * ny, sursa = new Float64Array(n);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) sursa[j * nx + i] = (i * 3 + j) % 23 === 0 ? NaN : 1 + 0.05 * i - 0.04 * j;
  const st = await strat(sursa, nx, ny);
  const cere = (o: Imbinare, x = nx) => reliefInBazin({ tip: 'imbinare', nx: x, ny, celula: c, celulaFoaie: c, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, imbinare: o });
  const vechi = grilaDinDale(nx, ny, (() => { const h = hartaDinText(st.harta); const d = h && daleDinHarta(h, (a) => st.octeti[a]); if (!d || !d.ok) assert.fail('dale'); return d.dale; })());
  for (const d of DIRECTII) {
    const v = valori(await cere({ fel: 'oglinda', directie: d }), nx, ny).v, e = oglindaO(vechi, { nx, ny, celula: c }, d);
    for (let k = 0; k < n; k++) {
      if (e[k] !== e[k]) { assert.ok(v[k] !== v[k], `${d}: ${k} gol`); continue; }
      assert.ok(Math.abs(v[k]! - e[k]!) <= 8 / 65535 + 1e-6, `${d}: ${k} are ${v[k]}, oracolul ${e[k]}`);
    }
  }
  const r = await cere({ fel: 'oglinda', directie: 'jos-sus' }, nx + 1);
  assert.ok(!r.ok && r.cod === 'harta', JSON.stringify(r));
  const r2 = await cere({ fel: 'oglinda', directie: 'x' } as unknown as Imbinare);
  assert.ok(!r2.ok && r2.cod === 'operatie', JSON.stringify(r2));
});
