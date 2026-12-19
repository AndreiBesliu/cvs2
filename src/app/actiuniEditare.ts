import type { CheieSimpla } from '../i18n/t.ts';
import { FELURI_ALINIERE, type FelAliniere } from '../geom/aliniere.ts';
import { UNELTE, type Unealta } from './desenCalcul.ts';

/**
 * Acțiunile editării (ADR 0254 §2, felia 28.2↑-2): uneltele, alinierea, oglindirea, înclinarea, offsetul, booleanul,
 * verificarea, Lipire, Grilă și vederea 3D erau doar butoane ale modulului editării; acum sunt acțiuni ale registrului, ca
 * meniurile Clasicului (28.2↑-3) și paleta să le găsească. Lista stă aici, în bucata editării: modulul le dă purtarea
 * (`Editare.tsx`, după id) și publică registrul în carcasă, care îl întreabă doar ca pe celelalte (starea, rularea, paleta).
 * Butoanele de azi rulează prin aceleași acțiuni.
 *
 * Etichetele sunt rânduri de meniu, scurte; tasta (unde e) o dă modulul, din aceeași hartă ca butoanele.
 */
export type DescriereEditare = { readonly id: string; readonly eticheta: CheieSimpla };

export const idUnealta = (u: Unealta): string => `unealta.${u}`;
export const idAliniere = (f: FelAliniere): string => `vectori.aliniaza-${f}`;

export const ACTIUNI_EDITARE: readonly DescriereEditare[] = [
  ...UNELTE.map((u) => ({ id: idUnealta(u), eticheta: `actiune.unealta.${u}` as const })),
  ...FELURI_ALINIERE.map((f) => ({ id: idAliniere(f), eticheta: `actiune.aliniaza.${f}` as const })),
  { id: 'vectori.oglindeste-orizontal', eticheta: 'actiune.oglindeste-orizontal' },
  { id: 'vectori.oglindeste-vertical', eticheta: 'actiune.oglindeste-vertical' },
  { id: 'vectori.inclinare', eticheta: 'actiune.inclinare' },
  { id: 'vectori.offset', eticheta: 'actiune.offset' },
  { id: 'vectori.boolean-uneste', eticheta: 'actiune.boolean-uneste' },
  { id: 'vectori.boolean-scade', eticheta: 'actiune.boolean-scade' },
  { id: 'vectori.boolean-intersecteaza', eticheta: 'actiune.boolean-intersecteaza' },
  { id: 'vectori.verifica', eticheta: 'actiune.verifica-vectorii' },
  { id: 'vedere.lipire', eticheta: 'actiune.lipire' },
  { id: 'vedere.grila', eticheta: 'actiune.grila' },
  { id: 'trasee.vedere-3d', eticheta: 'actiune.vedere-3d' },
];

/** Motivele noi ale acțiunilor editării (în mesajele editării, ca restul textelor lor). */
export const MOTIVE_EDITARE: readonly CheieSimpla[] = ['motiv.aliniere-trei', 'motiv.boolean-doua'];
