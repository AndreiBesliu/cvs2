import { aplica } from '../geom/matrice.ts';
import type { Document, VarfDoc } from './document.ts';
import { elementeFoaie } from './lume.ts';

/**
 * Capătul unei căi deschise, pentru legarea din unealta Noduri (ADR 0182 §5, felia 10.3↑p): elementul (id-ul lui în lume,
 * `instanta/nod`) și capătul (0: primul vârf, 1: ultimul). Modul e ușor (doar lumea), ca unealta să-l poată citi pe firul
 * principal; legarea însăși stă în worker (`legareCai.ts`).
 */
export type CapatCale = { readonly element: string; readonly capat: 0 | 1 };

/**
 * Pură: capătul altei căi deschise de pe foaie (sau celălalt capăt al aceleiași căi) la cel mult `tol` mm în lume de capătul
 * dat; `t` când sunt mai multe (nu se știe care), null când nu e niciunul, ori capătul dat nu e capătul unei căi deschise.
 */
export function capatDeLegat(doc: Document, indexFoaie: number, c: CapatCale, tol: number): CapatCale | 't' | null {
  const toate = elementeFoaie(doc, indexFoaie);
  const capete = (e: (typeof toate)[number]): readonly [{ x: number; y: number }, { x: number; y: number }] | null => {
    if (e.forma.tip !== 'cale' || e.forma.inchis || e.forma.varfuri.length < 2) return null;
    const v = e.forma.varfuri;
    return [aplica(e.matrice, (v[0] as VarfDoc).p), aplica(e.matrice, (v[v.length - 1] as VarfDoc).p)];
  };
  const eu = toate.find((e) => e.idLume === c.element);
  const al = eu ? capete(eu) : null;
  if (!al) return null;
  const p = al[c.capat];
  let gasit: CapatCale | null = null;
  for (const e of toate) {
    const q = capete(e);
    if (!q) continue;
    for (const k of [0, 1] as const) {
      if (e.idLume === c.element && k === c.capat) continue;
      if (Math.hypot(q[k].x - p.x, q[k].y - p.y) > tol) continue;
      if (gasit) return 't';
      gasit = { element: e.idLume, capat: k };
    }
  }
  return gasit;
}
