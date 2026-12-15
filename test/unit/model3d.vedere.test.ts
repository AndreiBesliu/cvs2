import { test } from 'node:test';
import assert from 'node:assert/strict';
import { campFelie, texturaCampModel } from '../../src/app/modelVedere3d.ts';
import { cheieModel } from '../../src/app/modelDesen.ts';
import { cererePreviz } from '../../src/app/modelDesenCalcul.ts';
import type { FormaModel } from '../../src/model/document.ts';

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

/*
 * Felia 20.1↑d-4 (recenzia lui d-3): vederea nu reia încărcarea la o schimbare a documentului care lasă modelele la fel (o
 * mutare, altă piesă, un nume), iar un câmp de model căzut (rețeaua lipsă sau un motiv) se încearcă din nou, ca în CAM.
 */
import { aceleasiModele, deIncarcat } from '../../src/app/modelVedere3d.ts';

const fA = { tip: 'model' }, fB = { tip: 'model' }, fR = { tip: 'relief' };

test('aceleași modele: același loc, aceeași formă (obiectul), aceeași scară, în aceeași ordine; matricea nu contează', () => {
  const a: { slot: string; fel: 'model' | 'relief'; forma: object; s: number; matrice: number }[] = [{ slot: 'p1/e1', fel: 'model' as const, forma: fA, s: 1, matrice: 1 }, { slot: 'p2/e1', fel: 'relief' as const, forma: fR, s: 1, matrice: 2 }];
  const mutate = a.map((x, i) => ({ ...x, matrice: 9 + i }));
  assert.ok(aceleasiModele(a, mutate));
  assert.ok(!aceleasiModele(a, [{ ...a[0]!, forma: fB }, a[1]!]), 'altă formă, chiar egală ca text');
  assert.ok(!aceleasiModele(a, [{ ...a[0]!, s: 2 }, a[1]!]), 'altă scară');
  assert.ok(!aceleasiModele(a, [a[0]!]), 'un relief plecat');
  assert.ok(!aceleasiModele(a, [{ ...a[0]!, slot: 'p3/e1' }, a[1]!]), 'alt loc');
  assert.ok(!aceleasiModele(a, [a[1]!, a[0]!]), 'altă ordine: alt loc pe poziția lui');
});

test('de încărcat: un loc nou, altă formă, altă scară, sau un model căzut (lipsă sau cu motiv); un relief lipsă nu se reia singur', () => {
  const forme = new Map<string, { readonly fel: 'model' | 'relief'; readonly forma: object; readonly s?: number }>([
    ['nou', { fel: 'model', forma: fA, s: 1 }],
    ['acelasi', { fel: 'model', forma: fA, s: 1 }],
    ['scara', { fel: 'model', forma: fA, s: 2 }],
    ['alta', { fel: 'model', forma: fB, s: 1 }],
    ['lipsa', { fel: 'model', forma: fA, s: 1 }],
    ['motiv', { fel: 'model', forma: fA, s: 1 }],
    ['relief', { fel: 'relief', forma: fR }],
    ['relief-lipsa', { fel: 'relief', forma: fR }],
  ]);
  const tinute = new Map<string, { readonly forma: object; readonly s: number; readonly lipsa: boolean; readonly motiv?: string }>([
    ['acelasi', { forma: fA, s: 1, lipsa: false }],
    ['scara', { forma: fA, s: 1, lipsa: false }],
    ['alta', { forma: fA, s: 1, lipsa: false }],
    ['lipsa', { forma: fA, s: 1, lipsa: true }],
    ['motiv', { forma: fA, s: 1, lipsa: false, motiv: 'x' }],
    ['relief', { forma: fR, s: 1, lipsa: false }],
    ['relief-lipsa', { forma: fR, s: 1, lipsa: true }],
  ]);
  assert.deepEqual(deIncarcat(forme, tinute), ['nou', 'scara', 'alta', 'lipsa', 'motiv']);
});

test('o felie a unui model (ADR 0394 §4, felia 21.C↑c-3): textura e a ferestrei z′, ca grila pe care o taie CAM-ul; cheia desenului ține felia', () => {
  const c = { nx: 4, ny: 1, v: [NaN, 2, 5, 9] }, felie = { jos: 3, sus: 7 };
  // z′ = clamp(z, 3, 7) − 3; fără rețea, 0 (ca în CAM: `fereastraFelie` pe câmp).
  assert.deepEqual(Array.from(campFelie(c, felie).v), [0, 0, 2, 4]);
  assert.equal(campFelie(c, undefined), c);
  const x = texturaCampModel(campFelie(c, felie), 2, 4096);
  assert.deepEqual([...x.z], [0, 0, 4, 8]);
  assert.deepEqual([x.varf, x.jos], [8, 0]);
  const f = { tip: 'model', retea: 'a'.repeat(64), fisier: 'm.stl', triunghiuri: 1, cutie: { min: [0, 0, 0], max: [1, 1, 1] }, asezare: {}, celula: 0.5, marime: [1, 1, 1] } as unknown as FormaModel;
  assert.notEqual(cheieModel(f), cheieModel({ ...f, felie: { jos: 0, sus: 1 } }));
  assert.notEqual(cheieModel({ ...f, felie: { jos: 0, sus: 1 } }), cheieModel({ ...f, felie: { jos: 1, sus: 2 } }));
  // Cererea desenului de pe planșă poartă felia (fără ea, nimic în plus).
  const r = new Float32Array(9);
  assert.deepEqual(cererePreviz({ ...f, felie: { jos: 0, sus: 1 } }, r), { tip: 'previzualizare', retea: r, asezare: {}, celula: 0.5, felie: { jos: 0, sus: 1 } });
  assert.equal('felie' in cererePreviz(f, r), false);
});
