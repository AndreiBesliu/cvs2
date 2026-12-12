import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { vedereaPotrivita } from '../../src/canvas/potrivire.ts';

/**
 * Potrivirea foii ocolește butoanele de pe planșă (felia 28.1↑f): foaia, cu riglele ei (20 px deasupra și în stânga), nu stă
 * sub un grup ținut deasupra pânzei (Lipire și Grilă, în Atelier). Dintre felurile în care se poate ocoli un grup (pe sub el
 * sau pe lângă el), câștigă cel cu foaia mai mare; fără loc (sub 100 px), potrivirea de până acum.
 */
const RIGLA = 20;
type R = { x: number; y: number; w: number; h: number };
const seAting = (a: R, b: R): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Foaia cu riglele ei, în pixelii pânzei. */
function foaieCuRigle(v: { scara: number; tx: number; ty: number }, f: { latime: number; inaltime: number }): R {
  return { x: v.tx - RIGLA, y: v.ty - f.inaltime * v.scara - RIGLA, w: f.latime * v.scara + RIGLA, h: f.inaltime * v.scara + RIGLA };
}

describe('vedereaPotrivita, cu grupuri de ocolit', () => {
  const zona = { x: 324, y: 293, w: 650, h: 355 };
  const foaie = { latime: 300, inaltime: 200 };
  // Lipire și Grilă, ca în Atelier la 1280 × 720: sus, în stânga zonei libere, la 12 px de margini.
  const pastile = { x: 336, y: 305, w: 178, h: 56 };

  it('fără grupuri, aceeași vedere ca înainte (Insulele n-au butoane pe planșă)', () => {
    assert.deepEqual(vedereaPotrivita(1280, 720, foaie, zona, []), vedereaPotrivita(1280, 720, foaie, zona));
  });

  it('un grup în afara zonei nu schimbă nimic', () => {
    assert.deepEqual(vedereaPotrivita(1280, 720, foaie, zona, [{ x: 10, y: 10, w: 100, h: 40 }]), vedereaPotrivita(1280, 720, foaie, zona));
  });

  it('pe hârtie: foaia lată ocolește pastilele pe lângă ele (scara 412 / 300), nu pe sub ele (239 / 200)', () => {
    const v = vedereaPotrivita(1280, 720, foaie, zona, [pastile]);
    // Pe lângă: zona de la x 514, lată 460 → (460 − 48) / 300 = 1,3733; înălțimea dă 307 / 200 = 1,535.
    assert.ok(Math.abs(v.scara - (412 / 300)) < 1e-9, String(v.scara));
    assert.equal(seAting(foaieCuRigle(v, foaie), pastile), false);
    // Și rămâne în zona liberă.
    const r = foaieCuRigle(v, foaie);
    assert.ok(r.x >= zona.x);
    assert.ok(r.x + r.w <= zona.x + zona.w);
    assert.ok(r.y >= zona.y);
    assert.ok(r.y + r.h <= zona.y + zona.h);
  });

  it('pe hârtie: foaia înaltă le ocolește pe sub ele', () => {
    const inalta = { latime: 200, inaltime: 300 };
    const z = { x: 0, y: 0, w: 500, h: 900 };
    const p = { x: 12, y: 12, w: 178, h: 56 };
    const v = vedereaPotrivita(500, 900, inalta, z, [p]);
    // Pe sub: zona de la y 68, înaltă 832 → min(452 / 200, 784 / 300) = 2,26; pe lângă: lată 310 → min(262 / 200, …) = 1,31.
    assert.ok(Math.abs(v.scara - (452 / 200)) < 1e-9, String(v.scara));
    assert.ok(v.ty - inalta.inaltime * v.scara - RIGLA >= p.y + p.h);
    assert.equal(seAting(foaieCuRigle(v, inalta), p), false);
  });

  it('fără loc pentru ocolire (zona rămasă sub 100 px), potrivirea de până acum', () => {
    const z = { x: 0, y: 0, w: 150, h: 150 };
    const p = { x: 12, y: 12, w: 120, h: 100 };
    assert.deepEqual(vedereaPotrivita(150, 150, foaie, z, [p]), vedereaPotrivita(150, 150, foaie, z));
  });

  it('un grup jos, în dreapta, se ocolește spre stânga sau în sus', () => {
    const p = { x: 324 + 650 - 12 - 172, y: 293 + 355 - 12 - 184, w: 172, h: 184 };
    const v = vedereaPotrivita(1280, 720, foaie, zona, [p]);
    assert.equal(seAting(foaieCuRigle(v, foaie), p), false);
  });
});
