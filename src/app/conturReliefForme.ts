/**
 * Conturul reliefului ca forme pe foaie (ADR 0328, felia 19.1↑m-2), pur: contururile date de workerul reliefului sunt în
 * milimetrii elementului (originea în colțul din stânga-jos al grilei, ca `chenarElement`), deci ajung pe foaie prin matricea
 * elementului în lume, cu punctele de control ale cubicelor; fiecare contur e o cale închisă, copiată (nimic nu rămâne legat de
 * răspunsul workerului). Piesa nouă o pune acțiunea `foaie.contur-relief`, ca „Fă desen din cotă” (fără operații).
 */
import { inversa } from '../geom/inversa.ts';
import { aplica, type Matrice } from '../geom/matrice.ts';
import type { ConturGrila } from '../jobs/conturRelief.ts';
import type { FormaDoc, VarfDoc } from '../model/document.ts';

export function formeContur(contururi: readonly ConturGrila[], m: Matrice): FormaDoc[] {
  return contururi.map((k): FormaDoc => ({
    tip: 'cale',
    inchis: true,
    varfuri: k.varfuri.map((v): VarfDoc => ({
      p: aplica(m, v.p),
      s: v.s.tip === 'C' ? { tip: 'C', c1: aplica(m, v.s.c1), c2: aplica(m, v.s.c2) } : { tip: 'L' },
    })),
  }));
}

/**
 * Bagheta (felia 19.1↑m-3): celula grilei de sub un punct al foii (prin inversa matricei elementului, apoi ⌊x / c⌋, ⌊y / c⌋),
 * ori null în afara grilei sau pentru o matrice care nu se inversează.
 */
export function celulaDinPunct(
  p: { readonly x: number; readonly y: number }, m: Matrice, g: { readonly nx: number; readonly ny: number; readonly celula: number },
): { readonly i: number; readonly j: number } | null {
  const inv = inversa(m);
  if (!inv) return null;
  const q = aplica(inv, p);
  const i = Math.floor(q.x / g.celula), j = Math.floor(q.y / g.celula);
  return i >= 0 && j >= 0 && i < g.nx && j < g.ny ? { i, j } : null;
}
