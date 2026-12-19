/**
 * Clasicul (ADR 0250 §1, ADR 0254; felia 28.2↑-0): bara de meniuri, bara de context, docurile cu file, bara de stare și
 * linia de comandă, pentru cine vine din ArtCAM sau din programele de birou. Nimic copiat de acolo: aceleași acțiuni ale
 * registrului ca în Insule, așezate altfel.
 *
 * Felia 28.2↑-0 pune doar scheletul: locurile Clasicului (`locuri`), cu mărimea lor din `clasic.css`, adus înaintea primei
 * randări, ca nimic să nu se mute când sosește conținutul lor (ADR 0254 §1). Până la feliile următoare, zonele sunt ale
 * Insulelor, iar Clasicul nu se poate alege încă în Aspectul (ADR 0254, întrebarea 5, a: de la 28.2↑-4).
 *
 * Datele stau aici, fără CSS, ca proba unitară să le citească; bucata la cerere (`clasic.ts`) le aduce cu CSS-ul lor.
 */
import { ARANJAMENT_MODERN, type Aranjament } from './aranjament.ts';

/** Meniurile barei Clasicului, în ordinea lor (ADR 0254 §2, felia 28.2↑-3): numele, arătate de la prima randare. */
export const MENIURI_CLASIC = [
  'clasic.meniu.fisier', 'clasic.meniu.editare', 'clasic.meniu.vectori', 'clasic.meniu.trasee', 'clasic.meniu.masina',
  'clasic.meniu.extensii', 'clasic.meniu.ajutor',
] as const;

export const ARANJAMENT_CLASIC: Aranjament = {
  ...ARANJAMENT_MODERN,
  id: 'clasic',
  // Linia de comandă (ADR 0251) își primește locul în 28.3↑, odată cu ea.
  locuri: { meniuri: MENIURI_CLASIC, context: [], stare: [] },
};
