/**
 * Cutia de acum pentru distanțele vii (ADR 0331 §2, felia 10.4↑s-2), pură: a formei desenate, a formelor alese din
 * documentul gestului (mânerele) sau a selecției mutate. Ordinea, cât ține un gest: desenul, mânerele, mutarea.
 */
import type { Document } from '../model/document.ts';
import { cutieElement } from '../model/forme.ts';
import { cutieMutata, type Cutie } from '../model/distanteVii.ts';
import { translatie } from '../geom/matrice.ts';
import { cutiiAlese } from './editareCalcul.ts';
import type { FormaDesenata } from './desenCalcul.ts';

export type CutieVie = { readonly selectie: readonly string[]; readonly cutie: Cutie };

/** Cutia unei forme desenate (fără instanță încă), sau null. */
export function cutieDesenului(f: FormaDesenata | null): Cutie | null {
  return f ? cutieElement({ forma: f.forma, matrice: translatie(f.x, f.y) }) : null;
}

/** Unirea cutiilor, sau null fără niciuna. */
export function cutieUnita(cutii: readonly { readonly cutie: Cutie }[]): Cutie | null {
  if (cutii.length === 0) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const { cutie: c } of cutii) {
    minX = Math.min(minX, c.minX); minY = Math.min(minY, c.minY); maxX = Math.max(maxX, c.maxX); maxY = Math.max(maxY, c.maxY);
  }
  return { minX, minY, maxX, maxY };
}

/** Ce arată distanțele vii acum: null cât nu se desenează, nu se trage de un mâner și nu se mută nimic. */
export function cutieVie(o: {
  readonly desen: FormaDesenata | null | undefined;
  readonly previz: Document | null;
  readonly selectie: readonly string[];
  readonly indexFoaie: number;
  readonly cutie: Cutie | null | undefined;
  readonly deplasare: { readonly dx: number; readonly dy: number } | null | undefined;
}): CutieVie | null {
  if (o.desen !== undefined) {
    const c = cutieDesenului(o.desen);
    return c ? { selectie: [], cutie: c } : null;
  }
  if (o.selectie.length === 0) return null;
  if (o.previz) {
    const c = cutieUnita(cutiiAlese(o.previz, new Set(o.selectie), o.indexFoaie));
    return c ? { selectie: o.selectie, cutie: c } : null;
  }
  if (o.cutie && o.deplasare && (o.deplasare.dx !== 0 || o.deplasare.dy !== 0)) {
    return { selectie: o.selectie, cutie: cutieMutata(o.cutie, o.deplasare.dx, o.deplasare.dy) };
  }
  return null;
}
