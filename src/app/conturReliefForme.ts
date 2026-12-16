/**
 * Conturul reliefului ca forme pe foaie (ADR 0328, felia 19.1↑m-2), pur: contururile date de workerul reliefului sunt în
 * milimetrii elementului (originea în colțul din stânga-jos al grilei, ca `chenarElement`), deci ajung pe foaie prin matricea
 * elementului în lume, cu punctele de control ale cubicelor; fiecare contur e o cale închisă, copiată (nimic nu rămâne legat de
 * răspunsul workerului). Piesa nouă o pune acțiunea `foaie.contur-relief`, ca „Fă desen din cotă” (fără operații).
 */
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
