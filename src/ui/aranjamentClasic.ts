/**
 * Clasicul (ADR 0250 §1, ADR 0254; felia 28.2↑-0): bara de meniuri, bara de context, docurile cu file, bara de stare și
 * linia de comandă, pentru cine vine din ArtCAM sau din programele de birou. Nimic copiat de acolo: aceleași acțiuni ale
 * registrului ca în Insule, așezate altfel.
 *
 * Felia 28.2↑-0 pune scheletul: locurile Clasicului (`locuri`), cu mărimea lor din `clasic.css`, adus înaintea primei randări,
 * ca nimic să nu se mute când sosește conținutul lor (ADR 0254 §1). Din 28.2↑-4, bara de stare are Lipire, Grilă, Ghidaje
 * (cu numele) și pasul grilei, traseul cu timpul jobului, cursorul și zoomul ca listă. Aspectul nu-l oferă încă (28.2↑-21,
 * întrebare la owner). Pe telefon e Insulele (`telefon`). Celelalte zone rămân ale Insulelor până la feliile lor.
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
  zone: {
    ...ARANJAMENT_MODERN.zone,
    // Bara de jos păstrează starea aplicației (foaia, selecția, proiectul, versiunea nouă) și jurnalul; vederea trece în
    // bara de stare (felia 28.2↑-4).
    jos: [
      { id: 'stare', intrari: [{ cip: 'foaia' }, { cip: 'selectie' }, { cip: 'avertisment' }, { cip: 'proiect' }, { cip: 'config' }, { cip: 'actualizare' }] },
      { id: 'jurnal', intrari: [{ cip: 'jurnal' }] },
    ],
  },
  // Linia de comandă (ADR 0251) își primește locul în 28.3↑, odată cu ea.
  // Filele foilor stau sub pânză, ca foile unui tabel (felia 28.2↑-15); le pune bucata barei de meniuri.
  locuri: { meniuri: MENIURI_CLASIC, context: [], foi: [], stare: [] },
  // „Arată traseul” rămâne în bara de stare, nu în extensia barei, ca la Insule (felia 28.2↑-39).
  extensie: [],
  // Lipire, Grilă, Ghidaje și pasul grilei le pune modulul editării în locul `ajutoare`; zoomul ca listă, bucata barei de
  // meniuri, peste cipul zoomului (felia 28.2↑-4).
  stare: [
    { id: 'ajutoare', intrari: [{ control: 'ajutoare' }] },
    { id: 'vedere', intrari: [{ cip: 'traseu' }, { cip: 'cursor' }, { cip: 'zoom' }, { actiune: 'vedere.toate-foile' }, { actiune: 'vedere.traseu' }] },
  ],
  // Pe telefon, Clasicul e Insulele (ADR 0250 §7, felia 28.2↑-21): zonele lor, fără locuri ascunse; id-ul rămâne al Clasicului.
  telefon: { ...ARANJAMENT_MODERN, id: 'clasic' },
};
