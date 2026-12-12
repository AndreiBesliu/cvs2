/**
 * Zona din panou (felia 20.1↑f-4a, ADR 0350, „Forma în document (20.1↑f-3)”): ce scrie panoul pe operațiile reliefului
 * (`cuZona`, `schimbaZona`) și zona cu care pornește fiecare fel (`zonaPentruFel`), pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuZona, schimbaZona, zonaPentruFel } from '../../src/model/zonaPanou.ts';
import type { Operatie, Piesa } from '../../src/model/document.ts';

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
