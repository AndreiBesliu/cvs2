import { cereMesaje } from './laCerere.ts';

/**
 * Mesajele panoului „Abonamentul” (ADR 0400 §D, felia 29.A↑e) vin cu panoul, ca date (`mesaje/abonament.json`, ADR 0086):
 * cine îl încarcă așteaptă `mesajeGata()` înainte de randare. Textele se scriu în `abonament.en.ts` și `abonament.ro.ts`.
 */
export const gata = cereMesaje('abonament');
