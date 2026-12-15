/**
 * Ghidajele arătate sau ascunse pe ecran (ADR 0250, felia 28.1↑t; răspunsul owner-ului din 14.12): o vedere, ca foaia
 * activă (`foaiaActiva.ts`), ținută în browser pe proiect, nu o dată a documentului. Proiectul e al filei, citit din
 * memoria ei (`proiectFila.ts` îl scrie la pornire). O stocare care aruncă (navigarea privată) le lasă arătate.
 */
import { CHEIE_PROIECT, PROIECT_IMPLICIT } from './proiectFila.ts';

export const CHEIE_GHIDAJE = 'cncvs2.ghidaje-ascunse';

/** Cheia unui proiect: proiectul de dinaintea listei, cheia simplă; fiecare alt proiect, a lui. */
export const cheieGhidaje = (proiect: string): string => (proiect === PROIECT_IMPLICIT ? CHEIE_GHIDAJE : `${CHEIE_GHIDAJE}:${proiect}`);

export type StocareGhidaje = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function proiectulFilei(): string {
  try {
    return sessionStorage.getItem(CHEIE_PROIECT) ?? PROIECT_IMPLICIT;
  } catch {
    return PROIECT_IMPLICIT;
  }
}

function stocareBrowser(): StocareGhidaje | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Ghidajele sunt ascunse pe proiectul filei? */
export function ghidajeAscunse(stocare: StocareGhidaje | null = stocareBrowser(), proiect: string = proiectulFilei()): boolean {
  try {
    return stocare?.getItem(cheieGhidaje(proiect)) === '1';
  } catch {
    return false;
  }
}

/** Ține alegerea; arătate = nimic ținut (cheia scoasă). */
export function tineGhidajeAscunse(ascunse: boolean, stocare: StocareGhidaje | null = stocareBrowser(), proiect: string = proiectulFilei()): void {
  try {
    if (ascunse) stocare?.setItem(cheieGhidaje(proiect), '1');
    else stocare?.removeItem(cheieGhidaje(proiect));
  } catch {
    /* fără memorie: alegerea ține cât fila */
  }
}
