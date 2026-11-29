/**
 * Unghiurile uneltei Măsoară (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑k), pure, în mm ai foii:
 *
 * - unghiul unui colț: între cele două laturi drepte care se întâlnesc în vârf, în [0°, 180°] (și la un colț concav: unghiul
 *   dintre laturi, nu cel dinăuntrul formei);
 * - ce se vede între două laturi drepte pe care s-a dat clic: unghiul dintre semidreptele care pleacă din încrucișarea
 *   dreptelor lor spre cele două puncte apăsate, cu linia cotei de păstrat (raza arcului și sectorul, ca la cota unghiului:
 *   `linieUnghiDinCursor`), sau, la laturi paralele, distanța dintre ele.
 *
 * Doar măsoară: nu atinge documentul și nu ajunge în program.
 */
import type { Contur, Punct, Segment } from '../geom/conturBaza.ts';
import { laturiUnghi, linieUnghiDinCursor } from './desenCota.ts';

/** Unghiul dintre două direcții, în grade, în [0, 180]; null dacă una e de lungime zero. */
function intre(u: Punct, v: Punct): number | null {
  if ((u.x === 0 && u.y === 0) || (v.x === 0 && v.y === 0)) return null;
  return (Math.atan2(Math.abs(u.x * v.y - u.y * v.x), u.x * v.x + u.y * v.y) * 180) / Math.PI;
}

const minus = (a: Punct, b: Punct): Punct => ({ x: a.x - b.x, y: a.y - b.y });

/** Unghiul colțului din `varf`, între laturile spre `inainte` și spre `dupa`; null: o latură de lungime zero. */
export function unghiColt(inainte: Punct, varf: Punct, dupa: Punct): number | null {
  return intre(minus(inainte, varf), minus(dupa, varf));
}

/** O latură dreaptă: o linie, sau un arc fără săgeată. */
const dreapta = (s: Segment): boolean => s.tip === 'L' || (s.tip === 'A' && Math.abs(s.bulge) <= 1e-12);

export type Colt = {
  readonly inainte: Punct; readonly varf: Punct; readonly dupa: Punct;
  /** Indicii vârfurilor vecine în contur (pentru legarea cotei păstrate). */
  readonly kInainte: number; readonly kDupa: number;
};

/**
 * Colțul din vârful `k` al conturului: vârful și vecinii lui, dacă amândouă laturile care se întâlnesc acolo sunt drepte.
 * Null: un vârf care nu există, capătul unui contur deschis, sau o latură curbă (arc, cubică) lângă vârf.
 */
export function coltContur(c: Contur, k: number): Colt | null {
  const n = c.varfuri.length;
  if (!Number.isInteger(k) || k < 0 || k >= n || n < 2) return null;
  if (!c.inchis && (k === 0 || k === n - 1)) return null;
  const kInainte = (k - 1 + n) % n, kDupa = (k + 1) % n;
  const a = c.varfuri[kInainte], v = c.varfuri[k], b = c.varfuri[kDupa];
  if (!a || !v || !b || !dreapta(a.s) || !dreapta(v.s)) return null;
  return { inainte: a.p, varf: v.p, dupa: b.p, kInainte, kDupa };
}

export type IntreLaturi =
  | {
    readonly fel: 'unghi'; readonly grade: number;
    /** Încrucișarea dreptelor celor două laturi. */
    readonly varf: Punct;
    /** Linia cotei de păstrat (cu cele patru capete, în ordinea laturilor): raza arcului și sectorul. */
    readonly linie: { readonly d: number; readonly s1: number; readonly s2: number };
  }
  | { readonly fel: 'paralele'; readonly distanta: number };

/**
 * Ce se vede între două laturi drepte, `a` și `b` (capetele lor), pe care s-a dat clic în `pa` și `pb`:
 *
 * - neparalele: unghiul dintre semidreptele care pleacă din încrucișarea dreptelor spre punctele apăsate (de partea în care
 *   s-a dat clic: 30° sau 150°, după caz). Un punct apăsat chiar în încrucișare ia semidreapta spre capătul mai depărtat al
 *   laturii lui. Raza arcului cotei de păstrat e distanța de la încrucișare la mijlocul celor două puncte;
 * - paralele (sau pe aceeași dreaptă): distanța dintre dreptele lor.
 *
 * Null: o latură de lungime zero.
 */
export function intreLaturi(a: readonly [Punct, Punct], pa: Punct, b: readonly [Punct, Punct], pb: Punct): IntreLaturi | null {
  const e1 = minus(a[1], a[0]), e2 = minus(b[1], b[0]);
  const l1 = Math.hypot(e1.x, e1.y), l2 = Math.hypot(e2.x, e2.y);
  if (!(l1 > 1e-12) || !(l2 > 1e-12)) return null;
  if (Math.abs(e1.x * e2.y - e1.y * e2.x) <= 1e-9 * l1 * l2) {
    const d = minus(b[0], a[0]);
    return { fel: 'paralele', distanta: Math.abs(d.x * e1.y - d.y * e1.x) / l1 };
  }
  const puncte = [a[0], a[1], b[0], b[1]];
  const l = laturiUnghi(puncte);
  if (!l) return null;
  const v = l.v;
  const departe = (p: Punct): number => Math.hypot(p.x - v.x, p.y - v.y);
  const spre = (q: Punct, latura: readonly [Punct, Punct]): Punct => {
    if (departe(q) > 1e-9 * Math.max(1, departe(latura[0]), departe(latura[1]))) return q;
    return departe(latura[0]) >= departe(latura[1]) ? latura[0] : latura[1];
  };
  const qa = spre(pa, a), qb = spre(pb, b);
  const grade = intre(minus(qa, v), minus(qb, v));
  const linie = linieUnghiDinCursor(puncte, { x: (qa.x + qb.x) / 2, y: (qa.y + qb.y) / 2 });
  if (grade === null || !linie) return null;
  return { fel: 'unghi', grade, varf: v, linie };
}
