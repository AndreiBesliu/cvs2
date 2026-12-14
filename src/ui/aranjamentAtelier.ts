/**
 * Atelierul (ADR 0250 §1, felia 28.1↑c): pentru tabletă și pentru ecranul de lângă mașină. Aceleași acțiuni, cipuri,
 * panouri și ferestre ca Insulele (`ARANJAMENT_MODERN`), așezate altfel:
 * - uneltele de desen în coloana lor, din stânga, cu numele la vedere (zona `unelte`; pe telefon, un rând jos);
 * - bara de sus cu numele la vedere: Anulează și Reface; „Importă” și „Exportă” (ADR 0294), al doilea plin;
 * - panourile împreună, în dreapta (proprietățile întâi), ca stânga să rămână a uneltelor;
 * - pe planșă (felia 28.1↑e, tabla „Navigarea” a schițelor): Lipire și Grilă cu numele, în colțul de sus, din stânga; zoomul
 *   mare (+, −, „Arată toată foaia”), în colțul de jos, din dreapta. „Arată toată foaia” trece de jos acolo.
 *
 * Datele stau aici, fără CSS, ca proba unitară să le citească; bucata la cerere (`atelier.ts`) le aduce cu CSS-ul lor.
 */
import { ARANJAMENT_MODERN, type Aranjament } from './aranjament.ts';

export const ARANJAMENT_ATELIER: Aranjament = {
  id: 'atelier',
  zone: {
    meniu: ARANJAMENT_MODERN.zone.meniu,
    sus: [
      { id: 'istoric', intrari: [{ actiune: 'istoric.anuleaza', aspect: 'eticheta' }, { actiune: 'istoric.reface', aspect: 'eticheta' }] },
      { id: 'fisier', intrari: [{ actiune: 'import.svg', aspect: 'eticheta' }, { actiune: 'export.gcode', aspect: 'principal' }] },
    ],
    unelte: [{ id: 'forme', intrari: [{ control: 'unelte' }] }],
    selectie: ARANJAMENT_MODERN.zone.selectie,
    jos: ARANJAMENT_MODERN.zone.jos.map((g) => ({ ...g, intrari: g.intrari.filter((x) => !('actiune' in x && x.actiune === 'vedere.potriveste')) })),
    panza: [
      // Lipire și Grilă stau sus, în stânga, unde ar sta începutul riglei de sus: foaia potrivită le ocolește (felia 28.1↑f).
      { id: 'ajutoare', intrari: [{ control: 'ajutoare' }], ocolit: true },
      { id: 'zoom', intrari: [{ actiune: 'vedere.mareste' }, { actiune: 'vedere.micsoreaza' }, { actiune: 'vedere.potriveste', aspect: 'principal' }] },
    ],
  },
  docuri: { stanga: [], dreapta: ['proprietati', 'lista'] },
  ferestre: ARANJAMENT_MODERN.ferestre,
  // Tăierea din butoane mari (felia 28.1↑d, planșa „C · Întunecat”): rolul, − / + la adâncime și pas, cartela frezei,
  // „Trimite la mașină”.
  taierea: 'butoane',
  // F6 (felia 28.1↑g): uneltele după bara de sus, Lipire, Grilă și zoomul după desen; panourile din dreapta, în ordinea lor.
  regiuni: ['meniu', 'fereastra', 'sus', 'extensie', 'unelte', 'desen', 'panza', 'selectie', 'dreapta', 'stanga', 'jos'],
};
