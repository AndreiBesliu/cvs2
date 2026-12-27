/**
 * Urechile decupării 3D (felia 20.2↑a-3, ADR 0352 §3): puse „unde ține” (ADR 0211, b), pe fundul foii tăiate fără ele, deci
 * fiecare ureche ține piesa de lemnul legat de marginea plăcii. Programul exportat e judecat de oracolul decupării
 * (`test/oracles/decupare3d.ts`): o ureche e o punte între piesă și placa legată de marginea ferestrei (o insulă rămasă într-o
 * cavitate nu e placă), cu o arie minimă la grosimea plină. Formele recenziilor lui 20.2↑a-2: U-uri cu fanta îngustă (6,75–7,5
 * mm, unde axele celor două treceri ajung la sub 1 mm), C, C-inele cu gura de 7–11 mm (sub 4R, lemnul din cavitate e desprins
 * de placă), o furcă, un pieptene, L-ul; 2, 3, 4, 5 și 6 urechi; rotite și oglindite. Unde lemnul de care să țină nu ajunge,
 * mai puține urechi, cu avertismentul spus. Modurile pe laturi și alese pe desen se refuză pe decupare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { cheieCampModel, modeleFinisare } from '../../src/model/finisare.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { VERSIUNE_SCHEMA, type Document, type FormaModel } from '../../src/model/document.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import { cutieO } from '../oracles/model3d.ts';
import { AmprentaD, judecaDecuparea, type CazDecupareD, type PctD } from '../oracles/decupare3d.ts';

type Liber = Record<string, unknown>;
type Cutii = ReadonlyArray<readonly [number, number, number, number]>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const CELULA = 0.25, GROSIME_URECHE = 3;
/**
 * Aria minimă a unei urechi la grosimea plină (mm²): puntea ține grosimea pe W − D = 2 mm de-a lungul drumului și pe banda
 * frezei (6 mm) de-a curmezișul, deci ~12 mm² pe o latură dreaptă; o ureche „mutată la limită” (20.2↑a-2) avea ~5 mm².
 */
const ARIA_MIN = 9;

const decupare = (v: Liber = {}): Liber => ({
  id: 'c', tip: 'profil', noduri: ['m'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
  adancime: 18, pas: 6, urechi: { numar: 4, latime: 8, grosime: GROSIME_URECHE }, rampa: null, intrari: null, colturi: null, ...v,
});

async function formaModel(T: Float32Array): Promise<FormaModel> {
  const camp = campConservativ(T, {}, CELULA), c = cutieRetea(T);
  return {
    tip: 'model', retea: await amprentaRetea(T), fisier: 'piesa.stl', triunghiuri: T.length / 9,
    cutie: { min: [...c.min], max: [...c.max] }, asezare: {}, celula: CELULA, marime: [...camp.marime],
  } as FormaModel;
}

/**
 * Piesa la (60, 60) pe o foaie de 250 × 200, rotită cu `rotire`; oglindită față de x = 30 a elementului cu `oglinda`. `alte`:
 * încă o instanță a aceleiași piese la fiecare (x, y) dat.
 */
function doc(forma: Liber, op: Liber, rotire: number, oglinda: boolean, alte: ReadonlyArray<readonly [number, number]> = []): Document {
  const m = oglinda ? { a: -1, b: 0, c: 0, d: 1, e: 30, f: 0 } : { ...I };
  const r = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice: m }] }, operatii: [op] }],
    foi: [{ id: 'f1', stoc: { latime: 250, inaltime: 200, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 60, y: 60, rotire }, ...alte.map(([x, y], k) => ({ id: `i${k + 2}`, piesa: 'p', x, y, rotire }))] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

async function resurse(d: Document, T: Float32Array): Promise<ResurseRelief> {
  return Object.fromEntries(modeleFinisare(d, 0).map((f) => {
    const c = campConservativ(T, {}, f.celula);
    return [cheieCampModel(f), { camp: { nx: c.nx, ny: c.ny, v: c.v } }];
  }));
}

function inLume(rotire: number, oglinda: boolean): (p: PctD) => PctD {
  const t = (rotire * Math.PI) / 180, co = Math.round(Math.cos(t) * 1e12) / 1e12, si = Math.round(Math.sin(t) * 1e12) / 1e12;
  return (p) => {
    const x = oglinda ? 30 - p.x : p.x;
    return { x: co * x - si * p.y + 60, y: si * x + co * p.y + 60 };
  };
}

function cazul(cutii: Cutii, rotire: number, oglinda: boolean, numar: number): CazDecupareD {
  const L = inLume(rotire, oglinda);
  const amprenta = cutii.map(([a, b, c, e]) => [{ x: a, y: b }, { x: c, y: b }, { x: c, y: e }, { x: a, y: e }].map(L));
  const xs = amprenta.flat().map((p) => p.x), ys = amprenta.flat().map((p) => p.y), M = 14;
  return {
    amprenta: new AmprentaD(amprenta), decupare: /decupare 3D/, diametru: 6, pas: 6, grosime: 18,
    urechi: { grosime: GROSIME_URECHE, numar, ariaMin: ARIA_MIN }, marja: 4 * CELULA,
    fereastra: { x0: Math.min(...xs) - M, y0: Math.min(...ys) - M, x1: Math.max(...xs) + M, y1: Math.max(...ys) + M }, pasGrila: 0.25,
  };
}

type Iesire = { readonly text: string; readonly avertismente: readonly string[]; readonly desprinse: number };
async function exporta(cutii: Cutii, op: Liber, rotire: number, oglinda: boolean): Promise<Iesire> {
  const T = Float32Array.from(cutii.flatMap(([a, b, c, e]) => cutieO(a, b, 0, c, e, 10)));
  const d = doc(await formaModel(T), op, rotire, oglinda);
  const e = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' }, await resurse(d, T));
  if (!e.ok) assert.fail(e.motiv);
  return { text: textProgram(e.program), avertismente: e.avertismente ?? [], desprinse: e.desprinse.length };
}

/** Programul are exact `numar` urechi, fiecare punte între piesă și placa legată de margine, cu aria minimă; nimic altceva. */
async function toateUrechile(cutii: Cutii, numar: number, rotire: number, oglinda: boolean, op: Liber = {}): Promise<void> {
  const ies = await exporta(cutii, decupare({ urechi: { numar, latime: 8, grosime: GROSIME_URECHE }, ...op }), rotire, oglinda);
  const j = judecaDecuparea(ies.text, cazul(cutii, rotire, oglinda, numar));
  assert.deepEqual(j.incalcari.slice(0, 4), [], JSON.stringify(j.masuri));
  assert.equal(j.masuri.urechi, numar);
  assert.ok(j.masuri.tinuta);
  assert.equal(ies.desprinse, 0);
  assert.deepEqual(ies.avertismente.filter((a) => /urechi/.test(a)), [], 'nicio ureche lipsă');
}

const FORME: Record<string, Cutii> = {
  U: [[0, 0, 24, 5], [0, 0, 8, 22], [16, 0, 24, 22]],
  // Fantele înguste: în siluetă se strâng cu ~0,4 mm pe parte, deci axele trecerilor din fantă ajung la sub 1 mm.
  U675: [[0, 0, 22.75, 5], [0, 0, 8, 22], [14.75, 0, 22.75, 22]],
  U7: [[0, 0, 23, 5], [0, 0, 8, 22], [15, 0, 23, 22]],
  U75: [[0, 0, 23.5, 5], [0, 0, 8, 22], [15.5, 0, 23.5, 22]],
  C: [[0, 0, 22, 5], [0, 0, 5, 22], [0, 17, 22, 22]],
  L: [[0, 0, 20, 6], [0, 0, 6, 20]],
  Pieptene: [[0, 0, 40, 5], [0, 0, 8, 22], [16, 0, 24, 22], [32, 0, 40, 22]],
  Furca: [[0, 0, 5, 20], [12.5, 0, 17.5, 20], [0, 0, 17.5, 5]],
};
/** Un inel 30 × 30 cu pereții de 4 mm și gura de `w` mm în peretele din dreapta. */
const inel = (w: number): Cutii => {
  const a = 15 - w / 2, b = 15 + w / 2;
  return [[0, 0, 30, 4], [0, 0, 4, 30], [0, 26, 30, 30], [26, 0, 30, a], [26, b, 30, 30]];
};

for (const nume of ['U', 'U675', 'U7', 'U75', 'C']) {
  for (const numar of [4, 5]) {
    for (const [rotire, oglinda] of [[0, false], [17, false], [33, true]] as const) {
      test(`${nume}, ${numar} urechi (rotit cu ${rotire}°${oglinda ? ', oglindit' : ''}): fiecare ține piesa de placă`, async () => {
        await toateUrechile(FORME[nume]!, numar, rotire, oglinda);
      });
    }
  }
}

for (const [numar, rotire, oglinda] of [[2, 0, false], [3, 45, false], [6, 17, true]] as const) {
  test(`L, ${numar} urechi (rotit cu ${rotire}°${oglinda ? ', oglindit' : ''}): fiecare ține piesa de placă`, async () => {
    await toateUrechile(FORME['L']!, numar, rotire, oglinda);
  });
}

for (const [rotire, oglinda] of [[0, false], [0, true]] as const) {
  test(`pieptenele cu trei fante, 6 urechi${oglinda ? ', oglindit' : ''}: niciuna în fante`, async () => {
    await toateUrechile(FORME['Pieptene']!, 6, rotire, oglinda);
  });
}

test('furca rotită cu 80°, 3 urechi: fiecare ține piesa de placă', async () => {
  await toateUrechile(FORME['Furca']!, 3, 80, false);
});

// C-inelele: sub gura de 4R = 12 mm, cele două treceri din gură scot lemnul dintre ele, deci lemnul din cavitate e o insulă.
for (const w of [7, 10, 11]) {
  for (const rotire of [0, 17, 45]) {
    test(`C-inel cu gura de ${w} mm, 2 urechi (rotit cu ${rotire}°): niciuna pe insula din cavitate`, async () => {
      await toateUrechile(inel(w), 2, rotire, false);
    });
  }
}

test('cu intrări, urechile tot unde țin (U-ul, 4 urechi)', async () => {
  await toateUrechile(FORME['U']!, 4, 0, false, { intrari: { raza: 3 } });
  await toateUrechile(FORME['U7']!, 4, 17, false, { intrari: { raza: 3 } });
});

test('unde nu mai încap, mai puține urechi, cu avertismentul spus; fiecare pusă ține piesa', async () => {
  // Un pătrat de 10 × 10: perimetrul drumului (~59 mm) primește cel mult 6 urechi de 8 mm (golul pe buclă ≥ W / 0,9); cerute 12.
  const patrat: Cutii = [[0, 0, 10, 10]];
  const ies = await exporta(patrat, decupare({ urechi: { numar: 12, latime: 8, grosime: GROSIME_URECHE } }), 0, false);
  const av = ies.avertismente.filter((a) => /mai puține urechi/.test(a));
  assert.equal(av.length, 1, JSON.stringify(ies.avertismente));
  const k = Number(/: (\d+) din 12$/.exec(av[0]!)?.[1] ?? NaN);
  assert.ok(k >= 1 && k < 12, av[0] ?? '');
  const j = judecaDecuparea(ies.text, cazul(patrat, 0, false, k));
  assert.deepEqual(j.incalcari.slice(0, 4), [], JSON.stringify(j.masuri));
  assert.equal(j.masuri.urechi, k);
  assert.equal(ies.desprinse, 0);
});

test('unde lemnul nu ajunge (două piese la 8 mm: drumurile lor scot tot lemnul dintre ele), mai puține urechi, spuse; fiecare ține', async () => {
  const patrat: Cutii = [[0, 0, 10, 10]];
  const T = Float32Array.from(patrat.flatMap(([a, b, c, e]) => cutieO(a, b, 0, c, e, 10)));
  const d = doc(await formaModel(T), decupare({ urechi: { numar: 6, latime: 8, grosime: GROSIME_URECHE } }), 0, false, [[78, 60]]);
  const e = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' }, await resurse(d, T));
  if (!e.ok) assert.fail(e.motiv);
  const av = (e.avertismente ?? []).filter((a) => /mai puține urechi/.test(a));
  assert.equal(av.length, 1, JSON.stringify(e.avertismente));
  const cate = [...av[0]!.matchAll(/: (\d+) din 6/g)].map((m) => Number(m[1]));
  assert.equal(cate.length, 2, av[0] ?? '');
  assert.ok(cate.every((k) => k >= 1 && k < 6), av[0] ?? '');
  // Ambele piese, judecate împreună: urechile puse sunt punți, iar exportul nu spune nicio piesă desprinsă.
  const caz = cazul(patrat, 0, false, cate[0]! + cate[1]!);
  const doua: CazDecupareD = {
    ...caz,
    amprenta: new AmprentaD([
      [{ x: 60, y: 60 }, { x: 70, y: 60 }, { x: 70, y: 70 }, { x: 60, y: 70 }],
      [{ x: 78, y: 60 }, { x: 88, y: 60 }, { x: 88, y: 70 }, { x: 78, y: 70 }],
    ]),
    fereastra: { x0: 46, y0: 46, x1: 102, y1: 84 },
  };
  const j = judecaDecuparea(textProgram(e.program), doua);
  assert.deepEqual(j.incalcari.slice(0, 4), [], JSON.stringify(j.masuri));
  assert.equal(j.masuri.urechi, cate[0]! + cate[1]!);
  assert.equal(e.desprinse.length, 0);
});

test('pe decupare, urechile pe laturi și cele alese pe desen se refuză, cu motivul', async () => {
  const T = Float32Array.from(FORME['U']!.flatMap(([a, b, c, e]) => cutieO(a, b, 0, c, e, 10)));
  const f = await formaModel(T);
  for (const mod of ['lungi', 'scurte', 'mijloc', 'alese'] as const) {
    const d = doc(f, decupare({ urechi: { numar: 4, latime: 8, grosime: GROSIME_URECHE, mod, ...(mod === 'alese' ? { locuri: {} } : {}) } }), 0, false);
    const e = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' }, await resurse(d, T));
    assert.ok(!e.ok, mod);
    assert.match(e.motiv, mod === 'alese' ? /nu se aleg pe desen/ : /pe laturi/, `${mod}: ${e.motiv}`);
  }
});
