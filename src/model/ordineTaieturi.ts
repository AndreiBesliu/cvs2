import type { Document } from './document.ts';
import { CLASA_DESPARTIRE, clasaTaieturii, grupeazaPeScula, taieturiFoaie, type Taietura } from './lume.ts';
import { cuPieseleInainteaGaurilor } from './pieseInGauri.ts';

/*
 * Ordinea tăieturilor unei foi (ADR 0133 §2; felia 28.9↑g-7), separată de `lume.ts`: lumea stă în pachetul de pornire,
 * iar cuprinderea pieselor în găuri (`pieseInGauri.ts`, cu `inRegiune`) o cer doar lucrarea, exportul și unirea pe freză,
 * toate aduse la cerere. Mutată în `lume.ts`, ar aduce în pornire ~1,7 kB (măsurat).
 */

/**
 * Ordinea automată a tăieturilor unei foi: cea a contractului (`taieturiFoaie`), cu fiecare piesă înaintea găurilor prin foaie
 * ale altor piese care o cuprind (ADR 0133, precizarea din 27.12; felia 28.9↑g-7: `cuPieseleInainteaGaurilor`), grupată pe
 * sculă în fiecare clasă (`grupeazaPeScula`). Fără piese în găuri, ordinea de dinainte.
 */
export function taieturiAutomate(doc: Document, indexFoaie = 0): Taietura[] {
  const grosime = doc.foi[indexFoaie]?.stoc.grosime ?? Number.POSITIVE_INFINITY;
  return grupeazaPeScula(cuPieseleInainteaGaurilor(taieturiFoaie(doc, indexFoaie), grosime, (t) => clasaTaieturii(t) === CLASA_DESPARTIRE));
}

/**
 * Ordinea programului (ADR 0133 §2): cea automată (`taieturiAutomate`), sau, când o operație a foii are rang, aceeași listă
 * sortată stabil după rang. O operație fără rang vine după toate cele cu rang; pe ranguri egale și între cele fără rang rămâne
 * ordinea automată.
 */
export function ordineTaieturi(doc: Document, indexFoaie = 0): Taietura[] {
  const automata = taieturiAutomate(doc, indexFoaie);
  if (!automata.some((t) => t.rang !== undefined)) return automata;
  const loc = (t: Taietura): number => t.rang ?? Number.POSITIVE_INFINITY;
  return automata.map((t, i) => ({ t, i })).sort((a, b) => (loc(a.t) === loc(b.t) ? a.i - b.i : loc(a.t) < loc(b.t) ? -1 : 1)).map((x) => x.t);
}
