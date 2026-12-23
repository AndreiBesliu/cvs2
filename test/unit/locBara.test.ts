/**
 * Locul barei selecției (felia 28.2↑-42, `src/canvas/locBara.ts`): pe sute de cutii și zone la întâmplare, bara stă toată
 * în zonă și nu atinge niciun mâner al Transformării, dacă există un loc liber; altfel stă în formă, sub laturile de sus.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { manereBara, susBara, type Drept } from '../../src/canvas/locBara.ts';
import { susEticheta } from '../../src/app/editareCalcul.ts';

const atinge = (a: Drept, b: Drept): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

test('cazurile de pe hârtie: sub formă, deasupra ei, în ea, fără loc', () => {
  const zona = { x0: 0, y0: 100, x1: 1000, y1: 700 };
  const o = { zona, left: 500, latime: 200, inaltime: 46 };
  // Sub: loc dedesubt; cu Transformarea, sub locul etichetei gestului de sub cutie (16 + 34 + 10: banda etichetei se oprește la 8 px deasupra barei, măsurată în trepte de 1/64 px; încă 2 px de marjă).
  assert.equal(susBara({ ...o, cutie: { x0: 400, y0: 200, x1: 600, y1: 300 }, cuRotire: false }), 312);
  assert.equal(susBara({ ...o, cutie: { x0: 400, y0: 200, x1: 600, y1: 300 }, cuRotire: true }), 360);
  // Forma trasă până sub bare (proba DXF din import.spec.ts): eticheta stă sub cutie, iar bara sub ea, nu peste ea.
  assert.equal(susBara({ ...o, cutie: { x0: 300, y0: 110, x1: 700, y1: 400 }, cuRotire: true }), 460);
  // Deasupra, fără Transformare: chiar peste latura de sus (10 px).
  assert.equal(susBara({ ...o, cutie: { x0: 400, y0: 500, x1: 600, y1: 690 }, cuRotire: false }), 500 - 10 - 46);
  // Deasupra, cu Transformarea: peste eticheta gestului de deasupra mânerului de rotire.
  assert.equal(susBara({ ...o, cutie: { x0: 400, y0: 500, x1: 600, y1: 690 }, cuRotire: true }), 500 - 26 - 34 - 4 - 46);
  // În formă: nici sub, nici deasupra nu e loc.
  assert.equal(susBara({ ...o, cutie: { x0: 100, y0: 130, x1: 900, y1: 690 }, cuRotire: false }), 142);
  // Cu Transformarea, eticheta gestului ar sta chiar sub bare: bara coboară sub ea (100 + 8 + 34 + 4).
  assert.equal(susBara({ ...o, cutie: { x0: 100, y0: 130, x1: 900, y1: 690 }, cuRotire: true }), 146);
  // Forma mai mare decât zona: în zonă, sus; cu Transformarea, sub eticheta gestului de lângă barele de sus (8 + 34 + 4).
  assert.equal(susBara({ ...o, cutie: { x0: 100, y0: 20, x1: 900, y1: 900 }, cuRotire: false }), 108);
  assert.equal(susBara({ ...o, cutie: { x0: 100, y0: 20, x1: 900, y1: 900 }, cuRotire: true }), 146);
});

test('pe 2 000 de cutii la întâmplare, un loc liber, dacă există, e găsit: bara în zonă, fără niciun mâner atins', () => {
  const r = aleator(42);
  let libere = 0;
  for (let k = 0; k < 2000; k++) {
    const zona = { x0: 0, y0: 60 + r() * 120, x1: 1280, y1: 560 + r() * 140 };
    const x0 = r() * 900, w = 20 + r() * 700, y0 = r() * 700, h = 10 + r() * 600;
    const cutie = { x0, y0, x1: x0 + w, y1: y0 + h };
    const cuRotire = r() < 0.5, latime = 120 + r() * 200, inaltime = 46 + (r() < 0.3 ? 40 : 0);
    const left = Math.min(Math.max((x0 + x0 + w) / 2, latime / 2 + 8), 1280 - latime / 2 - 8);
    const top = susBara({ cutie, zona, left, latime, inaltime, cuRotire });
    const bara = { x0: left - latime / 2, y0: top, x1: left + latime / 2, y1: top + inaltime };
    // Un loc liber, căutat pixel cu pixel pe toată zona.
    let exista = false;
    for (let y = zona.y0 + 8; y + inaltime <= zona.y1 - 8 && !exista; y++) {
      const b = { x0: bara.x0, y0: y, x1: bara.x1, y1: y + inaltime };
      exista = manereBara(cutie, cuRotire).every((m) => !atinge(b, m));
    }
    assert.ok(top >= zona.y0 + 8 - 1e-9 && top + inaltime <= zona.y1 - 8 + 1e-9 || !exista, `cutia ${k}: bara iese din zonă`);
    const libera = manereBara(cutie, cuRotire).every((m) => !atinge(bara, m));
    // Cele trei locuri (sub, deasupra, în formă) nu acoperă orice loc liber, dar unul liber dintre ele e ales întotdeauna,
    // iar fără niciunul bara stă în formă, sub mânerele de sus (latura de sus + 12, ținută în zonă).
    const susZona = cuRotire ? zona.y0 + 8 + 34 + 4 : zona.y0 + 8;
    if (!libera) assert.equal(top, Math.min(Math.max(y0 + 12, susZona), zona.y1 - 8 - inaltime), `cutia ${k}`);
    if (libera) libere++;
  }
  assert.ok(libere > 1500, `doar ${libere} locuri libere`);
});

test('fără Transformare nu e niciun mâner; cu ea, opt de scalare, cel de rotire și eticheta gestului, în ambele locuri', () => {
  const c = { x0: 0, y0: 100, x1: 200, y1: 300 };
  assert.deepEqual(manereBara(c, false), []);
  const m = manereBara(c, true);
  assert.equal(m.length, 11);
  assert.ok(m.some((x) => x.y0 < 100 - 26 && x.y1 > 100 - 26 && x.x0 < 100 && x.x1 > 100), 'mânerul de rotire');
});

// Felia 28.2↑-43 (recenzia 51150160226): eticheta gestului își caută locul singură (`susEticheta`, în banda dintre barele de
// sus și bara selecției, minus 8 px, ca în `Manere`). Cu bara pusă sub formă, eticheta trebuie să încapă între ele: altfel
// sare sub barele de sus, peste formă. Proba vede locul etichetei, nu doar constantele.
test('cu bara sub formă, eticheta gestului încape între formă și bară, fără s-o atingă', () => {
  const r = aleator(7);
  let sub = 0;
  // Chromium ține pozițiile în trepte de 1/64 px și taie restul: `Manere` măsoară bara puțin mai sus decât `top` (28.2↑-44).
  const masurat = (y: number): number => Math.floor(y * 64) / 64;
  for (let k = 0; k < 2000; k++) {
    const zona = { x0: 0, y0: 60 + r() * 120, x1: 1280, y1: 560 + r() * 140 };
    const x0 = r() * 900, w = 20 + r() * 700, y0 = r() * 700, h = 10 + r() * 600;
    const cutie = { x0, y0, x1: x0 + w, y1: y0 + h };
    const inaltime = 46 + (r() < 0.3 ? 40 : 0);
    const top = susBara({ cutie, zona, left: 640, latime: 200, inaltime, cuRotire: true });
    if (top <= cutie.y1) continue;
    sub++;
    const vizibil = { sus: zona.y0 + 8, jos: masurat(top) - 8 };
    const e = susEticheta(cutie.y0, cutie.y1, vizibil);
    const deasupra = cutie.y0 - 26 - 34;
    assert.ok(e === deasupra || e === cutie.y1 + 16, `cutia ${k}: eticheta sare la ${e} (cutia ${cutie.y0}–${cutie.y1}, bara la ${top})`);
    assert.ok(e + 34 <= top, `cutia ${k}: eticheta peste bară`);
  }
  assert.ok(sub > 300, `doar ${sub} bare sub formă`);
});
