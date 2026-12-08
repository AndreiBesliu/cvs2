/**
 * Întoarcerea din Checkout (felia 29.A↑e-2, ADR 0400 §D 10), citită din adresă la pornire: fără niciun import, ca pornirea să
 * nu aducă panoul „Abonamentul…” (bucata lui vine la cerere).
 */

/** Serverul pune `?abonament=platit` sau `renuntat` în adresele de întoarcere. */
export type Intoarcere = 'platit' | 'renuntat';

export function intoarcereDinAdresa(search: string): Intoarcere | null {
  const v = new URLSearchParams(search).get('abonament');
  return v === 'platit' || v === 'renuntat' ? v : null;
}

/** Adresa fără `abonament=…`, restul căutării și ancora neatinse (o reîncărcare nu mai redeschide panoul). */
export function adresaFaraIntoarcere(cale: string, search: string, hash: string): string {
  const p = new URLSearchParams(search);
  p.delete('abonament');
  const rest = p.toString().replace(/=(?=&|$)/g, '');
  return `${cale}${rest === '' ? '' : `?${rest}`}${hash}`;
}

