/**
 * Pornirea pe telefon (ADR 0371 §5, felia 15.C↑e-5): cu contul deschis și o planșă goală, aplicația arată întâi proiectele
 * din cont (fereastra „Proiectele”), nu planșa goală; un proiect legat de cont e acolo doar de citit (pe telefon nu se
 * desenează, ADR 0250 §7), iar „Trimite la mașină” stă pe cartonașul proiectului filei. Mic, fără importuri: stă în pornire.
 */

/** Lățimea telefonului (ADR 0132 §10): sub 40 rem, meniul global pe două rânduri. */
export const LATIME_TELEFON = '(max-width: 40rem)';

/** Fereastra are lățimea unui telefon (fără `matchMedia`, cum e în Node: nu). */
export const peTelefon = (): boolean => typeof matchMedia === 'function' && matchMedia(LATIME_TELEFON).matches;

/** Ascultă trecerea peste sau sub lățimea telefonului (pentru `useSyncExternalStore`); întoarce oprirea. */
export const ascultaTelefon = (f: () => void): (() => void) => {
  if (typeof matchMedia !== 'function') return () => undefined;
  const m = matchMedia(LATIME_TELEFON);
  m.addEventListener('change', f);
  return () => { m.removeEventListener('change', f); };
};

/** Planșa e goală: nicio instanță pe nicio foaie. */
export const planseGoale = (doc: { readonly foi: readonly { readonly instante: readonly unknown[] }[] }): boolean =>
  doc.foi.every((f) => f.instante.length === 0);

/** Proiectele din cont se arată la pornire doar pe telefon, cu contul deschis, pe o planșă goală. */
export const proiecteleLaPornire = (o: { readonly telefon: boolean; readonly cont: boolean; readonly gol: boolean }): boolean =>
  o.telefon && o.cont && o.gol;
