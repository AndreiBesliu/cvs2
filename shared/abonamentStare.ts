/**
 * Abonamentul încă există în Stripe (poate reveni la plată): orice stare în afară de anulat și de expirat neplătit, chiar fără
 * drept acum (plata eșuată după grație, neplătit, în pauză). Un nivel cu astfel de abonați nu se șterge, iar schimbarea lui le
 * cere confirmarea (ADR 0400 §G 21): altfel, când plata reușește, abonatul plătește un nivel care nu mai e în catalog. Panoul
 * „Abonamentul” (felia 29.A↑e) trimite un astfel de cont în portal, nu la a doua plată. Fără niciun import: o iau și serverul
 * (prin `abonamente.ts`), și panoul, fără să-i tragă după ea catalogul.
 */
export function abonamentExistent(a: { readonly stare: string }): boolean {
  return a.stare !== 'canceled' && a.stare !== 'incomplete_expired';
}
