/**
 * „Fă relief din model” (ADR 0350, felia 20.1↑k), partea pură: ce primește relieful ca să se taie ca modelul pe același nod.
 * Modelul își scalează înălțimile cu scara s = √|det| a matricei elementului (`reliefDinModel` din `src/cam/modelCam.ts`), iar
 * relieful nu (doar celula): deci valorile stratului sunt v · s, iar felia, la fel, [jos · s, sus · s]. Golul (fără rețea, NaN)
 * rămâne gol. Pur.
 */
import type { FelieForma, Matrice, Nod } from '../model/document.ts';
import { susFloat32 } from './camp.ts';

/** Scara compusă a nodului `id` din arborele `n` (produsul √|det| al matricelor de pe drum, el inclus); null: nu e acolo. */
export function scaraNod(n: Nod, id: string, s = 1): number | null {
  const m: Matrice = n.matrice, aici = s * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  if (n.id === id) return aici;
  if (n.tip !== 'grup') return null;
  for (const c of n.copii) { const r = scaraNod(c, id, aici); if (r !== null) return r; }
  return null;
}

/**
 * Valorile stratului: câmpul modelului înmulțit cu s, rotunjit în sus la Float32 (`susFloat32`: o scară care nu e o putere a
 * lui 2 ar coborî jumătate din celule sub v · s, cu cel mult un ulp; linia 3D, după recenzie), golul păstrat.
 */
export function valoriInRelief(v: ArrayLike<number>, s: number): Float32Array<ArrayBuffer> {
  const r = new Float32Array(v.length);
  for (let k = 0; k < v.length; k++) { const x = v[k]!; r[k] = x === x ? susFloat32(x * s) : NaN; }
  return r;
}

/** Felia relieful: a modelului, în unitățile lui înaintea scării, înmulțită cu s; null dacă iese din marginile ușii (10 000). */
export function felieInRelief(f: FelieForma, s: number): { jos: number; sus: number } | null {
  const jos = f.jos * s, sus = f.sus * s;
  return sus <= 10_000 && jos < sus ? { jos, sus } : null;
}
