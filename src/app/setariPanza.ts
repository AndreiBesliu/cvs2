/**
 * Setările pânzei (fereastra Setări › Pânza, felia 10.4↑j): cum se poartă pânza cât lucrezi, nu cum arată un proiect. Se țin în
 * browser (`cncvs2.panza`), cu versiunea lor; fără stocare, cât ține pagina. Acum, una singură: previzualizarea vie a
 * transformării (cererea owner-ului din 29.11.2026), pornită implicit.
 */
import { useSyncExternalStore } from 'react';

export type SetariPanza = {
  /** Cât se trage de un mâner (scalare, rotire), formele alese și cotele lor se desenează cum ar ieși; oprită, doar conturul cutiei. */
  readonly previzualizare: boolean;
};

export const SETARI_PANZA_IMPLICITE: SetariPanza = { previzualizare: true };
export const CHEIE_SETARI_PANZA = 'cncvs2.panza';

/** Pură: setările din textul ținut în browser (sau null), cu implicitul fiecărui câmp lipsă ori greșit. */
export function citesteSetariPanza(text: string | null): SetariPanza {
  let brut: unknown = null;
  try {
    brut = text === null ? null : JSON.parse(text);
  } catch {
    // Un text stricat: implicitele.
  }
  const o = typeof brut === 'object' && brut !== null && !Array.isArray(brut) ? (brut as Record<string, unknown>) : {};
  return { previzualizare: typeof o['previzualizare'] === 'boolean' ? o['previzualizare'] : SETARI_PANZA_IMPLICITE.previzualizare };
}

/** Pură: textul de ținut în browser (cu versiunea). */
export const textSetariPanza = (s: SetariPanza): string => JSON.stringify({ v: 1, ...s });

let acum: SetariPanza | null = null;
const ascultatori = new Set<() => void>();

/** Setările de acum (citite din browser la prima cerere; fără stocare, implicitele). */
export function setariPanza(): SetariPanza {
  if (acum) return acum;
  let text: string | null = null;
  try {
    text = localStorage.getItem(CHEIE_SETARI_PANZA);
  } catch {
    // Fără stocare: implicitele.
  }
  acum = citesteSetariPanza(text);
  return acum;
}

/** Schimbă setările: pe loc pentru toți cei care le citesc, apoi în browser (fără stocare: cât ține pagina). */
export function schimbaSetariPanza(s: SetariPanza): void {
  acum = citesteSetariPanza(textSetariPanza(s));
  try {
    localStorage.setItem(CHEIE_SETARI_PANZA, textSetariPanza(acum));
  } catch {
    // Fără stocare: setarea ține doar cât pagina.
  }
  for (const f of ascultatori) f();
}

function asculta(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Setările, ca stare React: o schimbare din fereastra Setări se vede pe loc. */
export function useSetariPanza(): SetariPanza {
  return useSyncExternalStore(asculta, setariPanza, setariPanza);
}
