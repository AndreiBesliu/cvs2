/**
 * Guilloche-ul din formele alese (ADR 0188 §4, §5, felia 10.9↑c), pur, în workerul CAM. Totul în lume (coordonatele foii),
 * deci formele ieșite intră într-o piesă nouă, grupată, cu instanța în originea foii (`foaie.guilloche`, ca la chenar).
 *
 * - Spirograful (hipotrohoida, epitrohoida): fără formă aleasă, în centrul foii; cu una (o formă închisă, un singur contur),
 *   în centrul cutiei ei și decupat la ea.
 * - Rozeta: prima formă aleasă e motivul (toate contururile ei); cu a doua (ultima, închisă, un singur contur), rozeta se
 *   rotește în jurul centrului cutiei ei și se decupează la ea; fără ea, în jurul centrului cutiei motivului.
 */
import type { Contur, Punct } from '../geom/conturBaza.ts';
import { cutieContur, uneste, CUTIE_GOALA, type Cutie } from '../geom/cutie.ts';
import type { Document, FormaDoc } from './document.ts';
import { conturElement, esteContur } from './forme.ts';
import { decupeaza, rozeta, spirograf, type MotivGuilloche, type OptiuniSpirograf } from './guilloche.ts';
import { elementeFoaie } from './lume.ts';

/** Opțiunile din panou: spirograful (fără centru: îl dă alegerea) sau rozeta (fără centru), cu toleranța. */
export type OptiuniGuilloche =
  | {
    readonly fel: 'hipo' | 'epi';
    readonly R: number; readonly r: number; readonly d: number; readonly rotire: number;
    readonly spirograf: OptiuniSpirograf;
  }
  | { readonly fel: 'rozeta'; readonly n: number; readonly unghi: number; readonly scala: number; readonly rasucire: number };

/**
 * De ce nu: prea multe forme alese, sau la rozetă niciuna (`alese`); conturul de decupare cu mai multe contururi (`compusa`)
 * sau deschis (`deschisa`); un relief sau un model printre ele (`relief`); nimic rămas după decupare (`gol`); sau motivul
 * guilloche-ului (`MotivGuilloche`).
 */
export type MotivGuillocheSelectie = 'alese' | 'compusa' | 'deschisa' | 'relief' | 'gol' | MotivGuilloche;

export type RezultatGuillocheSelectie =
  | { readonly ok: true; readonly forme: readonly FormaDoc[]; readonly cai: number; readonly decupat: boolean }
  | { readonly ok: false; readonly motiv: MotivGuillocheSelectie };

const centruCutie = (c: Cutie): Punct => ({ x: (c.minX + c.maxX) / 2, y: (c.minY + c.maxY) / 2 });
const cutieForme = (k: readonly Contur[]): Cutie => k.reduce((c, x) => uneste(c, cutieContur(x)), CUTIE_GOALA);

export function guillocheSelectie(doc: Document, indexFoaie: number, selectie: readonly string[], o: OptiuniGuilloche): RezultatGuillocheSelectie {
  const foaie = doc.foi[indexFoaie];
  if (!foaie) return { ok: false, motiv: 'alese' };
  const ids = selectie.filter((id, i) => selectie.indexOf(id) === i && foaie.instante.some((x) => x.id === id));
  const minim = o.fel === 'rozeta' ? 1 : 0, maxim = o.fel === 'rozeta' ? 2 : 1;
  if (ids.length < minim || ids.length > maxim) return { ok: false, motiv: 'alese' };
  const elemente = elementeFoaie(doc, indexFoaie);
  const ale = (id: string): Contur[] | 'relief' => {
    const k: Contur[] = [];
    for (const x of elemente.filter((e) => e.instanta === id)) { if (!esteContur(x)) return 'relief'; k.push(conturElement(x)); }
    return k;
  };
  // Conturul de decupare: ultima formă aleasă (la spirograf, singura; la rozetă, a doua).
  let regiune: Contur | null = null;
  if (ids.length === maxim) {
    const c = ale(ids[ids.length - 1]!);
    if (c === 'relief') return { ok: false, motiv: 'relief' };
    if (c.length !== 1) return { ok: false, motiv: 'compusa' };
    if (!c[0]!.inchis) return { ok: false, motiv: 'deschisa' };
    regiune = c[0]!;
  }
  let iesite: readonly { readonly inchis: boolean; readonly varfuri: Contur['varfuri'] }[];
  if (o.fel === 'rozeta') {
    const motiv = ale(ids[0]!);
    if (motiv === 'relief') return { ok: false, motiv: 'relief' };
    if (motiv.length === 0) return { ok: false, motiv: 'forma' };
    const centru = centruCutie(regiune ? cutieContur(regiune) : cutieForme(motiv));
    const r = rozeta(motiv, { n: o.n, centru, unghi: o.unghi, scala: o.scala, rasucire: o.rasucire });
    if (!r.ok) return r;
    iesite = r.forme;
  } else {
    const centru = regiune ? centruCutie(cutieContur(regiune)) : { x: foaie.stoc.latime / 2, y: foaie.stoc.inaltime / 2 };
    const r = spirograf({ fel: o.fel, R: o.R, r: o.r, d: o.d, centru, rotire: o.rotire }, o.spirograf);
    if (!r.ok) return r;
    iesite = r.forme;
  }
  const finale = regiune ? decupeaza(iesite, [regiune]) : iesite;
  // Garda pe ieșire (ADR 0188 §6): nicio coordonată care nu e număr, nicio formă fără segmente.
  for (const f of finale) {
    if (f.varfuri.length < (f.inchis ? 1 : 2)) return { ok: false, motiv: 'abatere' };
    if (!f.varfuri.every((v) => Number.isFinite(v.p.x) && Number.isFinite(v.p.y))) return { ok: false, motiv: 'abatere' };
  }
  if (finale.length === 0) return { ok: false, motiv: 'gol' };
  const forme: FormaDoc[] = finale.map((f) => ({ tip: 'cale', inchis: f.inchis, varfuri: f.varfuri.map((v) => ({ p: v.p, s: v.s })) }));
  return { ok: true, forme, cai: forme.length, decupat: regiune !== null };
}
