/**
 * Textul salvat al documentului (felia 3.Bv): vine la cerere, cu coada salvărilor, care e oricum asincronă, ca pornirea să
 * nu-l plătească (felia 3.Bv-3). Depozitul cere bucata odată cu deschiderea, deci prima salvare o are deja.
 */
import { cereMesaje } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import type { Document } from '../model/document.ts';
import { jsonCanonic } from '../model/jsonCanonic.ts';

/**
 * Textele pieselor și ale foilor din ultima salvare, pe obiect (felia 3.Bv): documentul nu se schimbă pe loc (comenzile fac
 * obiecte noi), deci ce n-a fost atins nu se serializează din nou (la 100 000 de noduri, ~180 ms pe salvare). Se țin doar
 * cele de acum (felia 3.Bv-2): un text ținut cât obiectul ar fi crescut cu istoricul de anulare, ~1 GB după zeci de pași.
 */
let texte = new Map<object, string>();

/** JSON-ul canonic al documentului (aceiași octeți ca `jsonCanonic`), cu piesele și foile neatinse luate din salvarea de dinainte. */
export function textDocument(doc: Document): string {
  const vechi = texte;
  texte = new Map();
  const tinut = (x: object): string => texte.set(x, vechi.get(x) ?? jsonCanonic(x)).get(x)!;
  const o = doc as unknown as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) =>
    `${JSON.stringify(k)}:${k === 'piese' || k === 'foi' ? `[${(o[k] as object[]).map(tinut)}]` : jsonCanonic(o[k])}`)}}`;
}

/** Textul de scris: peste 2⁵² revizii, ușa nu-l mai primește (ADR 0155), deci versiunea nu se scrie, cu motivul pe înțeles. */
export async function textDeSalvat(doc: Document): Promise<string> {
  if (doc.rev > 2 ** 52) {
    await cereMesaje('proiecte');
    throw new Error(t('proiecte.rev-plin'));
  }
  return textDocument(doc);
}
