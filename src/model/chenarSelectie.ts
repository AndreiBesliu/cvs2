/**
 * Chenarul vectorial din formele alese (ADR 0187 §1, §6, felia 10.8↑b), pur, în workerul CAM: întâi motivul de latură, apoi
 * (opțional) motivul de colț, iar la urmă conturul (ultima formă aleasă, o singură formă cu un singur contur). Totul în lume
 * (coordonatele foii), deci formele ieșite intră într-o piesă nouă, grupată, cu instanța în originea foii (`foaie.chenar`).
 */
import type { Contur } from '../geom/conturBaza.ts';
import { chenar, type MotivChenar, type OptiuniChenar } from './chenar.ts';
import type { Document, FormaDoc } from './document.ts';
import { conturElement, esteContur } from './forme.ts';
import { elementeFoaie } from './lume.ts';

/**
 * De ce nu: mai puțin de două forme alese, sau peste trei (`alese`); conturul cu mai multe contururi (`compusa`); un relief
 * sau un model printre ele (`relief`); sau motivul chenarului (`MotivChenar`).
 */
export type MotivChenarSelectie = 'alese' | 'compusa' | 'relief' | MotivChenar;

export type RezultatChenarSelectie =
  | {
    readonly ok: true;
    /** Formele chenarului, în lume, motiv cu motiv (laturile, apoi colțurile). */
    readonly forme: readonly FormaDoc[];
    /** Câte motive de latură și câte laturi. */
    readonly motive: number;
    readonly laturi: number;
    readonly colturi: number;
  }
  | { readonly ok: false; readonly motiv: MotivChenarSelectie };

export function chenarSelectie(doc: Document, indexFoaie: number, selectie: readonly string[], o: OptiuniChenar): RezultatChenarSelectie {
  const foaie = doc.foi[indexFoaie];
  const ids = selectie.filter((id, i) => selectie.indexOf(id) === i && foaie?.instante.some((x) => x.id === id));
  if (ids.length < 2 || ids.length > 3) return { ok: false, motiv: 'alese' };
  const elemente = elementeFoaie(doc, indexFoaie);
  const ale = (id: string): Contur[] | 'relief' => {
    const e = elemente.filter((x) => x.instanta === id);
    const k: Contur[] = [];
    for (const x of e) { if (!esteContur(x)) return 'relief'; k.push(conturElement(x)); }
    return k;
  };
  const idContur = ids[ids.length - 1]!;
  const c = ale(idContur);
  if (c === 'relief') return { ok: false, motiv: 'relief' };
  if (c.length !== 1) return { ok: false, motiv: 'compusa' };
  const motiv = ale(ids[0]!);
  const colt = ids.length === 3 ? ale(ids[1]!) : null;
  if (motiv === 'relief' || colt === 'relief') return { ok: false, motiv: 'relief' };
  if (motiv.length === 0) return { ok: false, motiv: 'motiv' };
  const r = chenar(c[0]!, motiv, colt, o);
  if (!r.ok) return r;
  const forme: FormaDoc[] = [];
  for (const latura of r.laturi) for (const m of latura) for (const f of m) forme.push({ tip: 'cale', inchis: f.inchis, varfuri: f.varfuri });
  for (const k of r.colturi) for (const f of k) forme.push({ tip: 'cale', inchis: f.inchis, varfuri: f.varfuri });
  if (forme.length === 0) return { ok: false, motiv: 'motiv' };
  return { ok: true, forme, motive: r.laturi.reduce((s, l) => s + l.length, 0), laturi: r.laturi.length, colturi: r.colturi.length };
}
