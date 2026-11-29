/**
 * Ținta stratului din formă (ADR 0325 §1, felia 19.1↑b): din instanțele alese pe foaie, relieful pe care se pune stratul și
 * vectorii care îi dau regiunea. Un singur element-relief printre ele (de oricâte ori ar fi ales); vectorii sunt celelalte
 * elemente cu contur ale acelorași instanțe, numărate închise și deschise (doar cele închise fac regiunea, par-impar). Pur:
 * panoul îl întreabă la fiecare randare, fără lume (doar arborii pieselor).
 */
import type { Document, Foaie, FormaRelief, Nod } from './document.ts';

export type TintaStratForma =
  | { readonly fel: 'fara-relief' }
  | { readonly fel: 'mai-multe-reliefuri' }
  | {
    readonly fel: 'relief';
    readonly instanta: string; readonly nod: string; readonly forma: FormaRelief;
    /** Vectorii aleși alături: contururile închise (regiunea) și cele deschise (sărite). */
    readonly inchise: number; readonly deschise: number;
  };

/** Relieful și vectorii instanțelor `alese` de pe foaia `foaie`. */
export function tintaStratForma(doc: Document, foaie: Foaie | undefined, alese: readonly string[]): TintaStratForma {
  const ale = new Set(alese), piese = new Map(doc.piese.map((p) => [p.id, p]));
  const reliefuri: Array<{ readonly instanta: string; readonly nod: string; readonly forma: FormaRelief }> = [];
  let inchise = 0, deschise = 0;
  const umbla = (instanta: string, n: Nod): void => {
    if (n.tip === 'grup') { for (const c of n.copii) umbla(instanta, c); return; }
    const f = n.forma;
    if (f.tip === 'relief') reliefuri.push({ instanta, nod: n.id, forma: f });
    else if (f.tip === 'cale' && !f.inchis) deschise++;
    else inchise++;
  };
  for (const i of foaie?.instante ?? []) {
    const p = ale.has(i.id) ? piese.get(i.piesa) : undefined;
    if (p) umbla(i.id, p.radacina);
  }
  if (reliefuri.length === 0) return { fel: 'fara-relief' };
  if (reliefuri.length > 1) return { fel: 'mai-multe-reliefuri' };
  const r = reliefuri[0]!;
  return { fel: 'relief', instanta: r.instanta, nod: r.nod, forma: r.forma, inchise, deschise };
}
