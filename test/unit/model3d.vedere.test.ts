import { test } from 'node:test';
import assert from 'node:assert/strict';
import { texturaCampModel } from '../../src/app/modelVedere3d.ts';

/**
 * Modelul 3D în vederea 3D (ADR 0350 §8, felia 20.1↑d-3): textura de înălțimi din câmpul conservativ al modelului, ca relieful
 * pe care îl taie CAM-ul (`reliefDinModel`): o celulă fără rețea (NaN) stă la baza modelului (0), înălțimile se scalează cu
 * scara elementului, iar o grilă prea mare pentru placa video se reduce cu k, luând maximul blocului (ce se vede de sus nu
 * coboară sub ce rămâne după tăiere).
 */

test('la k = 1, textura e câmpul: NaN la bază, înălțimile cu scara, vârful și cea mai joasă valoare', () => {
  const v = Float32Array.of(1, NaN, 3, 2, 5, NaN);
  const t = texturaCampModel({ nx: 3, ny: 2, v }, 2, 4096);
  assert.equal(t.k, 1);
  assert.deepEqual([t.w, t.h], [3, 2]);
  assert.deepEqual([...t.z], [2, 0, 6, 4, 10, 0]);
  assert.equal(t.varf, 10);
  assert.equal(t.jos, 0);
});

test('o grilă peste latura plăcii video se reduce cu k, cu maximul fiecărui bloc (și blocurile tăiate la margine)', () => {
  const nx = 5, ny = 3, v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = 10 * j + i;
  v[0] = NaN;
  const t = texturaCampModel({ nx, ny, v }, 1, 4);
  assert.equal(t.k, 2);
  assert.deepEqual([t.w, t.h], [3, 2]);
  // Blocurile 2 × 2: (0..1, 0..1), (2..3, 0..1), (4, 0..1); (0..1, 2), (2..3, 2), (4, 2).
  assert.deepEqual([...t.z], [11, 13, 14, 21, 23, 24]);
  assert.equal(t.varf, 24);
  assert.equal(t.jos, 11);
});

test('un câmp fără nicio celulă cu rețea stă tot la bază', () => {
  const t = texturaCampModel({ nx: 2, ny: 2, v: new Float32Array(4).fill(NaN) }, 1, 4096);
  assert.deepEqual([...t.z], [0, 0, 0, 0]);
  assert.equal(t.varf, 0);
  assert.equal(t.jos, 0);
});

test('maximul blocului e cel puțin fiecare valoare a lui, pe un câmp la întâmplare', () => {
  let x = 12345;
  const rnd = (): number => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const nx = 37, ny = 23, v = new Float32Array(nx * ny);
  for (let k = 0; k < v.length; k++) v[k] = rnd() < 0.2 ? NaN : rnd() * 40;
  const t = texturaCampModel({ nx, ny, v }, 1.5, 8);
  assert.ok(t.w <= 8 && t.h <= 8);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const c = v[j * nx + i]!, z = t.z[Math.floor(j / t.k) * t.w + Math.floor(i / t.k)]!;
      assert.ok(z >= (c === c ? c * 1.5 : 0) - 1e-9);
    }
  }
});
