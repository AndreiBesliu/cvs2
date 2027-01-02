/**
 * Felia 28.9↑s-7 (ADR 0297, „Implementarea 28.9↑s-7”; ADR 0133, precizarea din 02.01): drumul cel mai scurt (S1) nu trece
 * granița nivelurilor cuibăririi. Cu nivelul pe tăietură (felia 28.9↑g-8), două piese ale aceluiași rând (o operație într-o
 * instanță) pot sta pe niveluri diferite: o gaură prin foaie și o gaură mai mică din insula ei, tăiate de aceeași operație de
 * interior. Ordinea automată pune gaura mică întâi; fără nivel în cheia rândului, S1 le putea întoarce când gaura mare e mai
 * aproape de locul frezei, deci gaura mică se tăia într-un miez căzut.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, type Document, type FormaDoc, type Operatie } from '../../src/model/document.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { poarta, type ContextPoarta } from '../oracles/poarta.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';
import type { DocV47O } from '../oracles/document.ts';

const T = (x: number, y: number) => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
const T1 = { numar: 1, nume: 'freza plata', diametru: 6 };
const cerc = (raza: number): FormaDoc => ({ tip: 'cerc', raza });

type Op = { readonly id: string; readonly noduri: readonly string[]; readonly latura: Operatie['latura']; readonly adancime: number };

function piesa(id: string, elemente: readonly { id: string; raza: number }[], ops: readonly Op[]): Document['piese'][number] {
  return {
    id, radacina: { tip: 'grup', id: `${id}-g`, matrice: T(0, 0), copii: elemente.map((e) => ({ tip: 'element', id: e.id, forma: cerc(e.raza), matrice: T(0, 0) })) },
    operatii: ops.map((o) => ({
      id: o.id, tip: 'profil', noduri: [...o.noduri], scula: T1, latura: o.latura, sens: 'urcare', adancime: o.adancime, pas: 6,
      urechi: null, rampa: null, intrari: null, colturi: null,
    })),
  };
}

/**
 * Ținta R, la (150, 150): marginea o (r 80; doar desen, ca regiunea să fie par-impar), gaura x (r 60, interior prin foaie),
 * insula y (r 40, fără operație) și, în insulă, gaura z (r 20), tăiată de aceeași operație de interior ca x. Piesa Q (un cerc de
 * r 5, gravat 2 mm) stă în inelul dintre y și x, la unghiul dat, ca freza să rămână lângă x după ea.
 */
function document(unghi: number): Document {
  const R = piesa('r', [{ id: 'o', raza: 80 }, { id: 'x', raza: 60 }, { id: 'y', raza: 40 }, { id: 'z', raza: 20 }], [
    { id: 'int', noduri: ['x', 'z'], latura: 'interior', adancime: 18 },
  ]);
  const Q = piesa('q', [{ id: 'c', raza: 5 }], [{ id: 'i', noduri: ['c'], latura: 'interior', adancime: 2 }]);
  const d = documentNou({ latime: 300, inaltime: 300, grosime: 18 });
  const foaie = d.foi[0]!;
  const a = (unghi * Math.PI) / 180;
  return {
    ...d, piese: [Q, R],
    foi: [{ ...foaie, instante: [
      { id: 'q', piesa: 'q', x: 150 + 50 * Math.cos(a), y: 150 + 50 * Math.sin(a), rotire: 0 },
      { id: 'r', piesa: 'r', x: 150, y: 150, rotire: 0 },
    ] }],
  };
}

const ctxPoarta = (d: Document): ContextPoarta => ({
  foaie: { latime: 300, inaltime: 300, grosime: 18 }, origine: 'stanga-jos', z0: 'sus', diametruScula: 6, pas: 6,
  supracursa: 0, asteptareAx: 3, regiune: regiuneDinDocument(d as unknown as DocV47O), avansPlonjare: 300,
});

/** Ordinea etichetelor (instanța/elementul), fără repetiții consecutive. */
function etichete(text: string): string[] {
  const rez: string[] = [];
  for (const l of text.split('\n')) {
    const e = /^\(([a-z0-9]+\/[a-z0-9]+): /.exec(l);
    if (e && rez.at(-1) !== e[1]) rez.push(e[1]!);
  }
  return rez;
}

test('S1 nu întoarce două piese ale aceluiași rând aflate pe niveluri diferite (8 locuri ale frezei în jurul găurii)', async () => {
  let reordonate = 0;
  for (let unghi = 0; unghi < 360; unghi += 45) {
    const d = document(unghi);
    const a = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
    const b = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus', drumScurt: true });
    assert.ok(a.ok && b.ok, `${unghi}°: ${a.ok ? '' : a.motiv} ${b.ok ? '' : b.motiv}`);
    const ta = textProgram(a.fisiere[0]!), tb = textProgram(b.fisiere[0]!);
    // Martorul: în ordinea automată, gaura din insulă înaintea găurii care o cuprinde.
    assert.deepEqual(etichete(ta), ['q/c', 'r/z', 'r/x'], `${unghi}°: ordinea automată`);
    const eb = etichete(tb);
    assert.ok(eb.indexOf('r/z') < eb.indexOf('r/x'), `${unghi}°: cu drumul scurt, gaura mare înaintea celei din insula ei: ${eb.join(', ')}`);
    assert.deepEqual(poarta(tb, ctxPoarta(d)).filter((i) => i.invarianta === 15).map((i) => i.mesaj), [], `${unghi}°`);
    if (ta !== tb) reordonate++;
  }
  // Pe niciun loc nu mai e nimic de reordonat: fiecare rând are o singură piesă pe nivelul ei.
  assert.equal(reordonate, 0);
});

test('S1 reordonează mai departe piesele aceluiași rând de pe același nivel (găurile din insulă)', async () => {
  // Trei găuri mici în insulă, tăiate de aceeași operație cu x: pe nivelul 1, S1 le poate reordona între ele, iar x rămâne după.
  const R = {
    id: 'r', radacina: { tip: 'grup' as const, id: 'r-g', matrice: T(0, 0), copii: [
      { tip: 'element' as const, id: 'o', forma: cerc(80), matrice: T(0, 0) },
      { tip: 'element' as const, id: 'x', forma: cerc(60), matrice: T(0, 0) },
      { tip: 'element' as const, id: 'y', forma: cerc(40), matrice: T(0, 0) },
      { tip: 'element' as const, id: 'z1', forma: cerc(6), matrice: T(-25, 0) },
      { tip: 'element' as const, id: 'z2', forma: cerc(6), matrice: T(25, 0) },
      { tip: 'element' as const, id: 'z3', forma: cerc(6), matrice: T(0, 25) },
    ] },
    operatii: [
      { id: 'int', tip: 'profil' as const, noduri: ['x', 'z1', 'z2', 'z3'], scula: T1, latura: 'interior' as const, sens: 'urcare' as const, adancime: 18, pas: 6, urechi: null, rampa: null, intrari: null, colturi: null },
    ],
  } satisfies Document['piese'][number];
  const Q = piesa('q', [{ id: 'c', raza: 4 }], [{ id: 'i', noduri: ['c'], latura: 'interior', adancime: 2 }]);
  const d0 = documentNou({ latime: 300, inaltime: 300, grosime: 18 });
  const d: Document = { ...d0, piese: [Q, R], foi: [{ ...d0.foi[0]!, instante: [
    { id: 'q', piesa: 'q', x: 150 - 50, y: 150, rotire: 0 }, { id: 'r', piesa: 'r', x: 150, y: 150, rotire: 0 },
  ] }] };
  const a = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
  const b = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus', drumScurt: true });
  assert.ok(a.ok && b.ok, `${a.ok ? '' : a.motiv} ${b.ok ? '' : b.motiv}`);
  const ea = etichete(textProgram(a.fisiere[0]!)), eb = etichete(textProgram(b.fisiere[0]!));
  assert.deepEqual(ea, ['q/c', 'r/z1', 'r/z2', 'r/z3', 'r/x']);
  // De lângă q (la stânga), drumul scurt ia z1, apoi z3 (sus), apoi z2; x rămâne după ele.
  assert.deepEqual(eb, ['q/c', 'r/z1', 'r/z3', 'r/z2', 'r/x']);
  assert.deepEqual(poarta(textProgram(b.fisiere[0]!), ctxPoarta(d)).filter((i) => i.invarianta === 15).map((i) => i.mesaj), []);
});

test('și în „A mea” (cu ranguri): S1 nu întoarce gaura din insulă cu gaura care o cuprinde', async () => {
  const d0 = document(0);
  const d: Document = { ...d0, piese: d0.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, rang: p.id === 'q' ? 0 : 1 })) })) };
  const b = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus', drumScurt: true });
  assert.ok(b.ok, b.ok ? '' : b.motiv);
  const tb = textProgram(b.fisiere[0]!);
  assert.deepEqual(etichete(tb), ['q/c', 'r/z', 'r/x']);
  assert.deepEqual(poarta(tb, ctxPoarta(d)).filter((i) => i.invarianta === 15).map((i) => i.mesaj), []);
});
