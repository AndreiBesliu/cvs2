/**
 * Celulele pline ale siluetei unui relief (felia 20.2↑a-2, ADR 0352 §2; recenzia lui 20.2↑a: la 4000², câmpul conservativ ținea
 * ~14 s din cele ~17 ale conturului). Celula e plină când modelul exact urcă peste baza reliefului undeva pe ea: câmpul
 * conservativ (maximul pe cele 9 puncte ale celulei, `campConservativ`) peste cea mai joasă valoare. Fiecare punct e o medie a
 * două valori (sau una singură), iar o medie e peste minim exact când una din valori e: deci celula e plină exact când una din
 * valorile {centrul, cei 4 vecini, (i + 1, j − 1), (i − 1, j + 1)} e peste minim (o dilatare pe întregi). Proba: pe câmpuri la
 * întâmplare, dilatarea e cel puțin cât calea de dinainte (la fel de prudentă sau mai prudentă), și la fel pe valori obișnuite.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { celulePlineRelief } from '../../src/cam/decupare3d.ts';
import { campConservativ } from '../../src/cam/reliefFinisare.ts';

function prinCamp(z: Float64Array, nx: number, ny: number): Uint8Array {
  let min = Infinity;
  for (const v of z) if (v < min) min = v;
  const F = campConservativ(z, nx, ny), plin = new Uint8Array(nx * ny);
  for (let k = 0; k < plin.length; k++) plin[k] = F[k]! > min ? 1 : 0;
  return plin;
}

test('dilatarea dă exact celulele câmpului conservativ peste bază, pe 400 de câmpuri la întâmplare (și pe margini)', () => {
  let s = 20202;
  const rnd = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  let pline = 0, goale = 0;
  for (let k = 0; k < 400; k++) {
    const nx = 1 + Math.floor(rnd() * 24), ny = 1 + Math.floor(rnd() * 24), baza = [0, -3.25, 7, 1e-3][k % 4]!;
    // Puține celule peste bază (pete și puncte izolate), restul exact la bază: acolo se vede dilatarea.
    const p = [0.02, 0.1, 0.4][k % 3]!, z = new Float64Array(nx * ny).fill(baza);
    for (let q = 0; q < z.length; q++) if (rnd() < p) z[q] = baza + 0.001 + rnd() * 5;
    const a = celulePlineRelief(z, nx, ny), b = prinCamp(z, nx, ny);
    assert.deepEqual([...a], [...b], `câmpul ${k} (${nx} × ${ny})`);
    for (const x of a) if (x) pline++; else goale++;
  }
  assert.ok(pline > 1000 && goale > 1000, `${pline} pline, ${goale} goale`);
});

test('la valori lipite de bază (o medie care se rotunjește la bază), dilatarea e mai prudentă: o celulă în plus, niciuna lipsă', () => {
  // 1 și următorul număr reprezentabil: (1 + ε) + 1 se rotunjește la 2, deci media e 1 = baza, iar câmpul nu vede celula vecină.
  const urm = 1 + Number.EPSILON, nx = 3, ny = 3, z = new Float64Array(nx * ny).fill(1);
  z[4] = urm;
  const a = celulePlineRelief(z, nx, ny), b = prinCamp(z, nx, ny);
  for (let k = 0; k < z.length; k++) assert.ok(a[k]! >= b[k]!, `celula ${k}: câmpul o vede plină, dilatarea nu`);
  assert.equal(a[1], 1, 'vecina de jos a centrului, plină prin dilatare');
  assert.equal(b[1], 0, 'pe câmp, media cu baza se rotunjește la bază');
});

test('un relief plat (toate valorile la bază) n-are nicio celulă plină', () => {
  assert.deepEqual([...celulePlineRelief(new Float64Array(12).fill(2.5), 4, 3)], new Array(12).fill(0));
});
