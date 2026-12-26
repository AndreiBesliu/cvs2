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
let ascultFilele = false;
const ascultatori = new Set<() => void>();

/**
 * O schimbare din altă filă a aceluiași browser (felia 3.Bz, ca la cote, 10.4↑g-2): setările ei, pe loc, și aici. Altfel fila
 * de aici ar ține în memorie setările vechi și, la schimbarea ei următoare (de pildă marja), le-ar scrie întregi peste cele noi
 * (de pildă motorul), deci judecata coliziunii ar folosi mașina veche. Cheia ștearsă sau stocarea golită (`key: null`) dau
 * implicitele; aceeași valoare nu redesenează nimic.
 */
function dinAltaFila(e: StorageEvent): void {
  if (e.key !== CHEIE_MANDRINA && e.key !== null) return;
  const nou = citesteMandrina(e.key === null ? null : e.newValue);
  if (acum !== null && textMandrina(nou) === textMandrina(acum)) return;
  acum = nou;
  for (const f of ascultatori) f();
}

/** Ascultă filele celelalte de la prima citire sau scriere (o singură dată). */
function ascultaFilele(): void {
  if (ascultFilele || typeof window === 'undefined') return;
  ascultFilele = true;
  window.addEventListener('storage', dinAltaFila);
}

/** Setările de acum (citite din browser la prima cerere; fără stocare, valorile de pornire). */
export function setariMandrina(): SetariMandrina {
  if (acum) return acum;
  ascultaFilele();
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
  ascultaFilele();
  acum = citesteMandrina(textMandrina(s));
  try {
    localStorage.setItem(CHEIE_MANDRINA, textMandrina(acum));
  } catch {
    // Fără stocare: țin doar cât pagina.
  }
  for (const f of ascultatori) f();
}

/** Ascultă schimbările mandrinei și ale motorului; întoarce oprirea. */
export function ascultaMandrina(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Setările, ca stare React: o schimbare din Setări se vede pe loc. */
export function useMandrina(): SetariMandrina {
  return useSyncExternalStore(ascultaMandrina, setariMandrina, setariMandrina);
}
