import type { Document } from './document.ts';
import { CLASA_DESPARTIRE, clasaTaieturii, taieturiFoaie, type Taietura } from './lume.ts';
import { cuPieseleInainteaGaurilor } from './pieseInGauri.ts';

/*
 * Ordinea tăieturilor unei foi (ADR 0133 §2; feliile 28.9↑g-7 și 28.9↑g-8), separată de `lume.ts`: lumea stă în pachetul de
 * pornire, iar cuprinderea pieselor în găuri (`pieseInGauri.ts`, cu `inRegiune`) și gruparea pe freză le cer doar lucrarea,
 * exportul și unirea pe freză, toate aduse la cerere.
 */

/**
 * Ordinea programului cu mai multe freze (ADR 0084): tăieturile date, cu fiecare bucată de aceeași clasă și același nivel al
 * cuibăririi (`niveluri`, aliniat cu `taieturi`; lipsă = toate pe același nivel) grupată pe sculă, ca schimbările să fie cât mai
 * puține: întâi scula montată la capătul bucății de dinainte, apoi celelalte în ordinea în care apar; în fiecare grup, ordinea
 * dată. Bucățile rămân în ordinea lor (interioarele tot întâi, piesele din găuri înaintea găurilor: felia 28.9↑g-8, gruparea nu
 * trece granița nivelurilor). Cu o singură sculă, chiar ordinea dată.
 */
export function grupeazaPeScula(taieturi: readonly Taietura[], niveluri?: readonly number[]): Taietura[] {
  const cheie = (x: Taietura): string => `${x.scula.numar}/${x.scula.diametru}`;
  const loc = (i: number): string => `${clasaTaieturii(taieturi[i] as Taietura)}\u0000${niveluri?.[i] ?? 0}`;
  const ordonate: Taietura[] = [];
  let montata: string | null = null;
  for (let i = 0; i < taieturi.length;) {
    let j = i;
    while (j < taieturi.length && loc(j) === loc(i)) j++;
    const grupuri = new Map<string, Taietura[]>();
    for (const x of taieturi.slice(i, j)) grupuri.set(cheie(x), [...(grupuri.get(cheie(x)) ?? []), x]);
    const chei = [...grupuri.keys()];
    if (montata !== null && grupuri.has(montata)) chei.sort((a, b) => Number(b === montata) - Number(a === montata));
    for (const k of chei) ordonate.push(...(grupuri.get(k) ?? []));
    montata = chei.at(-1) ?? montata;
    i = j;
  }
  return ordonate;
}

/**
 * Ordinea automată a tăieturilor unei foi: cea a contractului (`taieturiFoaie`), cu fiecare tăietură înaintea găurilor prin
 * foaie care o cuprind (ADR 0133, precizările din 27.12 și din 02.01: `cuPieseleInainteaGaurilor`), grupată pe sculă în fiecare
 * clasă și nivel (`grupeazaPeScula`). Fără tăieturi în găuri, ordinea de dinainte. `laDepasire`: cuprinderile nu s-au putut căuta
 * toate (bugetul, `BUGET_CUPRINDERI`); lucrarea o spune la export.
 */
export function taieturiAutomate(doc: Document, indexFoaie = 0, laDepasire?: () => void): Taietura[] {
  const grosime = doc.foi[indexFoaie]?.stoc.grosime ?? Number.POSITIVE_INFINITY;
  const { taieturi, niveluri } = cuPieseleInainteaGaurilor(taieturiFoaie(doc, indexFoaie), grosime, (t) => clasaTaieturii(t) === CLASA_DESPARTIRE, laDepasire);
  return grupeazaPeScula(taieturi, niveluri);
}

/**
 * Ordinea programului (ADR 0133 §2): cea automată (`taieturiAutomate`), sau, când o operație a foii are rang, aceeași listă
 * sortată stabil după rang. O operație fără rang vine după toate cele cu rang; pe ranguri egale și între cele fără rang rămâne
 * ordinea automată.
 */
export function ordineTaieturi(doc: Document, indexFoaie = 0, laDepasire?: () => void): Taietura[] {
  return dupaRang(taieturiAutomate(doc, indexFoaie, laDepasire));
}

/** Ordinea automată dată (`taieturiAutomate`), sortată stabil după rang, ca în `ordineTaieturi` (lucrarea o socotește o dată). */
export function dupaRang(automata: Taietura[]): Taietura[] {
  if (!automata.some((t) => t.rang !== undefined)) return automata;
  const loc = (t: Taietura): number => t.rang ?? Number.POSITIVE_INFINITY;
  return automata.map((t, i) => ({ t, i })).sort((a, b) => (loc(a.t) === loc(b.t) ? a.i - b.i : loc(a.t) < loc(b.t) ? -1 : 1)).map((x) => x.t);
}
