import { cereMesaje } from './laCerere.ts';

/**
 * Mesajele ferestrei „Proiectele” (ADR 0370) vin cu modulul care le folosește, ca date (`mesaje/proiecte.json`, ADR 0086):
 * cine îl încarcă așteaptă `mesajeGata()` înainte de randare. Textele se scriu în `proiecte.en.ts` și `proiecte.ro.ts`.
 */
export const gata = cereMesaje('proiecte');
