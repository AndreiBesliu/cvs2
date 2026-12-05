/**
 * Zoomul pânzei din butoane și din gesturi (ADR 0250, felia 28.1↑e), pe hârtie:
 * - `zoomInJurul`: punctul foii de sub centrul ales rămâne pe loc, scara se înmulțește cu factorul, în marginile pânzei;
 * - `vedereaCiupita`: cu două degete, punctul foii de sub mijlocul lor de la început ajunge sub mijlocul lor de acum, iar
 *   scara urmează distanța dintre ele (apropiate de două ori, planșa se micșorează de două ori).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAS_ZOOM, zoomInJurul } from '../../src/canvas/gesturi.ts';
import { vedereaCiupita } from '../../src/canvas/douaDegete.ts';
import { SCARA_MAXIMA, SCARA_MINIMA, type Vedere } from '../../src/canvas/protocol.ts';

/** Punctul foii (mm) de sub un pixel al pânzei, ca în `Panza.laDocument`. */
const laFoaie = (v: Vedere, sx: number, sy: number): { x: number; y: number } => ({ x: (sx - v.tx) / v.scara, y: (v.ty - sy) / v.scara });

const aproape = (a: number, b: number, mesaj: string): void => { assert.ok(Math.abs(a - b) < 1e-9, `${mesaj}: ${a} față de ${b}`); };

test('zoomInJurul: scara × 1,25, iar punctul de sub centru rămâne pe loc', () => {
  const v: Vedere = { scara: 2, tx: 100, ty: 500 };
  const n = zoomInJurul(v, PAS_ZOOM, 300, 200);
  assert.equal(PAS_ZOOM, 1.25);
  aproape(n.scara, 2.5, 'scara');
  // Pe hârtie: sub (300, 200) stă punctul foii (100, 150); după zoom, tx = 300 − 100·2,5 = 50, ty = 200 + 150·2,5 = 575.
  aproape(n.tx, 50, 'tx');
  aproape(n.ty, 575, 'ty');
  const p0 = laFoaie(v, 300, 200), p1 = laFoaie(n, 300, 200);
  aproape(p1.x, p0.x, 'x');
  aproape(p1.y, p0.y, 'y');
});

test('zoomInJurul: micșorarea e inversa măririi', () => {
  const v: Vedere = { scara: 3.7, tx: -42, ty: 310 };
  const n = zoomInJurul(zoomInJurul(v, PAS_ZOOM, 120, 80), 1 / PAS_ZOOM, 120, 80);
  aproape(n.scara, v.scara, 'scara');
  aproape(n.tx, v.tx, 'tx');
  aproape(n.ty, v.ty, 'ty');
});

test('zoomInJurul: scara rămâne între marginile pânzei, iar la margine vederea nu se mișcă', () => {
  const sus: Vedere = { scara: SCARA_MAXIMA, tx: 10, ty: 20 };
  assert.deepEqual(zoomInJurul(sus, PAS_ZOOM, 400, 300), sus);
  const jos: Vedere = { scara: SCARA_MINIMA, tx: 10, ty: 20 };
  assert.deepEqual(zoomInJurul(jos, 1 / PAS_ZOOM, 400, 300), jos);
  aproape(zoomInJurul({ scara: SCARA_MAXIMA / 1.1, tx: 0, ty: 0 }, PAS_ZOOM, 0, 0).scara, SCARA_MAXIMA, 'scara maximă');
});

test('vedereaCiupita: degetele depărtate de două ori măresc de două ori, în jurul mijlocului lor', () => {
  const v0: Vedere = { scara: 1.5, tx: 40, ty: 600 };
  // Degetele la (200, 300) și (400, 300): mijlocul (300, 300), distanța 200. Apoi la (100, 300) și (500, 300): distanța 400.
  const n = vedereaCiupita(v0, { x: 200, y: 300 }, { x: 400, y: 300 }, { x: 100, y: 300 }, { x: 500, y: 300 });
  aproape(n.scara, 3, 'scara');
  const p0 = laFoaie(v0, 300, 300), p1 = laFoaie(n, 300, 300);
  aproape(p1.x, p0.x, 'x');
  aproape(p1.y, p0.y, 'y');
});

test('vedereaCiupita: degetele mutate împreună mută planșa, fără zoom', () => {
  const v0: Vedere = { scara: 2, tx: 0, ty: 400 };
  const n = vedereaCiupita(v0, { x: 100, y: 100 }, { x: 200, y: 160 }, { x: 130, y: 60 }, { x: 230, y: 120 });
  aproape(n.scara, 2, 'scara');
  aproape(n.tx, 30, 'tx');
  aproape(n.ty, 360, 'ty');
});

test('vedereaCiupita: apropiate și mutate, punctul de sub mijlocul de la început ajunge sub mijlocul de acum', () => {
  const v0: Vedere = { scara: 4, tx: -120, ty: 900 };
  const a0 = { x: 150, y: 400 }, b0 = { x: 450, y: 200 };
  const a1 = { x: 260, y: 350 }, b1 = { x: 380, y: 270 };
  const n = vedereaCiupita(v0, a0, b0, a1, b1);
  const d0 = Math.hypot(300, 200), d1 = Math.hypot(120, 80);
  aproape(n.scara, (4 * d1) / d0, 'scara');
  const p0 = laFoaie(v0, 300, 300), p1 = laFoaie(n, 320, 310);
  aproape(p1.x, p0.x, 'x');
  aproape(p1.y, p0.y, 'y');
});

test('vedereaCiupita: degetele în același punct nu împart la zero; scara rămâne în margini', () => {
  const v0: Vedere = { scara: 2, tx: 0, ty: 0 };
  const n = vedereaCiupita(v0, { x: 10, y: 10 }, { x: 10, y: 10 }, { x: 50, y: 50 }, { x: 60, y: 50 });
  assert.ok(Number.isFinite(n.scara) && Number.isFinite(n.tx) && Number.isFinite(n.ty));
  assert.equal(n.scara, 2);
  const departe = vedereaCiupita({ scara: 900, tx: 0, ty: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 0 }, { x: 1000, y: 0 });
  assert.equal(departe.scara, SCARA_MAXIMA);
});
