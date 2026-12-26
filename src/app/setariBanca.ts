/**
 * Banca de burghie a mașinii (ADR 0309 §2, felia 17.C↑b), ținută în browser (`cncvs2.banca`), cu versiunea ei; fără stocare,
 * cât ține pagina. E o setare a aplicației, ca Z-ul sigur: aceeași piesă se găurește pe mașini cu bănci diferite. Modelul și
 * judecata stau în `src/model/bancaBurghie.ts`.
 */
import { useSyncExternalStore } from 'react';
import { BANCA_IMPLICITA, bancaDinDate, type BancaBurghie, type BurghiuBanca } from '../model/bancaBurghie.ts';

export const CHEIE_BANCA = 'cncvs2.banca';

/** Pură: banca din textul ținut în browser (sau null); un text stricat sau o formă greșită dau banca implicită. */
export function citesteBanca(text: string | null): BancaBurghie {
  let brut: unknown = null;
  try {
    brut = text === null ? null : JSON.parse(text);
  } catch {
    // Un text stricat: implicita.
  }
  return bancaDinDate(brut) ?? BANCA_IMPLICITA;
}

/** Pură: textul de ținut în browser (cu versiunea; `bancaDinDate` ignoră câmpul în plus). */
export const textBanca = (b: BancaBurghie): string => JSON.stringify({ v: 1, ...b });

/**
 * Pur: un burghiu nou, după cele de acum: numărul următor, la 32 mm (pasul băncilor de mobilier) după ultimul, Ø5 la 118°, cu
 * ieșirile imediate ale grblHAL și FluidNC (`M64` / `M65`; cele sincrone, `M62` / `M63`, s-ar schimba abia la mișcarea
 * următoare, deci după pauza pistonului).
 */
export function burghiuNou(b: BancaBurghie): BurghiuBanca {
  const numar = b.burghie.reduce((m, u) => Math.max(m, u.numar), 0) + 1;
  const ultim = b.burghie.at(-1);
  return {
    numar, dx: ultim ? ultim.dx + 32 : 0, dy: ultim ? ultim.dy : 0, dz: 0, diametru: 5, unghi: 118,
    coboara: `M64 P${numar}`, ridica: `M65 P${numar}`,
  };
}

let acum: BancaBurghie | null = null;
let ascultFilele = false;
const ascultatori = new Set<() => void>();

/**
 * O schimbare din altă filă a aceluiași browser (felia 3.Bz, ca la cote, 10.4↑g-2): banca ei, pe loc, și aici. Altfel fila de
 * aici ar ține în memorie banca veche și, la schimbarea ei următoare (de pildă banca pornită), ar scrie-o întreagă peste cea
 * nouă (de pildă burghiele adăugate între timp). Cheia ștearsă sau stocarea golită (`key: null`) dau implicitele; aceeași
 * valoare nu redesenează nimic.
 */
function dinAltaFila(e: StorageEvent): void {
  if (e.key !== CHEIE_BANCA && e.key !== null) return;
  const nou = citesteBanca(e.key === null ? null : e.newValue);
  if (acum !== null && textBanca(nou) === textBanca(acum)) return;
  acum = nou;
  for (const f of ascultatori) f();
}

/** Ascultă filele celelalte de la prima citire sau scriere (o singură dată). */
function ascultaFilele(): void {
  if (ascultFilele || typeof window === 'undefined') return;
  ascultFilele = true;
  window.addEventListener('storage', dinAltaFila);
}

/** Banca de acum (citită din browser la prima cerere; fără stocare, implicita). */
export function setariBanca(): BancaBurghie {
  if (acum) return acum;
  ascultaFilele();
  let text: string | null = null;
  try {
    text = localStorage.getItem(CHEIE_BANCA);
  } catch {
    // Fără stocare: implicita.
  }
  acum = citesteBanca(text);
  return acum;
}

/** Schimbă banca: pe loc pentru toți cei care o citesc, apoi în browser (fără stocare: cât ține pagina). */
export function schimbaBanca(b: BancaBurghie): void {
  ascultaFilele();
  acum = citesteBanca(textBanca(b));
  try {
    localStorage.setItem(CHEIE_BANCA, textBanca(acum));
  } catch {
    // Fără stocare: banca ține doar cât pagina.
  }
  for (const f of ascultatori) f();
}

/** Ascultă schimbările băncii; întoarce oprirea. */
export function ascultaBanca(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Banca, ca stare React: o schimbare din Setări se vede pe loc. */
export function useBanca(): BancaBurghie {
  return useSyncExternalStore(ascultaBanca, setariBanca, setariBanca);
}
