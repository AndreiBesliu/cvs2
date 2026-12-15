/**
 * Textura în document (ADR 0307, documentul v41; felia 17.A↑b): un document cu o operație `textura` trece prin ușă, prin lucrare
 * și prin postul real; programul exportat, pe oracolul simulării, nu taie sub −d_max și nici în afara desenului („Înăuntru”), iar
 * textura regulată are scobiturile pe hârtie. Lucrarea refuză ce nu e al texturii, cu motiv; „Centrul pe desen” nu intră în altă
 * piesă. Aceeași sămânță, același program.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { operatieCuRand, operatieCuRandRelief } from '../../src/model/formaFrezei.ts';
import type { Operatie } from '../../src/model/document.ts';
import { judeca, type GrilaOracol } from '../oracles/simulare.ts';
import { textProgram } from '../../src/post/octeti.ts';

type Op = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const textura = (extra: Op = {}, tx: Op = {}): Op => ({
  id: 't', tip: 'textura', noduri: ['a'], scula: BILA, latura: 'interior', sens: 'urcare', adancime: 1, pas: 3, pasLateral: 5,
  urechi: null, rampa: null, intrari: null, colturi: null,
  textura: { unghi: 0, lungimeMin: 10, lungimeMax: 10, suprapunere: 0, adancimeMin: 1, samanta: 1, forma: 'arc', margine: 'centru', ...tx },
  ...extra,
});
/** Dreptunghiul `a` de 100 × 20 la (10, 10), pe o foaie de 140 × 60 × 18; cu `b`, încă o piesă (decupată pe exterior), la (10, 32). */
function doc(operatii: Op[], cuB = false): unknown {
  const b = { id: 'q', radacina: { tip: 'element', id: 'b', matrice: { ...I, e: 10, f: 32 }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 10, razaColt: 0 } }, operatii: [{
    id: 'pb', tip: 'profil', noduri: ['b'], scula: { numar: 1, nume: 'plata 6', diametru: 6 }, latura: 'exterior', sens: 'urcare', adancime: 18, pas: 6,
    urechi: null, rampa: null, intrari: null, colturi: null,
  }] };
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [
      { id: 'p', radacina: { tip: 'grup', id: 'r', matrice: { ...I }, copii: [{ tip: 'element', id: 'a', matrice: { ...I, e: 10, f: 10 }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 20, razaColt: 0 } }] }, operatii },
      ...(cuB ? [b] : []),
    ],
    foi: [{
      id: 'f1', stoc: { latime: 140, inaltime: 60, grosime: 18 },
      instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }, ...(cuB ? [{ id: 'j', piesa: 'q', x: 0, y: 0, rotire: 0 }] : [])],
    }],
  };
}
const deschis = (d: unknown) => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
const motivJob = (d: unknown): string => { const r = programDinDocument(deschis(d)); return r.ok ? '' : r.motiv; };

test('textura regulată exportată, pe oracol: 4 rânduri de câte 10 scobituri adânci de 1, la mijloc −1 (±0,01), nimic sub −1', async () => {
  const r = await calculeazaExport(deschis(doc([textura()])), { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const text = textProgram(r.program);
  assert.match(text, /\(i\/a: textura, 40 scobituri, pana la 1 mm\)/);
  const G: GrilaOracol = { x0: 6, y0: 6, latime: 108, inaltime: 28, celula: 0.05 };
  const o = judeca(text, G, { tip: 'bila', diametru: 6 });
  assert.ok(o.varf >= -1 - 1e-6, `vârful la ${o.varf}`);
  const z = (x: number, y: number) => o.z[Math.floor((y - G.y0) / G.celula) * o.nx + Math.floor((x - G.x0) / G.celula)]!;
  // Rândurile la y = 12,5 … 27,5; scobiturile pe x în [10 + 10i, 20 + 10i].
  for (const y of [12.525, 17.525, 22.525, 27.525]) {
    for (let i = 0; i < 10; i++) assert.ok(Math.abs(z(15.025 + 10 * i, y) + 1) <= 0.01 + o.marja, `y ${y}, scobitura ${i}: ${z(15.025 + 10 * i, y)}`);
  }
});

test('„Înăuntru”, cu valorile la întâmplare și rândurile la 30°: pe oracol, nimic în afara desenului, nimic sub −d_max', async () => {
  const d = doc([textura({ adancime: 1.5 }, { unghi: 30, lungimeMin: 6, lungimeMax: 14, suprapunere: 2, adancimeMin: 0.5, samanta: 77, margine: 'inauntru' })]);
  const r = await calculeazaExport(deschis(d), { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const G: GrilaOracol = { x0: 6, y0: 6, latime: 108, inaltime: 28, celula: 0.1 };
  const o = judeca(textProgram(r.program), G, { tip: 'bila', diametru: 6 });
  assert.ok(o.varf >= -1.5 - 1e-6, `vârful la ${o.varf}`);
  let taiate = 0;
  for (let j = 0; j < o.ny; j++) for (let i = 0; i < o.nx; i++) {
    const v = o.z[j * o.nx + i]!;
    const x = G.x0 + (i + 0.5) * G.celula, y = G.y0 + (j + 0.5) * G.celula;
    if (v < -1e-6) taiate++;
    if (x < 10 || x > 110 || y < 10 || y > 30) assert.ok(v >= -1e-6 - o.marja, `tăiat în afara desenului la (${x.toFixed(2)}, ${y.toFixed(2)}): ${v}`);
  }
  assert.ok(taiate > 20000, `textura taie (${taiate} celule)`);
});

test('aceeași sămânță, același program; alta, alt program', async () => {
  const program = async (samanta: number) => {
    const r = await calculeazaExport(deschis(doc([textura({}, { lungimeMin: 6, lungimeMax: 14, suprapunere: 2, adancimeMin: 0.5, samanta })])), { origine: 'stanga-jos', z0: 'sus' });
    if (!r.ok) assert.fail(r.motiv);
    return textProgram(r.program);
  };
  assert.equal(await program(5), await program(5));
  assert.notEqual(await program(5), await program(6));
});

test('fiecare valoare a texturii (și pasul lateral, adâncimea) ajunge în program: schimbată, alt program', async () => {
  const baza = { lungimeMin: 6, lungimeMax: 14, suprapunere: 2, adancimeMin: 0.5, samanta: 5 };
  const program = async (extra: Op, tx: Op) => {
    const r = await calculeazaExport(deschis(doc([textura(extra, { ...baza, ...tx })])), { origine: 'stanga-jos', z0: 'sus' });
    if (!r.ok) assert.fail(r.motiv);
    return textProgram(r.program);
  };
  const referinta = await program({}, {});
  const variante: Array<[string, Op, Op]> = [
    ['unghiul', {}, { unghi: 15 }], ['lungimea minimă', {}, { lungimeMin: 8 }], ['lungimea maximă', {}, { lungimeMax: 12 }],
    ['suprapunerea', {}, { suprapunere: 1 }], ['adâncimea minimă', {}, { adancimeMin: 0.8 }], ['forma', {}, { forma: 'v' }],
    ['marginea', {}, { margine: 'inauntru' }], ['pasul lateral', { pasLateral: 4 }, {}], ['adâncimea', { adancime: 0.9 }, {}],
  ];
  for (const [ce, extra, tx] of variante) assert.notEqual(await program(extra, tx), referinta, ce);
});

test('textura are rândul conturului în fereastra exportului (felia 17.A↑d), nu al reliefului', () => {
  const o = textura() as unknown as Operatie;
  assert.equal(operatieCuRand(o), true);
  assert.equal(operatieCuRandRelief(o), false);
});

test('lucrarea refuză ce nu e al texturii, cu motiv; „Centrul pe desen” nu intră în altă piesă', () => {
  assert.match(motivJob(doc([textura({ latura: 'exterior' })])), /textură sapă înăuntrul/);
  assert.match(motivJob(doc([textura({ rampa: { lungime: 5 } })])), /textură sapă înăuntrul/);
  assert.match(motivJob(doc([textura({ strategie: { fel: 'paralel', unghi: 0 } })])), /altor operații, nu ale texturii/);
  assert.match(motivJob(doc([textura({ fundPlat: { scula: { numar: 2, nume: 'd', diametru: 6 }, pasLateral: 2.4 } })])), /altor operații, nu ale texturii|fundul plat/);
  assert.match(motivJob(doc([{ ...textura(), tip: 'profil', latura: 'pe-linie', id: 'x' }])), /valorile texturii sunt doar ale unei texturi/);
  assert.match(motivJob(doc([textura({ adancime: 4 })])), /o singură trecere/);
  assert.match(motivJob(doc([textura({ scula: { numar: 5, nume: 'profil', diametru: 6, forma: { tip: 'profil', puncte: [[0, 0], [3, 3]] } } })])), /profil/);
  // Piesa b stă la 2 mm deasupra lui a. Refuzul e prudent (ADR 0307, recenzia 47550282349): discul tăieturii bilei la 1 mm
  // (r = √5) se judecă pe tot conturul desenului, deci intră √5 − 2 = 0,236 mm în b, deși rândul de sus (la y = 27,5) ar urca
  // doar până la ~29,74, sub b (32). Cu alt unghi sau o distanță mai mică, rândurile ajung până la margine.
  assert.match(motivJob(doc([textura()], true)), /textura lui i\/a intră în piesa j\/b cu 0\.236 mm/);
  assert.equal(motivJob(doc([textura({}, { margine: 'inauntru' })], true)), '');
});
