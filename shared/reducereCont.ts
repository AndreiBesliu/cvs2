import { RE_NIVEL } from './conturi.ts';
import type { Catalog, Reducere } from './abonamente.ts';

/**
 * Reducerea pusă de owner pe abonamentul unui cont (ADR 0400 §G 22, Q10 a; felia 29.A↑f-6), partea pură: ce reduceri din
 * catalog se pot pune pe un abonament și ce ține contul. Reducerea se pune în Stripe (un Coupon pe abonament), iar contul o
 * află din webhook (`abonament.reducere`), ca pe restul abonamentului: Stripe e sursa, contul o copie. Fără importuri din
 * `src/`; o folosesc serverul și adminul.
 */

/** Ținut în cont când abonamentul are în Stripe un cupon din afara catalogului (pus de mână, sau al unei reduceri scoase). */
export const REDUCERE_ALTA = '?';

/** De ce nu se poate pune o reducere pe un abonament; `null`: se poate. */
export type MotivReducereCont = 'necunoscuta' | 'oprita' | 'fara-stripe' | 'alt-nivel' | 'expirata';

/** Judecata unei reduceri din catalog pentru un abonament pe `nivel`, acum. */
export function motivReducereCont(r: Reducere | undefined, nivel: string, acum: number): MotivReducereCont | null {
  if (r === undefined) return 'necunoscuta';
  if (!r.activa) return 'oprita';
  if (r.stripeCupon === null) return 'fara-stripe';
  if (r.niveluri.length > 0 && !r.niveluri.includes(nivel)) return 'alt-nivel';
  if (r.pana !== null && r.pana <= acum) return 'expirata';
  return null;
}

/** Reducerile din catalog care se pot pune pe un abonament pe `nivel`, în ordinea catalogului. */
export function reduceriPentruNivel(c: Catalog | null, nivel: string, acum: number): Reducere[] {
  return (c?.reduceri ?? []).filter((r) => motivReducereCont(r, nivel, acum) === null);
}

/** Reducerea din catalog a cuponului de pe abonament (citit din Stripe de webhook); fără cupon, `null`. */
export function reducereDinCupon(c: Catalog | null, cupon: string | null | undefined): string | null {
  if (cupon === null || cupon === undefined || cupon === '') return null;
  return c?.reduceri.find((r) => r.stripeCupon === cupon)?.id ?? REDUCERE_ALTA;
}

/** Reducerea ținută în cont (`abonament.reducere`): id-ul ei din catalog, `REDUCERE_ALTA` sau nimic. */
export function reducereTinuta(x: unknown): string | null {
  return x === REDUCERE_ALTA || (typeof x === 'string' && RE_NIVEL.test(x)) ? x : null;
}
