/**
 * Pragul de zoom al cotelor, în editor (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑l): sub el, cifrele și
 * săgețile cotelor de pe pânză se micșorează odată cu desenul. Îl hotărăște owner-ul, din `/admin` (fila Setări); editorul îl
 * primește cu citirea setărilor din cont (`preferinteSincronizare.ts`) și îl ține în browser (`cncvs2.cote.prag-zoom`), deci
 * rămâne și fără rețea, și după ieșirea din cont. Fără el (înaintea primei citiri, fără cont), implicitul aplicației.
 */
import { useSyncExternalStore } from 'react';
import { setariAplicatieDin } from '../../shared/setariAplicatie.ts';

export const CHEIE_PRAG_ZOOM_COTE = 'cncvs2.cote.prag-zoom';

/** Pură: pragul din textul ținut în browser (sau null); lipsă, stricat ori în afara marginilor, implicitul. */
export function citestePragZoomCote(text: string | null): number {
  let brut: unknown = null;
  try {
    brut = text === null ? null : JSON.parse(text);
  } catch {
    // Un text stricat: implicitul.
  }
  return setariAplicatieDin(brut).setari.pragZoomCote;
}

/** Pură: textul de ținut în browser (cu versiunea). */
export const textPragZoomCote = (prag: number): string => JSON.stringify({ v: 1, pragZoomCote: prag });

let acum: number | null = null;
let ascultFilele = false;
const ascultatori = new Set<() => void>();

/**
 * Pragul pus de altă filă a aceluiași browser (felia 3.Bz): pe loc și aici, ca fila de aici să nu deseneze cotele cu pragul
 * vechi până la citirea ei următoare din cont. Nu se pierde nimic altfel (pragul vine doar din cont, nu se scrie din
 * aplicație), dar cotele celor două file ar arăta diferit. Cheia ștearsă sau stocarea golită (`key: null`) dau implicitul.
 */
function dinAltaFila(e: StorageEvent): void {
  if (e.key !== CHEIE_PRAG_ZOOM_COTE && e.key !== null) return;
  const nou = citestePragZoomCote(e.key === null ? null : e.newValue);
  if (nou === acum) return;
  acum = nou;
  for (const f of ascultatori) f();
}

/** Ascultă filele celelalte de la prima citire (o singură dată). */
function ascultaFilele(): void {
  if (ascultFilele || typeof window === 'undefined') return;
  ascultFilele = true;
  window.addEventListener('storage', dinAltaFila);
}

/** Pragul de acum (citit din browser la prima cerere; fără stocare, implicitul). */
export function pragZoomCote(): number {
  if (acum !== null) return acum;
  ascultaFilele();
  let text: string | null = null;
  try {
    text = localStorage.getItem(CHEIE_PRAG_ZOOM_COTE);
  } catch {
    // Fără stocare: implicitul.
  }
  acum = citestePragZoomCote(text);
  return acum;
}

/** Pragul venit din cont: pe loc pentru cotele de pe pânză, apoi în browser (fără stocare: cât ține pagina). */
export function tinePragZoomCote(prag: number): void {
  const bun = citestePragZoomCote(textPragZoomCote(prag));
  if (bun === pragZoomCote()) return;
  acum = bun;
  try {
    localStorage.setItem(CHEIE_PRAG_ZOOM_COTE, textPragZoomCote(bun));
  } catch {
    // Fără stocare: pragul ține doar cât pagina.
  }
  for (const f of ascultatori) f();
}

/** Ascultă schimbările pragului; întoarce oprirea. */
export function ascultaPragZoomCote(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Pragul, ca stare React: unul nou, venit din cont, se vede pe loc pe pânză. */
export function usePragZoomCote(): number {
  return useSyncExternalStore(ascultaPragZoomCote, pragZoomCote, pragZoomCote);
}
