/**
 * Legătura unui proiect cu fișierul lui `.cvs2` (ADR 0370 §4, felia 15.C↑d), partea pură: ce ține browserul despre fișierul
 * din care a fost deschis proiectul (sau în care a fost salvat), când e fișierul la zi și când s-a schimbat pe disc. Baza
 * legăturilor e în `legaturiBaza.ts`, scrierea în fișier în `proiectLegat.ts`. Nimic de aici nu e în pornire.
 *
 * Proiectul rămâne în browser (ADR 0370, răspunsul 2a): legătura spune doar unde scrie Ctrl+S o copie la zi.
 */

/** Ce s-a scris în fișier ultima oară (sau ce s-a citit din el, la deschidere). */
export interface ScrisInFisier {
  /** Versiunea proiectului care e în fișier. */
  readonly rev: number;
  /** Când (ms de la epocă). */
  readonly la: number;
  /** Clipa modificării și mărimea fișierului imediat după: dacă mai târziu diferă, fișierul s-a schimbat pe disc. */
  readonly modificat: number;
  readonly marime: number;
}

/** Legătura unui proiect; `M` e mânerul fișierului (`FileSystemFileHandle`), pe care doar browserul îl poate folosi. */
export interface LegaturaFisier<M = unknown> {
  /** Proiectul. */
  readonly id: string;
  readonly maner: M;
  /** Numele fișierului, cum îl are pe disc. */
  readonly fisier: string;
  /** Fișierul a fost scris fără resurse (imagini, reliefuri, modele 3D): Ctrl+S îl scrie la fel. */
  readonly faraResurse: boolean;
  readonly scris: ScrisInFisier;
  /** Resursele lipsă cu care omul a ales să scrie fișierul (felia 3.Bv-2): aceleași, nu se mai întreabă. */
  readonly lipsaStiuta?: string;
}

const NUME_FISIER_MAXIM = 255;
const intreg = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;
const finit = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export const legaturaNoua = <M>(id: string, maner: M, fisier: string, faraResurse: boolean, scris: ScrisInFisier, lipsaStiuta = ''): LegaturaFisier<M> =>
  ({ id, maner, fisier, faraResurse, scris, ...(lipsaStiuta === '' ? {} : { lipsaStiuta }) });

/** O legătură citită din bază: una stricată nu e o legătură, iar proiectul se vede nelegat. */
export function esteLegatura(x: unknown): x is LegaturaFisier {
  if (typeof x !== 'object' || x === null) return false;
  const l = x as Record<string, unknown>;
  if (typeof l['id'] !== 'string' || l['id'] === '' || typeof l['maner'] !== 'object' || l['maner'] === null) return false;
  if (typeof l['fisier'] !== 'string' || l['fisier'] === '' || l['fisier'].length > NUME_FISIER_MAXIM || typeof l['faraResurse'] !== 'boolean') return false;
  const s = l['scris'];
  if (typeof s !== 'object' || s === null) return false;
  const { rev, la, modificat, marime } = s as Record<string, unknown>;
  return intreg(rev) && finit(la) && finit(modificat) && intreg(marime);
}

/** Fișierul față de proiect: la zi (ultima versiune a proiectului e cea din fișier) sau în urmă. */
export type StareLegatura = 'la-zi' | 'in-urma';

/** `rev` e ultima versiune păstrată a proiectului; null: încă n-are niciuna, deci n-are ce scrie. */
export const stareLegatura = (l: LegaturaFisier, rev: number | null): StareLegatura => (rev === null || l.scris.rev === rev ? 'la-zi' : 'in-urma');

/** Fișierul de pe disc nu mai e cel lăsat de ultima noastră scriere (sau citire): altcineva l-a scris ori l-a înlocuit. */
export const schimbatPeDisc = (l: LegaturaFisier, f: { readonly lastModified: number; readonly size: number }): boolean =>
  f.lastModified !== l.scris.modificat || f.size !== l.scris.marime;

/** Se leagă doar arhiva proiectului: un document simplu sau comprimat se aduce, dar Ctrl+S nu-l scrie înapoi (i-ar schimba felul). */
export const seLeaga = (fel: 'cvs2' | 'gzip' | 'text'): boolean => fel === 'cvs2';
