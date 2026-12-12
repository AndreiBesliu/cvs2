/**
 * Zona din panou (felia 20.1↑f-4, ADR 0350, „Forma în document (20.1↑f-3)”): ce scrie panoul pe operațiile reliefului
 * (`cuZona`, `schimbaZona`) și zona cu care pornește fiecare fel (`zonaPentruFel`), pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conturZonePeFoaie, cuZona, schimbaZona, zonaPentruFel } from '../../src/model/zonaPanou.ts';
import { cutieContur } from '../../src/geom/cutie.ts';
import type { Document, Operatie, Piesa } from '../../src/model/document.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const fin = (v: Partial<Operatie> = {}): Operatie => ({
  id: 'f', tip: 'finisare', noduri: ['m'], scula: { numar: 2, nume: 'b', diametru: 6, forma: { tip: 'bila' } }, latura: 'pe-linie',
  sens: 'urcare', adancime: 10, pas: 3, pasLateral: 1, urechi: null, rampa: null, intrari: null, colturi: null, finisare: { unghi: 0 }, ...v,
} as Operatie);
const prof = (): Operatie => ({ ...fin(), id: 'p', tip: 'profil', latura: 'exterior', finisare: undefined } as unknown as Operatie);

/** Piesa: rădăcina mutată cu (5, 7); un relief de 40 × 20 (nx 40, ny 20, celula 1) la (10, 0); un dreptunghi și o linie. */
const piesa = (): Piesa => ({
  id: 'p',
  radacina: {
    tip: 'grup', id: 'g', matrice: { ...I, e: 5, f: 7 },
    copii: [
      { tip: 'element', id: 'm', forma: { tip: 'relief', nx: 40, ny: 20, celula: 1, straturi: [] } as never, matrice: { ...I, e: 10 } },
      { tip: 'element', id: 'e', forma: { tip: 'dreptunghi', latime: 8, inaltime: 6, razaColt: 0 }, matrice: { ...I } },
      { tip: 'element', id: 'l', forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 9, y: 0 }, s: { tip: 'L' } }] }, matrice: { ...I } },
    ],
  },
  operatii: [fin()],
} as unknown as Piesa);

test('cuZona: pune zona pe finisare și degroșare; null o scoate; alt fel de operație rămâne cum e', () => {
  const z = { fel: 'contur' as const, distanta: 2 };
  assert.deepEqual(cuZona(fin(), z).zona, z);
  assert.equal('zona' in cuZona(fin({ zona: z } as Partial<Operatie>), null), false);
  assert.deepEqual(cuZona({ ...fin(), tip: 'degrosare', degrosare: { adaos: 0, unghi: 0 } } as Operatie, z).zona, z);
  const p = prof();
  assert.equal(cuZona(p, z), p);
});

test('schimbaZona: îmbină câmpurile (null scoate unul), păstrează cele necunoscute; fără zonă, nimic', () => {
  const o = fin({ zona: { fel: 'dreptunghi', x: 1, y: 2, w: 3, h: 4, viitor: 9 } } as Partial<Operatie>);
  assert.deepEqual(schimbaZona(o, { margine: 'trece', inJur: 'nivel', nivel: 2 }).zona, { fel: 'dreptunghi', x: 1, y: 2, w: 3, h: 4, viitor: 9, margine: 'trece', inJur: 'nivel', nivel: 2 });
  assert.deepEqual(schimbaZona(schimbaZona(o, { inJur: 'nivel', nivel: 2 }), { inJur: null, nivel: null }).zona, { fel: 'dreptunghi', x: 1, y: 2, w: 3, h: 4, viitor: 9 });
  // „În jur: fața” scoate nivelul (vine doar cu inJur: nivel).
  assert.deepEqual(schimbaZona(schimbaZona(o, { inJur: 'nivel', nivel: 2 }), { inJur: 'fata' }).zona?.['nivel'], undefined);
  const fara = fin();
  assert.equal(schimbaZona(fara, { margine: 'trece' }), fara);
});

test('zonaPentruFel: dreptunghiul e cutia elementelor operației în sistemul piesei (înaintea rădăcinii); conturul pornește la 0 mm', () => {
  const p = piesa(), o = p.operatii[0]!;
  // Relieful la (10, 0) în grup; mutarea grupului cu (5, 7) e a piesei, iar zona se mută cu ea: cutia [10, 50] × [0, 20].
  assert.deepEqual(zonaPentruFel(p, o, 'dreptunghi'), { ok: true, zona: { fel: 'dreptunghi', x: 10, y: 0, w: 40, h: 20 } });
  assert.deepEqual(zonaPentruFel(p, o, 'contur'), { ok: true, zona: { fel: 'contur', distanta: 0 } });
});

test('zonaPentruFel: vectorii sunt contururile închise ale piesei (fără relief, model sau căi deschise); fără ele, refuz', () => {
  const p = piesa(), o = p.operatii[0]!;
  assert.deepEqual(zonaPentruFel(p, o, 'vectori'), { ok: true, zona: { fel: 'vectori', noduri: ['e'] } });
  const doarRelief = { ...p, radacina: { ...p.radacina, copii: (p.radacina as { copii: unknown[] }).copii.slice(0, 1) } } as unknown as Piesa;
  const r = zonaPentruFel(doarRelief, o, 'vectori');
  assert.deepEqual(r, { ok: false, motiv: 'motiv.zona-fara-vectori' });
});

test('zonaPentruFel păstrează marginea și nivelul zonei de acum, când se schimbă felul', () => {
  const p = piesa(), o = fin({ zona: { fel: 'contur', distanta: 3, margine: 'centru', inJur: 'nivel', nivel: 4 } } as Partial<Operatie>);
  assert.deepEqual(zonaPentruFel(p, o, 'vectori'), { ok: true, zona: { fel: 'vectori', noduri: ['e'], margine: 'centru', inJur: 'nivel', nivel: 4 } });
});

// ---------------------------------------------------------------------------------------------------------------
// Zona pe planșă (felia 20.1↑f-5): contururile zonelor instanțelor alese, în lume.


const docZone = (zona: unknown, rotire = 0): Document => {
  const p = piesa();
  return {
    schema: 43, rev: 0,
    piese: [{ ...p, operatii: [fin({ zona } as Partial<Operatie>), { ...fin({ zona } as Partial<Operatie>), id: 'd', tip: 'degrosare', degrosare: { adaos: 0, unghi: 0 } } as Operatie] }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 100, y: 50, rotire }] }],
  } as unknown as Document;
};
const cutie = (c: Parameters<typeof cutieContur>[0]): number[] => {
  const k = cutieContur(c);
  return [k.minX, k.minY, k.maxX, k.maxY].map((v) => Math.round(v * 1e9) / 1e9);
};

test('zona pe planșă: dreptunghiul, prin rădăcină și instanță, o singură dată pentru cele două operații; doar instanțele alese', () => {
  const d = docZone({ fel: 'dreptunghi', x: 1, y: 2, w: 10, h: 4 });
  const z = conturZonePeFoaie(d, 0, new Set(['i']));
  assert.equal(z.length, 1);
  // Colțul (1, 2) + rădăcina (5, 7) + instanța (100, 50).
  assert.deepEqual(cutie(z[0]!), [106, 59, 116, 63]);
  assert.deepEqual(conturZonePeFoaie(d, 0, new Set()), []);
  assert.deepEqual(conturZonePeFoaie(d, 0, new Set(['alta'])), []);
});

test('zona pe planșă: dreptunghiul rotit în jurul colțului; instanța rotită cu 90°', () => {
  const r = conturZonePeFoaie(docZone({ fel: 'dreptunghi', x: 0, y: 0, w: 10, h: 4, unghi: 90 }), 0, new Set(['i']));
  // Rotit cu 90° în jurul colțului: x în [−4, 0], y în [0, 10]; + rădăcina (5, 7): [1, 5] × [7, 17]; + instanța.
  assert.deepEqual(cutie(r[0]!), [101, 57, 105, 67]);
  // Cu colțul la (3, 2): rotit în jurul lui, x în [−1, 3], y în [2, 12]; + rădăcina; + instanța.
  const r2 = conturZonePeFoaie(docZone({ fel: 'dreptunghi', x: 3, y: 2, w: 10, h: 4, unghi: 90 }), 0, new Set(['i']));
  assert.deepEqual(cutie(r2[0]!), [104, 59, 108, 69]);
  const rot = conturZonePeFoaie(docZone({ fel: 'dreptunghi', x: 0, y: 0, w: 10, h: 4 }, 90), 0, new Set(['i']));
  // Piesa: [5, 15] × [7, 11]; rotită cu 90° (x, y) → (−y, x): [−11, −7] × [5, 15]; + (100, 50).
  assert.deepEqual(cutie(rot[0]!), [89, 55, 93, 65]);
});

test('zona pe planșă: vectorii (dreptunghiul `e` al piesei); conturul nu se desenează (silueta e a câmpului)', () => {
  const v = conturZonePeFoaie(docZone({ fel: 'vectori', noduri: ['e'] }), 0, new Set(['i']));
  assert.equal(v.length, 1);
  assert.deepEqual(cutie(v[0]!), [105, 57, 113, 63]);
  assert.deepEqual(conturZonePeFoaie(docZone({ fel: 'contur', distanta: 2 }), 0, new Set(['i'])), []);
});
