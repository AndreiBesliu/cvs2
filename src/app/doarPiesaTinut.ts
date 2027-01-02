/**
 * Comutatorul „Cu placa / Doar piesa” al vederii 3D (ADR 0350 §8, completarea din 26.12.2026), ținut în browser pentru toate
 * proiectele (o vedere, nu ceva din proiect), ca „Unde nu ajunge freza”.
 */
import { useSyncExternalStore } from 'react';

const CHEIE = 'cncvs2.vedere3d-doar-piesa';

function citeste(): boolean {
  try {
    const t = localStorage.getItem(CHEIE);
    if (t === null) return false;
    const o = JSON.parse(t) as { v?: unknown; doar?: unknown };
    return o.v === 1 && o.doar === true;
  } catch {
    return false;
  }
}

let acum = citeste();
const ascultatori = new Set<() => void>();

/** Alege „Doar piesa” (true) sau „Cu placa”. */
export function scrieDoarPiesa(doar: boolean): void {
  acum = doar;
  try {
    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, doar }));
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
export function useDoarPiesa(): boolean {
  return useSyncExternalStore(asculta, () => acum, () => acum);
}
