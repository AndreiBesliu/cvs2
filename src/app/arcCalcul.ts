/**
 * Unealta Arc (felia 6.X↑, cererea owner-ului din 30.11.2026), partea pură: arcul prin trei puncte (un capăt, celălalt capăt,
 * un punct de pe arc) și arcul din centru (centrul, începutul, baleiajul strâns din mișcarea mausului). Arcul iese ca o cale
 * deschisă, cu originea piesei în primul capăt, ca linia și ca Pen-ul; `bulge` = tan(baleiaj / 4), pozitiv în sens
 * trigonometric (`conturBaza.ts`). Peste 180°, calea are două arce egale: așa bulge-ul rămâne cel mult 1, iar cercul se
 * regăsește bine din capete și la un arc aproape închis (coarda scurtă, bulge-ul uriaș l-ar pierde).
 */
import { cerculArcului } from '../geom/conturBaza.ts';
import { PLAFON, type VarfDoc } from '../model/document.ts';
import type { FormaDesenata } from './desenCalcul.ts';

type P = { readonly x: number; readonly y: number };

/** Cele două feluri ale uneltei: prin trei puncte (implicit) sau din centru. */
export type FelArc = 'trei' | 'centru';
export const FELURI_ARC: readonly FelArc[] = ['trei', 'centru'];

/** Cel mai mare baleiaj al unui arc din centru: un cerc fără un grad (cercul întreg e al uneltei Cerc). */
export const BALEIAJ_MAXIM = (359 * Math.PI) / 180;
const PAS_15 = Math.PI / 12;

/**
 * Pură: bulge-ul arcului care pleacă din `a`, ajunge în `b` și trece prin `m`, sau null când cele trei puncte nu fac un
 * arc (coliniare, ori două în același loc). Unghiul înscris în `m` e φ, deci baleiajul e 2·(π − φ); sensul e trigonometric
 * când `a`, `m`, `b` fac un viraj la stânga.
 */
export function bulgePrinTrei(a: P, b: P, m: P): number | null {
  const ux = a.x - m.x, uy = a.y - m.y, vx = b.x - m.x, vy = b.y - m.y;
  const cruce = ux * vy - uy * vx, punct = ux * vx + uy * vy;
  const marime = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  if (!(marime > 0) || (a.x === b.x && a.y === b.y)) return null;
  // Coliniare: sinusul unghiului din `m`, sub o parte dintr-un miliard.
  if (Math.abs(cruce) <= 1e-9 * marime) return null;
  const fi = Math.atan2(Math.abs(cruce), punct);
  const bulge = Math.tan((Math.PI - fi) / 2);
  // `a`, `m`, `b` la stânga: (m − a) × (b − a) > 0.
  const stanga = (m.x - a.x) * (b.y - a.y) - (m.y - a.y) * (b.x - a.x) > 0;
  return Number.isFinite(bulge) && bulge > 0 ? (stanga ? bulge : -bulge) : null;
}

const A = (p: P, bulge: number): VarfDoc => ({ p: { x: p.x, y: p.y }, s: { tip: 'A', bulge } });
const L = (p: P): VarfDoc => ({ p: { x: p.x, y: p.y }, s: { tip: 'L' } });

/**
 * Pură: calea arcului de la `a` la `b` cu bulge-ul dat (mm ai foii), cu originea piesei în `a`; null dacă arcul e prea mic
 * (coarda și săgeata sub `minim`) sau are raza peste plafonul documentului (aproape o dreaptă). Peste 180°, două arce egale.
 */
export function formaArc(a: P, b: P, bulge: number, minim: number): FormaDesenata | null {
  const coarda = Math.hypot(b.x - a.x, b.y - a.y), k = Math.abs(bulge);
  if (!(coarda > 0) || !(k > 0) || !Number.isFinite(k)) return null;
  if (Math.max(coarda, (coarda * k) / 2) < minim) return null;
  if (!((coarda / 4) * (k + 1 / k) <= PLAFON.latura)) return null;
  const capat = { x: b.x - a.x, y: b.y - a.y };
  if (k <= 1) return { forma: { tip: 'cale', inchis: false, varfuri: [A({ x: 0, y: 0 }, bulge), L(capat)] }, x: a.x, y: a.y };
  const cerc = cerculArcului({ x: 0, y: 0 }, capat, bulge);
  const u = cerc.start + cerc.baleiaj / 2;
  const mijloc = { x: cerc.centru.x + cerc.raza * Math.cos(u), y: cerc.centru.y + cerc.raza * Math.sin(u) };
  const jumatate = Math.tan(cerc.baleiaj / 8);
  return { forma: { tip: 'cale', inchis: false, varfuri: [A({ x: 0, y: 0 }, jumatate), A(mijloc, jumatate), L(capat)] }, x: a.x, y: a.y };
}

/**
 * Pură: arcul celor trei clicuri. Fără Shift, trece prin `m`; cu Shift, e semicercul de partea lui `m` față de coardă (pe
 * coardă, niciunul).
 */
export function formaArcTrei(a: P, b: P, m: P, shift: boolean, minim: number): FormaDesenata | null {
  if (!shift) {
    const bulge = bulgePrinTrei(a, b, m);
    return bulge === null ? null : formaArc(a, b, bulge, minim);
  }
  const parte = (m.x - a.x) * (b.y - a.y) - (m.y - a.y) * (b.x - a.x);
  return parte === 0 ? null : formaArc(a, b, parte > 0 ? 1 : -1, minim);
}

/** Pură: capătul și bulge-ul arcului cu centrul `c`, începutul `a` și baleiajul cu semn (radiani); null fără rază sau fără baleiaj. */
export function arcDinCentru(c: P, a: P, baleiaj: number): { readonly b: P; readonly bulge: number } | null {
  const r = Math.hypot(a.x - c.x, a.y - c.y);
  if (!(r > 0) || !Number.isFinite(baleiaj) || baleiaj === 0) return null;
  const u = Math.atan2(a.y - c.y, a.x - c.x) + baleiaj;
  return { b: { x: c.x + r * Math.cos(u), y: c.y + r * Math.sin(u) }, bulge: Math.tan(baleiaj / 4) };
}

/**
 * Pură: baleiajul după ce mausul trece de la unghiul `u0` la `u1` (din `atan2`, față de centru): se adună diferența cea mai
 * scurtă, deci arcul trece de 180° fără să sară și se întoarce când mausul se întoarce; rămâne în ±`BALEIAJ_MAXIM`.
 */
export function baleiajUrmator(baleiaj: number, u0: number, u1: number): number {
  let d = u1 - u0;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  return Math.min(BALEIAJ_MAXIM, Math.max(-BALEIAJ_MAXIM, baleiaj + d));
}

/** Pură: arcul din centru, ca formă (originea în început). Cu Shift, baleiajul merge din 15° în 15°. */
export function formaArcCentru(c: P, a: P, baleiaj: number, shift: boolean, minim: number): FormaDesenata | null {
  const arc = arcDinCentru(c, a, shift ? Math.round(baleiaj / PAS_15) * PAS_15 : baleiaj);
  return arc ? formaArc(a, arc.b, arc.bulge, minim) : null;
}
