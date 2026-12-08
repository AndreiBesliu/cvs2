/**
 * Cererea panoului „Abonamentul…” dintr-un loc care nu-l poate deschide singur (felia 29.A↑e-2, ADR 0400 §D 11): exportul
 * G-code oprit de plan, senderul oprit de plan. Un eveniment pe `window`, ascultat de aplicație, fără import spre ea: panoul
 * și contul rămân în bucățile lor.
 */
export const EVENIMENT_ABONAMENT = 'cncvs2-abonament';

export function cereAbonamentul(): void {
  window.dispatchEvent(new Event(EVENIMENT_ABONAMENT));
}
