/**
 * Foaia activă a ferestrei (ADR 0210 §1), ținută în browser: la redeschidere, proiectul se deschide pe ea. E o vedere, nu o
 * dată a documentului (ca fereastra de acum, `fereastra.ts`): un id necunoscut (foaia ștearsă, alt proiect), lipsa lui sau o
 * stocare care aruncă (navigarea privată, datele site-ului șterse) dau prima foaie. Doar o comoditate: nimic nu depinde de ea.
 */
import { PROIECT_IMPLICIT } from './proiectFila.ts';

export const CHEIE_FOAIA = 'cncvs2.foaia';

/**
 * Cheia foii active a unui proiect (ADR 0370): proiectul de dinaintea listei o ține pe cea de până acum; fiecare alt
 * proiect, pe a lui. Foile au aceleași id-uri în proiecte diferite (f1, f2…), deci o singură cheie le-ar amesteca.
 */
export const cheieFoaie = (proiect: string): string => (proiect === PROIECT_IMPLICIT ? CHEIE_FOAIA : `${CHEIE_FOAIA}:${proiect}`);

export type StocareFoaie = Pick<Storage, 'getItem' | 'setItem'>;

function stocareBrowser(): StocareFoaie | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Id-ul foii ținute, sau null. */
export function foaiaTinuta(stocare: StocareFoaie | null = stocareBrowser(), proiect: string = PROIECT_IMPLICIT): string | null {
  try {
    const v = stocare?.getItem(cheieFoaie(proiect)) ?? null;
    return v !== null && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : null;
  } catch {
    return null;
  }
}

/** „Toate foile pe pânză” (ADR 0210 §1, felia 11.1↑b), ținut în browser: implicit da; „0” = doar foaia activă. */
export const CHEIE_TOATE_FOILE = 'cncvs2.toate-foile';

export function toateFoileTinute(stocare: StocareFoaie | null = stocareBrowser()): boolean {
  try {
    return stocare?.getItem(CHEIE_TOATE_FOILE) !== '0';
  } catch {
    return true;
  }
}

export function tineToateFoile(da: boolean, stocare: StocareFoaie | null = stocareBrowser()): void {
  try {
    stocare?.setItem(CHEIE_TOATE_FOILE, da ? '1' : '0');
  } catch {
    // Fără stocare, următoarea pornire le arată pe toate.
  }
}

/** Ține minte foaia activă; fără stocare (plină, refuzată), aplicația merge mai departe. */
export function tineFoaia(id: string, stocare: StocareFoaie | null = stocareBrowser(), proiect: string = PROIECT_IMPLICIT): void {
  try {
    stocare?.setItem(cheieFoaie(proiect), id);
  } catch {
    // Fără stocare, următoarea pornire începe cu prima foaie.
  }
}
