/**
 * Ieșirile modului Sculptează (ADR 0381 §5, felia 22.A↑-5), scrise o singură dată: modul le trece pe toate prin aceeași funcție
 * (`iesire`, în `ModSculptura.tsx`), iar proba din browser (`relief.sculptura.iesiri.toate.spec.ts`) le parcurge pe toate, cu o
 * tragere în curs și o tușă la rând: după ieșire, fiecare tușă e fie în document, fie spusă pe ecran, numărată; niciodată tăcere.
 * O ieșire nouă intră aici (compilatorul îi cere atunci politica și declanșatorul din probă).
 *
 * Politicile:
 * - `pune`: tragerea în curs se încheie ca tușă, iar ieșirea așteaptă până se pune tot ce e la rând;
 * - `renunta`: tragerea în curs nu se pune, iar banda o spune (modul rămâne deschis); fără tragere, ca `pune`;
 * - `asteapta`: modul nu iese, doar se oprește; tragerea se încheie ca tușă, iar tușele se pun la întoarcere;
 * - `spune`: nimic nu se mai poate pune; bara de jos spune câte tușe n-au fost puse;
 * - `intreaba`: pagina pleacă; `nesalvat()` socotește tușele nepuse, deci browserul sau fereastra „Proiectele” întreabă întâi,
 *   iar dacă omul pleacă oricum, modul se demontează cu `spune`.
 */
export type PoliticaIesirii = 'pune' | 'renunta' | 'asteapta' | 'spune' | 'intreaba';

export const IESIRI_SCULPTURA = {
  /** Escape: tragerea în curs se renunță (spus pe bandă); fără tragere, ca Gata. */
  escape: 'renunta',
  /** „Gata” pe bandă. */
  gata: 'pune',
  /** „Renunță la tușele de la rând” (după Gata, cât se pun). */
  renunta: 'spune',
  /** Vederea 3D deschisă. */
  vedere3d: 'pune',
  /** Bagheta pornită din panou. */
  bagheta: 'pune',
  /** „Sculptează…” pe alt relief. */
  'alt-relief': 'pune',
  /**
   * Proiectarea acoperită (fereastra Mașina sau Imprimanta) ori un mod al pânzei pornit din afara editării (imaginea de pe foaie,
   * urechile din fereastra exportului): modul e oprit (`inert`), nu iese.
   */
  masina: 'asteapta',
  /** Altă foaie (PageUp, PageDown, lista foilor): relieful nu mai e pe foaia activă. */
  foaie: 'spune',
  /** Relieful scos din desen (Delete, o anulare): nu mai are unde se pune. */
  sterge: 'spune',
  /** Reîncărcarea sau închiderea filei (modul se demontează odată cu pagina). */
  reincarcare: 'intreaba',
  /** Alt proiect, din fereastra „Proiectele” (Deschide, Creează și deschide): fila se reîncarcă pe el. */
  proiect: 'intreaba',
} as const satisfies Readonly<Record<string, PoliticaIesirii>>;

export type IesireSculptura = keyof typeof IESIRI_SCULPTURA;

/** Ieșirile date modului de editare (`pleaca`): cele care nu trec prin banda lui, prin Escape, prin ochiul reliefului sau prin pagină. */
export type PlecareSculptura = 'vedere3d' | 'bagheta' | 'alt-relief' | 'foaie';
