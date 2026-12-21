import type { Document } from '../model/document.ts';
import { instantaLa as alegereLa } from '../model/alegere.ts';
import { straturiEcran } from './straturiEcran.ts';

/**
 * Alegerea cu clicul (acțiunea `selectie.la-punct`, `actiuniDocument.ts`): distanța la contur și regula de umplere vin la
 * cerere, cu modulul ăsta, cerut de aplicație la montare (loc în pachetul de pornire, 17.10). Un clic dat înainte de
 * sosirea lui golește selecția pe loc și se aplică la sosire (doar ultimul clic în așteptare). Calculul e în
 * `src/model/alegere.ts`, comun cu dreptunghiul de selecție din modulul editării (ADR 0059). Straturile ascunse sau
 * blocate doar pe ecran (felia 28.2↑-14) nu se aleg.
 */
export function instantaLa(doc: Document, x: number, y: number, toleranta: number, indexFoaie = 0, doarContur = false): string | null {
  return alegereLa(doc, x, y, toleranta, indexFoaie, doarContur, straturiEcran.citeste()?.nealegibile);
}
