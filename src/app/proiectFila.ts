/**
 * Proiectul filei (ADR 0370 §1–§2, felia 15.C↑a-1): browserul ține mai multe proiecte, iar o filă are deschis unul. Aici
 * stă doar ce trebuie înaintea primei randări: id-ul unui proiect, citirea lui la pornire și numele blocării și al
 * canalului fiecărui proiect. Lista proiectelor și fereastra lor vin la cerere, nu în pornire.
 *
 * **Proiectul de până acum rămâne unde e:** id-ul lui e `proiect`, cu blocarea și canalul de până acum, deci o filă
 * rămasă pe aplicația veche îl împarte corect cu una nouă.
 */
export const PROIECT_IMPLICIT = 'proiect';
/** Cheia sub care fila (`sessionStorage`) și browserul (`localStorage`) țin id-ul proiectului deschis. */
export const CHEIE_PROIECT = 'cncvs2.proiect';

const ID = /^p[0-9a-f]{12}$/;
const ANCORA = '#proiect=';

/** Un id de proiect: `proiect`, sau `p` și 12 cifre hexa mici. Lungimea fixă ține cheile `[id, rev]` despărțite. */
export const esteIdProiect = (x: unknown): x is string => x === PROIECT_IMPLICIT || (typeof x === 'string' && ID.test(x));

/** Id-ul din ancora adresei (`#proiect=<id>`), sau null: celelalte ancore ale aplicației nu numesc un proiect. */
export function idDinAncora(ancora: string): string | null {
  const id = ancora.startsWith(ANCORA) ? ancora.slice(ANCORA.length) : null;
  return esteIdProiect(id) ? id : null;
}

/**
 * Pură: proiectul pe care îl deschide fila. În ordine: ancora adresei, fila (își ține proiectul la reîncărcare),
 * browserul (ultimul proiect deschis), altfel proiectul de până acum. O valoare care nu e un id se sare.
 */
export function proiectulFilei(ancora: string, fila: string | null, browser: string | null): string {
  return idDinAncora(ancora) ?? [fila, browser].find(esteIdProiect) ?? PROIECT_IMPLICIT;
}

/** Blocarea de scriitor a proiectului (Web Locks): una pe proiect, nu pe browser. */
export const numeBlocare = (id: string): string => (id === PROIECT_IMPLICIT ? 'cncvs2-proiect-scriitor' : `cncvs2-proiect-scriitor:${id}`);
/** Canalul pe care fila care scrie își anunță versiunile (BroadcastChannel): unul pe proiect. */
export const numeCanal = (id: string): string => (id === PROIECT_IMPLICIT ? 'cncvs2-proiect' : `cncvs2-proiect:${id}`);

type Memorie = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Proiectul filei, citit la pornire și ținut minte: în filă (reîncărcarea îl redeschide) și în browser (o filă nouă îl
 * deschide pe ultimul). Un browser care nu dă memoria (fereastră privată, date blocate) nu oprește pornirea.
 */
export function proiectulFileiAcum(mediu: { readonly ancora: string; readonly fila: () => Memorie; readonly browser: () => Memorie } = {
  ancora: location.hash, fila: () => sessionStorage, browser: () => localStorage,
}): string {
  const memorii = [mediu.fila, mediu.browser];
  const [fila = null, browser = null] = memorii.map((m) => { try { return m().getItem(CHEIE_PROIECT); } catch { return null; } });
  const id = proiectulFilei(mediu.ancora, fila, browser);
  for (const m of memorii) { try { m().setItem(CHEIE_PROIECT, id); } catch { /* fără memorie: fila lucrează oricum */ } }
  return id;
}
