/**
 * Textura unei operații, pentru rolul „textură” și panou (ADR 0307, felia 17.A↑c), pur: valorile implicite ale unei texturi noi,
 * sămânța ei (din id-ul piesei, deci două piese texturate nu arată la fel) și „Altă variantă” (sămânța următoare, aceeași din
 * aceeași, deci un pas de anulare o pune exact înapoi). O operație care nu e textură rămâne neschimbată.
 */
import type { Operatie, TexturaDoc } from './document.ts';

/** Adâncimea cea mai mare a unei texturi noi (mm): cel mult atât, și cel mult pasul pe trecere (o singură trecere, ADR 0307 §6). */
export const ADANCIME_TEXTURA = 1;

/** În jos la 0,001 mm, cel puțin 0,001. */
const jos = (x: number): number => Math.max(0.001, Math.floor(x * 1000) / 1000);

/**
 * Valorile unei texturi noi, după diametrul frezei D și adâncimea ei: rândurile la 0°, scobiturile în arc, lungi între 2·D și
 * 4·D, cu suprapunerea cel mult D / 2, adâncimea minimă jumătate din adâncime, toată tăietura înăuntrul desenului.
 */
export function texturaImplicita(diametru: number, adancime: number, samanta: number): TexturaDoc {
  return {
    unghi: 0, lungimeMin: 2 * diametru, lungimeMax: 4 * diametru, suprapunere: jos(diametru / 2), adancimeMin: jos(adancime / 2), samanta,
    forma: 'arc', margine: 'inauntru',
  };
}

/** Distanța implicită dintre rândurile unei texturi noi: 2·D / 3, în jos la 0,001 mm (tăieturile vecine se ating). */
export function pasLateralTextura(diametru: number): number {
  return jos((diametru * 2) / 3);
}

/** Sămânța unei texturi noi, din id-ul piesei (FNV-1a pe 32 de biți): aceeași piesă, aceeași; alta, de regulă alta. */
export function samantaDin(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** „Altă variantă”: sămânța următoare, (1664525·s + 1013904223) mod 2³² (Numerical Recipes); aceeași din aceeași. */
export function samantaUrmatoare(s: number): number {
  return (Math.imul(s >>> 0, 1664525) + 1013904223) >>> 0;
}

/** Operația cu textura schimbată (doar pe o textură care are valorile ei; cheile necunoscute rămân). */
export function cuTextura(o: Operatie, f: (t: TexturaDoc, o: Operatie) => TexturaDoc): Operatie {
  if (o.tip !== 'textura' || !o.textura) return o;
  return { ...o, textura: f(o.textura, o) };
}
