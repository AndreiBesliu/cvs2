/**
 * Ajutoarele probelor părții buclei vecine (feliile 10.9↑g-13 și g-14, ADR 0032 §5 a): un document din câteva piese pe o
 * foaie, fiecare cu elementele și profilele ei, și măsura pe programul exportat (`test/oracles/degajariMasura.ts`) între
 * degajările unui colț al tăieturii A (T1) și tot ce taie restul (vecinele, alt T, chiar de același diametru).
 */
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { centreleSubFata, inPlus, materialIntre, primaSculaDin } from '../oracles/degajariMasura.ts';
import { judecaFoaia } from '../oracles/degajari.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';

type Liber = Record<string, unknown>;
export type P = readonly [number, number];
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
/** Numărul sculei tăieturii A (cea cu degajări); vecinele primesc T2. */
export const TA = 1;
export const TV = 2;

/** Un element: un dreptunghi (`l` × `h`, colțul stânga-jos în `x`, `y`) sau o cale închisă din linii. */
export type Forma = { readonly drept: readonly [number, number, number, number] } | { readonly cale: readonly P[] } | { readonly cerc: readonly [number, number, number] };
/** Un profil pe un element: `A` e tăietura cu degajări (T1), restul vecinele (T2). */
export type Profil = {
  readonly forma: Forma; readonly latura: 'interior' | 'exterior'; readonly D: number; readonly A?: boolean; readonly rho?: number;
};

/** Transformarea întregii foi: rotire cu θ în jurul lui (cx; cy), apoi oglindirea pe X. */
export type Transf = { readonly teta: number; readonly oglinda: boolean; readonly cx: number; readonly cy: number };
export const FARA: Transf = { teta: 0, oglinda: false, cx: 0, cy: 0 };

export const aplica = (t: Transf, [x, y]: P): P => {
  const r = (t.teta * Math.PI) / 180, co = Math.cos(r), si = Math.sin(r);
  const dx = x - t.cx, dy = y - t.cy;
  const rx = t.cx + dx * co - dy * si, ry = t.cy + dx * si + dy * co;
  return t.oglinda ? [2 * t.cx - rx, ry] : [rx, ry];
};

/** Forma elementului, în sistemul lui: dreptunghiul și cercul ca forme (oracolul condițiilor le are traseul exact), calea din linii. */
function forma(f: Forma, t: Transf): Liber {
  if ('cerc' in f) return { tip: 'cerc', raza: f.cerc[2] };
  if ('drept' in f) return { tip: 'dreptunghi', latime: f.drept[2], inaltime: f.drept[3], razaColt: 0 };
  return { tip: 'cale', inchis: true, varfuri: f.cale.map((p) => aplica(t, p)).map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) };
}

/** Matricea elementului: transformarea foii după mutarea în colțul dreptunghiului sau în centrul cercului; la cale, identitatea. */
function matrice(f: Forma, t: Transf): Liber {
  if ('cale' in f) return { ...I };
  const [x0, y0] = 'cerc' in f ? [f.cerc[0], f.cerc[1]] : [f.drept[0], f.drept[1]];
  const o = aplica(t, [x0, y0]), ex = aplica(t, [x0 + 1, y0]), ey = aplica(t, [x0, y0 + 1]);
  return { a: ex[0] - o[0], b: ex[1] - o[1], c: ey[0] - o[0], d: ey[1] - o[1], e: o[0], f: o[1] };
}

/** Documentul: o piesă cu un element pe profil (ca piesa plăcii 2), pe o foaie de 220 × 220. */
export function document(profile: readonly Profil[], t: Transf, colturi: boolean): Document {
  const d = {
    schema: 47, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: profile.map((p, k) => ({ tip: 'element', id: `e${k}`, forma: forma(p.forma, t), matrice: matrice(p.forma, t) })) },
      operatii: profile.map((p, k) => ({
        id: `o${k}`, tip: 'profil', noduri: [`e${k}`], sens: 'urcare', urechi: null, rampa: null,
        scula: { numar: p.A ? TA : TV, nume: 'freza plata', diametru: p.D }, latura: p.latura, adancime: 6, pas: 6,
        intrari: p.rho ? { raza: p.rho } : null, colturi: p.A && colturi ? { tip: 'dog-bone' } : null,
      })),
    }],
    foi: [{ id: 'f1', stoc: { latime: 220, inaltime: 220, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
  const x = incarca(d);
  if (!x.ok) assert.fail(x.motiv);
  return x.doc;
}

/** Cât timp `V` (colțul A cercetat, transformat) e mai aproape de 4 mm de un colț judecat. */
const langa = (a: P, b: { x: number; y: number }): boolean => Math.hypot(a[0] - b.x, a[1] - b.y) < 4;

/** Verdictul aplicației la colțul V: din avertismentele programului, după locul pe care îl spun (X, Y). */
export function pastrata(profile: readonly Profil[], t: Transf, V: P): boolean {
  const j = programDinDocument(document(profile, t, true), REGIM_IMPLICIT, 0, false);
  if (!j.ok) assert.fail(j.motiv);
  const w = aplica(t, V);
  for (const a of j.avertismente) {
    if (!a.includes('degajarea omisă')) continue;
    const m = /colțul \(([-\d.]+), ([-\d.]+)\)/.exec(a);
    if (!m) assert.fail(`avertismentul fără loc: ${a}`);
    if (Math.hypot(Number(m[1]) - w[0], Number(m[2]) - w[1]) < 4) return false;
  }
  return true;
}

/** Verdictul oracolului condițiilor (scris din ADR) la colțul V: 'da', 'nu' sau 'banda'. */
export function verdictOracol(profile: readonly Profil[], t: Transf, V: P): string {
  const doc = document(profile, t, true);
  const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
  const j = judecaFoaia(reg, 3, { latime: 220, inaltime: 220 }, new Map());
  const w = aplica(t, V);
  const la = [...j.colturi.values()].flat().filter((x) => langa(w, x.V));
  assert.equal(la.length, 1, `colțul (${w[0].toFixed(2)}; ${w[1].toFixed(2)}) în oracol`);
  return la[0]!.verdict;
}

async function centre(d: Document): Promise<ReadonlyMap<number, readonly P[]>> {
  const r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const text = textProgram(r.program);
  return centreleSubFata(text, primaSculaDin(text));
}

/** Materialul dintre drumul degajării colțului V (al lui A) și tot ce taie vecinele, pe programul întreg; null dacă e omisă. */
export async function material(profile: readonly Profil[], t: Transf, V: P): Promise<number | null> {
  if (!pastrata(profile, t, V)) return null;
  const cu = await centre(document(profile, t, true)), fara = await centre(document(profile, t, false));
  const w = aplica(t, V);
  const dA = profile.find((p) => p.A)!.D, dV = profile.find((p) => !p.A)!.D;
  const deg = inPlus(cu.get(TA) ?? [], fara.get(TA) ?? []).filter((p) => Math.hypot(p[0] - w[0], p[1] - w[1]) < dA + 1);
  const vecine = cu.get(TV) ?? [];
  assert.ok(deg.length > 0, 'drumul degajării colțului');
  assert.ok(vecine.length > 0, 'ce taie vecinele');
  return materialIntre(deg, dA, vecine, dV).material;
}
