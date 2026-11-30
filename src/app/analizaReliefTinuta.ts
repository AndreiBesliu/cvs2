/**
 * Ce arată planșa pentru reliefuri (ADR 0325 §6, felia 19.1↑i), ținut în browser pentru toate proiectele (o vedere, nu ceva din
 * proiect): umbrirea, culorile înălțimii sau pantele, iar pentru pante pragul: după freza finisării fiecărui relief (V-ul de
 * unghi α: 90° − α / 2), scris de mână, sau fără. Un singur depozit: panoul îl schimbă, desenul de pe planșă îl citește.
 */
import { useSyncExternalStore } from 'react';
import { pragBun } from '../relief/analiza.ts';

/** Ce se desenează pe planșă în locul unui relief. */
export type HartaPlansa = 'umbrit' | 'inaltimi' | 'pante';
/** Pragul pantei: după freza finisării, fără, sau un unghi scris (grade, strict între 0 și 90). */
export type PragAnaliza = 'freza' | 'fara' | number;
export type AnalizaTinuta = { readonly harta: HartaPlansa; readonly prag: PragAnaliza };

const CHEIE = 'cncvs2.relief-analiza';
const IMPLICIT: AnalizaTinuta = { harta: 'umbrit', prag: 'freza' };

function citeste(): AnalizaTinuta {
  try {
    const t = localStorage.getItem(CHEIE);
    if (t === null) return IMPLICIT;
    const o = JSON.parse(t) as { v?: unknown; harta?: unknown; prag?: unknown };
    if (o.v !== 1) return IMPLICIT;
    const harta = o.harta === 'inaltimi' || o.harta === 'pante' ? o.harta : 'umbrit';
    const prag = o.prag === 'fara' ? 'fara' : typeof o.prag === 'number' && pragBun(o.prag) ? o.prag : 'freza';
    return { harta, prag };
  } catch {
    return IMPLICIT;
  }
}

let acum = citeste();
const ascultatori = new Set<() => void>();

/** Schimbă vederea; ce nu se dă rămâne. Un prag scris rău nu se primește (câmpul îl spune). */
export function scrieAnalizaRelief(schimbare: Partial<AnalizaTinuta>): void {
  const nou = { ...acum, ...schimbare };
  if (typeof nou.prag === 'number' && !pragBun(nou.prag)) return;
  acum = nou;
  try {
    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, harta: nou.harta, prag: nou.prag }));
  } catch {
    // Fără stocare (fereastră privată): vederea ține doar cât e deschisă fila.
  }
  for (const f of ascultatori) f();
}

function asculta(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Vederea de acum, cu redesenarea la fiecare schimbare. */
export function useAnalizaRelief(): AnalizaTinuta {
  return useSyncExternalStore(asculta, () => acum, () => acum);
}
