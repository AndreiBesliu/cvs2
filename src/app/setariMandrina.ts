/**
 * Mandrina și motorul mașinii (ADR 0392 §1, felia 21.A↑b-3), ținute în browser (`cncvs2.mandrina`), cu versiunea lor; fără
 * stocare, cât ține pagina. Ca banca de burghie: aceeași piesă se taie pe mașini diferite. Modelul și judecata stau în
 * `src/model/mandrina.ts`.
 */
import { useSyncExternalStore } from 'react';
import { MANDRINA_IMPLICITA, mandrinaDinDate, type SetariMandrina } from '../model/mandrina.ts';

export const CHEIE_MANDRINA = 'cncvs2.mandrina';

/** Pură: setările din textul ținut în browser (sau null); un text stricat, o formă greșită sau o valoare în afara marginilor dau valorile de pornire. */
export function citesteMandrina(text: string | null): SetariMandrina {
  let brut: unknown = null;
  try {
    brut = text === null ? null : JSON.parse(text);
  } catch {
    // Un text stricat: valorile de pornire.
  }
  return mandrinaDinDate(brut) ?? MANDRINA_IMPLICITA;
}

/** Pură: textul de ținut în browser (cu versiunea; `mandrinaDinDate` ignoră câmpul în plus). */
export const textMandrina = (s: SetariMandrina): string => JSON.stringify({ v: 1, ...s });

let acum: SetariMandrina | null = null;
const ascultatori = new Set<() => void>();

/** Setările de acum (citite din browser la prima cerere; fără stocare, valorile de pornire). */
export function setariMandrina(): SetariMandrina {
  if (acum) return acum;
  let text: string | null = null;
  try {
    text = localStorage.getItem(CHEIE_MANDRINA);
  } catch {
    // Fără stocare: valorile de pornire.
  }
  acum = citesteMandrina(text);
  return acum;
}

/** Schimbă setările: pe loc pentru toți cei care le citesc, apoi în browser (fără stocare: cât ține pagina). */
export function schimbaMandrina(s: SetariMandrina): void {
  acum = citesteMandrina(textMandrina(s));
  try {
    localStorage.setItem(CHEIE_MANDRINA, textMandrina(acum));
  } catch {
    // Fără stocare: țin doar cât pagina.
  }
  for (const f of ascultatori) f();
}

function asculta(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Setările, ca stare React: o schimbare din Setări se vede pe loc. */
export function useMandrina(): SetariMandrina {
  return useSyncExternalStore(asculta, setariMandrina, setariMandrina);
}
