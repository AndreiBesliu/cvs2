import { SCARA_MAXIMA, SCARA_MINIMA, type Vedere } from './protocol.ts';

/**
 * Zoomul pânzei (ADR 0250, felia 28.1↑e): rotița și butoanele − / + de pe planșă. Pur, ca proba să-l judece pe hârtie; pânza
 * (`Panza.tsx`) doar îl cheamă. Gestul cu două degete stă în `douaDegete.ts`, adus la cerere.
 */

/** Pasul butoanelor − / +: 25 % la fiecare apăsare (patru apăsări ≈ de 2,4 ori). */
export const PAS_ZOOM = 1.25;

export type Punct = { readonly x: number; readonly y: number };

export const inMargini = (s: number): number => Math.min(SCARA_MAXIMA, Math.max(SCARA_MINIMA, s));

/** Vederea cu scara `scara`, în care punctul foii `p` (mm) stă sub pixelul `(sx, sy)`. */
export const cuPunctul = (scara: number, p: Punct, sx: number, sy: number): Vedere => ({ scara, tx: sx - p.x * scara, ty: sy + p.y * scara });

/** Punctul foii (mm) de sub pixelul `(sx, sy)`. */
export const subPixel = (v: Vedere, sx: number, sy: number): Punct => ({ x: (sx - v.tx) / v.scara, y: (v.ty - sy) / v.scara });

/**
 * Zoomul cu `factor` (peste 1 mărește) în jurul pixelului `(sx, sy)`: punctul foii de sub el rămâne pe loc. La marginea
 * scării, vederea rămâne aceeași (nici nu alunecă).
 */
export function zoomInJurul(v: Vedere, factor: number, sx: number, sy: number): Vedere {
  const scara = inMargini(v.scara * factor);
  if (scara === v.scara) return v;
  return cuPunctul(scara, subPixel(v, sx, sy), sx, sy);
}
