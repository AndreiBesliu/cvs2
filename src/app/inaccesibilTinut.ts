/**
 * Comutatorul „Unde nu ajunge freza” al vederii 3D (ADR 0393 §4, felia 21.B↑c), ținut în browser pentru toate proiectele (o
 * vedere, nu ceva din proiect), ca analiza reliefului. Adus de vederea 3D, de desenul planșei și de panou (felia 21.B↑e), toate
 * la cerere, nu în pornire.
 */
import { useSyncExternalStore } from 'react';
import type { Operatie } from '../model/document.ts';

const CHEIE = 'cncvs2.model3d-inaccesibil';

function citeste(): boolean {
  try {
    const t = localStorage.getItem(CHEIE);
    if (t === null) return false;
    const o = JSON.parse(t) as { v?: unknown; pornit?: unknown };
    return o.v === 1 && o.pornit === true;
  } catch {
    return false;
  }
}

let acum = citeste();
const ascultatori = new Set<() => void>();

/** Pornește sau oprește vederea zonelor inaccesibile. */
export function scrieInaccesibil(pornit: boolean): void {
  acum = pornit;
  try {
    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, pornit }));
  } catch {
    // Fără stocare (fereastră privată): ține doar cât e deschisă fila.
  }
  for (const f of ascultatori) f();
}

function asculta(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Comutatorul de acum, cu redesenarea la fiecare schimbare. */
export function useInaccesibil(): boolean {
  return useSyncExternalStore(asculta, () => acum, () => acum);
}

/**
 * Relieful `nod` al piesei are o finisare care se judecă: una fără freză-profil, ca în `frezeInaccesibil` (felia 21.B↑e-2). Fără
 * ea, relieful n-are ce arăta, deci bifa din panou nu apare.
 */
export function reliefCuFinisareJudecata(piesa: { readonly operatii: readonly Operatie[] }, nod: string): boolean {
  return piesa.operatii.some((o) => o.tip === 'finisare' && o.noduri.includes(nod) && o.scula.forma?.tip !== 'profil');
}
