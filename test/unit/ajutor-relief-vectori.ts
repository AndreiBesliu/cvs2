/**
 * Ajutoarele probelor extrudării (ADR 0380 §2): calea ca vectori și ca oracol, stratul pe o grilă, golurile izolate și
 * comparația celulă cu celulă cu oracolul (`test/oracles/reliefVectori.ts`). Comune lui `relief.vectori.parte.test.ts` și
 * `relief.vectori.granite.test.ts` (21.E↑-3, 21.E↑-4).
 */
import assert from 'node:assert/strict';
import type { Contur, Varf } from '../../src/geom/conturBaza.ts';
import { stratDinVectori, type Vectori } from '../../src/relief/vectori.ts';
import { extrudareO, type CaleO, type ExtrudareO, type ProfilFunctieO, type PunctO } from '../oracles/reliefVectori.ts';

export const L = (x: number, y: number): Varf => ({ p: { x, y }, s: { tip: 'L' } });
export const A = (x: number, y: number, bulge: number): Varf => ({ p: { x, y }, s: { tip: 'A', bulge } });
export const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Un profil: conturul desenat și, pentru oracol, funcția lui scrisă pe hârtie. */
export type Profil = { readonly c: Contur; readonly o: ProfilFunctieO };
/** Semicercul de 8 mm (h = √(16 − (u − 4)²)) și rampa de 8 mm (h = u / 4, nesimetrică). */
export const PROFIL_SEMICERC: Profil = { c: { inchis: false, varfuri: [A(100, 100, -1), L(108, 100)] }, o: { latime: 8, h: (u) => Math.sqrt(Math.max(0, 16 - (u - 4) ** 2)) } };
export const PROFIL_RAMPA: Profil = { c: { inchis: false, varfuri: [L(50, 50), L(58, 52)] }, o: { latime: 8, h: (u) => u / 4 } };
/** Rampa de lățimea W: h = u / 4. */
export const rampa = (W: number): Profil => ({ c: { inchis: false, varfuri: [L(0, 0), L(W, W / 4)] }, o: { latime: W, h: (u) => u / 4 } });

/** Stratul pe grila nx × ny de celula c (identitatea), sau proba cade cu motivul refuzului. */
export function strat(nx: number, ny: number, c: number, v: Vectori): Float32Array {
  const r = stratDinVectori({ nx, ny, celula: c }, ID, v);
  if (!r.ok) assert.fail(r.motiv);
  return r.valori;
}

/** Calea ca vectori și ca oracol: punctele, cu bulge-ul bucății care pleacă din fiecare (0 = latură). */
export function cale(pts: readonly PunctO[], inchisa: boolean, bulge?: readonly number[]): { c: Contur; o: CaleO } {
  return {
    c: { inchis: inchisa, varfuri: pts.map(([x, y], i) => (bulge?.[i] ? A(x, y, bulge[i]) : L(x, y))) },
    o: { puncte: pts, inchisa, ...(bulge ? { bulge } : {}) },
  };
}
export const extrudare = (c: Contur, p: Profil, o: ExtrudareO): Vectori => ({ fel: 'extrudare', cale: c, profil: p.c, ...o, start: 0, scara: 1 });

/** Celulele goale cu toți cei patru vecini plini. */
export function gauri(v: Float32Array, nx: number, ny: number): number[] {
  const out: number[] = [];
  for (let j = 1; j < ny - 1; j++) {
    for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i;
      if (v[k] !== v[k] && [v[k - 1]!, v[k + 1]!, v[k - nx]!, v[k + nx]!].every((x) => x === x)) out.push(k);
    }
  }
  return out;
}

/**
 * Fiecare celulă față de oracol. O nepotrivire se iartă doar dacă celula stă chiar pe o discontinuitate a oracolului (o mutare
 * de 1e-6 mm îi schimbă răspunsul: marginea benzii, u la capătul profilului, ori două părți la egalitate cu valori diferite);
 * câte se iartă e întors, ca proba să ceară să fie puține. Golurile izolate unde oracolul e plin nu se iartă niciodată.
 */
export function fataDeOracol(v: Float32Array, nx: number, ny: number, c: number, oc: CaleO, p: ProfilFunctieO, o: ExtrudareO): { dif: string[]; iertate: number; pline: number } {
  const dif: string[] = [];
  let iertate = 0, pline = 0;
  const g = new Set(gauri(v, nx, ny));
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * c, y = (j + 0.5) * c, e = extrudareO(x, y, oc, p, o), w = v[j * nx + i]!;
      if (!Number.isNaN(w)) pline++;
      if (Number.isNaN(e) === Number.isNaN(w) && (Number.isNaN(e) || Math.abs(e - w) <= 1e-4)) continue;
      const q = 1e-6, vec = [extrudareO(x + q, y, oc, p, o), extrudareO(x - q, y, oc, p, o), extrudareO(x, y + q, oc, p, o), extrudareO(x, y - q, oc, p, o)];
      const discontinuu = vec.some((z) => Number.isNaN(z) !== Number.isNaN(e) || (!Number.isNaN(z) && Math.abs(z - e) > 1e-3));
      if (discontinuu && !g.has(j * nx + i)) { iertate++; continue; }
      dif.push(`(${x.toFixed(3)}, ${y.toFixed(3)}): ${w}, oracolul ${e}`);
    }
  }
  return { dif, iertate, pline };
}

/** Un generator liniar congruent (aceleași numere în Node și în browser), pornit din sămânță. */
export function samanta(s: number): () => number {
  let x = s;
  return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
}
