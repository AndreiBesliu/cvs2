/**
 * Aria și perimetrul în Măsoară (ADR 0331 §5, felia 10.4↑x), pur: piesa de pe foaie în a cărei regiune (contururile ei
 * închise, citite par-impar, cu găurile scoase) cade punctul `p`; dintre mai multe (una în gaura alteia, ori suprapuse),
 * cea cu aria cea mai mică. Aria e a regiunii (fiecare contur cu semnul după câte alte contururi ale piesei îl cuprind),
 * perimetrul e suma lungimilor tuturor contururilor ei închise (cu ale găurilor), iar cutia e a acelor contururi.
 */
import { arieCuSemn } from '../geom/contur.ts';
import type { Contur } from '../geom/conturBaza.ts';
import { cutieContur, CUTIE_GOALA, uneste, type Cutie } from '../geom/cutie.ts';
import { inRegiune } from '../geom/distanta.ts';
import { lungimeCurba } from './curba.ts';
import type { Document } from './document.ts';
import { conturElement, esteContur } from './forme.ts';
import { elementeFoaie } from './lume.ts';

type Punct = { readonly x: number; readonly y: number };
export type MasuraForma = { readonly instanta: string; readonly aria: number; readonly perimetru: number; readonly cutie: Cutie };

/** Aria regiunii par-impar a unor contururi închise care nu se taie: |a| cu semnul după paritatea cuprinderii. */
export function ariaRegiunii(contururi: readonly Contur[]): number {
  let s = 0;
  for (const c of contururi) {
    const p = c.varfuri[0]?.p;
    if (!p) continue;
    const adancime = contururi.filter((x) => x !== c && inRegiune(p, [x])).length;
    s += (adancime % 2 === 0 ? 1 : -1) * Math.abs(arieCuSemn(c));
  }
  return s;
}

export function masuraForma(doc: Document, indexFoaie: number, p: Punct): MasuraForma | null {
  const pePiese = new Map<string, Contur[]>();
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (!esteContur(e)) continue;
    const k = conturElement(e);
    if (!k.inchis) continue;
    const l = pePiese.get(e.instanta);
    if (l) l.push(k);
    else pePiese.set(e.instanta, [k]);
  }
  let cea: MasuraForma | null = null;
  for (const [instanta, k] of pePiese) {
    if (!inRegiune(p, k)) continue;
    const aria = ariaRegiunii(k);
    if (cea && cea.aria <= aria) continue;
    let cutie = CUTIE_GOALA;
    for (const c of k) cutie = uneste(cutie, cutieContur(c));
    cea = { instanta, aria, perimetru: k.reduce((s, c) => s + lungimeCurba(c), 0), cutie };
  }
  return cea;
}
