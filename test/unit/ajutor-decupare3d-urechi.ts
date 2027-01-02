/**
 * Ajutoarele probelor urechilor decupării 3D (felia 20.2↑a-3, 20.2↑a-4): documentul cu un model din cutii, resursele, exportul
 * și cazul oracolului decupării (`test/oracles/decupare3d.ts`), plus centrele urechilor citite din G-code, pe trecerea de jos.
 */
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
import { AmprentaD, citesteD, judecaDecuparea, type CazDecupareD, type PctD } from '../oracles/decupare3d.ts';

export type Liber = Record<string, unknown>;
export type Cutii = ReadonlyArray<readonly [number, number, number, number]>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
export const CELULA = 0.25, GROSIME_URECHE = 3;
/**
 * Aria minimă a unei urechi la grosimea plină (mm²): puntea ține grosimea pe W − D = 2 mm de-a lungul drumului și pe banda
 * frezei (6 mm) de-a curmezișul, deci ~12 mm² pe o latură dreaptă; o ureche „mutată la limită” (20.2↑a-2) avea ~5 mm².
 */
export const ARIA_MIN = 9;

export const decupare = (v: Liber = {}): Liber => ({
  id: 'c', tip: 'profil', noduri: ['m'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
  adancime: 18, pas: 6, urechi: { numar: 4, latime: 8, grosime: GROSIME_URECHE }, rampa: null, intrari: null, colturi: null, ...v,
});

export async function formaModel(T: Float32Array): Promise<FormaModel> {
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
export function doc(forma: Liber, op: Liber, rotire: number, oglinda: boolean, alte: ReadonlyArray<readonly [number, number]> = []): Document {
  const m = oglinda ? { a: -1, b: 0, c: 0, d: 1, e: 30, f: 0 } : { ...I };
  const r = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice: m }] }, operatii: [op] }],
    foi: [{ id: 'f1', stoc: { latime: 250, inaltime: 200, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 60, y: 60, rotire }, ...alte.map(([x, y], k) => ({ id: `i${k + 2}`, piesa: 'p', x, y, rotire }))] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

export async function resurse(d: Document, T: Float32Array): Promise<ResurseRelief> {
  return Object.fromEntries(modeleFinisare(d, 0).map((f) => {
    const c = campConservativ(T, {}, f.celula);
    return [cheieCampModel(f), { camp: { nx: c.nx, ny: c.ny, v: c.v } }];
  }));
}

export function inLume(rotire: number, oglinda: boolean): (p: PctD) => PctD {
  const t = (rotire * Math.PI) / 180, co = Math.round(Math.cos(t) * 1e12) / 1e12, si = Math.round(Math.sin(t) * 1e12) / 1e12;
  return (p) => {
    const x = oglinda ? 30 - p.x : p.x;
    return { x: co * x - si * p.y + 60, y: si * x + co * p.y + 60 };
  };
}

export function cazul(cutii: Cutii, rotire: number, oglinda: boolean, numar: number): CazDecupareD {
  const L = inLume(rotire, oglinda);
  const amprenta = cutii.map(([a, b, c, e]) => [{ x: a, y: b }, { x: c, y: b }, { x: c, y: e }, { x: a, y: e }].map(L));
  const xs = amprenta.flat().map((p) => p.x), ys = amprenta.flat().map((p) => p.y), M = 14;
  return {
    amprenta: new AmprentaD(amprenta), decupare: /decupare 3D/, diametru: 6, pas: 6, grosime: 18,
    urechi: { grosime: GROSIME_URECHE, numar, ariaMin: ARIA_MIN }, marja: 4 * CELULA,
    fereastra: { x0: Math.min(...xs) - M, y0: Math.min(...ys) - M, x1: Math.max(...xs) + M, y1: Math.max(...ys) + M }, pasGrila: 0.25,
  };
}

export type Iesire = { readonly text: string; readonly avertismente: readonly string[]; readonly desprinse: number };
export async function exporta(cutii: Cutii, op: Liber, rotire: number, oglinda: boolean): Promise<Iesire> {
  const T = Float32Array.from(cutii.flatMap(([a, b, c, e]) => cutieO(a, b, 0, c, e, 10)));
  const d = doc(await formaModel(T), op, rotire, oglinda);
  const e = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' }, await resurse(d, T));
  if (!e.ok) assert.fail(e.motiv);
  return { text: textProgram(e.program), avertismente: e.avertismente ?? [], desprinse: e.desprinse.length };
}

/** Programul are exact `numar` urechi, fiecare punte între piesă și placa legată de margine, cu aria minimă; nimic altceva. */
export async function toateUrechile(cutii: Cutii, numar: number, rotire: number, oglinda: boolean, op: Liber = {}): Promise<void> {
  const ies = await exporta(cutii, decupare({ urechi: { numar, latime: 8, grosime: GROSIME_URECHE }, ...op }), rotire, oglinda);
  const j = judecaDecuparea(ies.text, cazul(cutii, rotire, oglinda, numar));
  assert.deepEqual(j.incalcari.slice(0, 4), [], JSON.stringify(j.masuri));
  assert.equal(j.masuri.urechi, numar);
  assert.ok(j.masuri.tinuta);
  assert.equal(ies.desprinse, 0);
  assert.deepEqual(ies.avertismente.filter((a) => /urechi/.test(a)), [], 'nicio ureche lipsă');
}

export const FORME: Record<string, Cutii> = {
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
export const inel = (w: number): Cutii => {
  const a = 15 - w / 2, b = 15 + w / 2;
  return [[0, 0, 30, 4], [0, 0, 4, 30], [0, 26, 30, 30], [26, 0, 30, a], [26, b, 30, 30]];
};

/** Foaia și instanțele, pentru probele cu piesa lângă marginea foii (felia 20.2↑a-4). */
export type Asezare = {
  readonly rotire?: number; readonly oglinda?: boolean;
  readonly foaie?: { readonly latime: number; readonly inaltime: number; readonly grosime: number };
  readonly instante?: ReadonlyArray<readonly [number, number]>;
};

/** Documentul piesei din cutii, cu așezarea dată (implicit: la (60, 60), pe foaia de 250 × 200 × 18). */
export function docCu(forma: Liber, op: Liber, a: Asezare = {}): Document {
  const m = a.oglinda ? { a: -1, b: 0, c: 0, d: 1, e: 30, f: 0 } : { ...I };
  const inst = a.instante ?? [[60, 60]];
  const r = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice: m }] }, operatii: [op] }],
    foi: [{ id: 'f1', stoc: a.foaie ?? { latime: 250, inaltime: 200, grosime: 18 }, instante: inst.map(([x, y], k) => ({ id: `i${k}`, piesa: 'p', x, y, rotire: a.rotire ?? 0 })) }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

/** Exportul piesei din cutii, cu așezarea dată și cu parametrii exportului în plus (de pildă confirmările). */
export async function exportaCu(cutii: Cutii, op: Liber, a: Asezare = {}, extra: Record<string, unknown> = {}): Promise<Awaited<ReturnType<typeof calculeazaExportul>>> {
  const T = Float32Array.from(cutii.flatMap(([x0, y0, x1, y1]) => cutieO(x0, y0, 0, x1, y1, 10)));
  const d = docCu(await formaModel(T), op, a);
  return calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus', ...extra }, await resurse(d, T));
}

/**
 * Centrele urechilor decupării, citite din G-code: mijlocul fiecărei bucăți a trecerii de jos ridicate la vârful urechilor
 * (Z = −(G − g)), în lume. `G`: grosimea plăcii, `g`: a urechilor.
 */
export function centreUrechiGcode(text: string, G: number, g: number): Array<readonly [number, number]> {
  const mut = textProgramMutari(text);
  const varf = -(G - g), out: Array<readonly [number, number]> = [];
  let jos = false, pct: Array<readonly [number, number]> = [];
  const inchide = (): void => { if (pct.length > 0) out.push(pct[Math.floor(pct.length / 2)]!); pct = []; };
  for (const m of mut) {
    if (Math.abs(m.b[2] + G) < 1e-3 || Math.abs(m.a[2] + G) < 1e-3) jos = true;
    if (m.rapida) { inchide(); jos = false; continue; }
    if (!jos) continue;
    if (Math.abs(m.b[2] - varf) < 1e-3 && Math.abs(m.a[2] - varf) < 1e-3) pct.push([m.a[0], m.a[1]], [m.b[0], m.b[1]]); else inchide();
  }
  inchide();
  return out;
}

function textProgramMutari(text: string): ReturnType<typeof citesteD> {
  return citesteD(text).filter((m) => /decupare 3D/.test(m.sectiune));
}
