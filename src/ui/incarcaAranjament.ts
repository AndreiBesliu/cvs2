/**
 * Aranjamentele pe care le are build-ul (ADR 0250) și încărcarea lor. Insulele stau în pornire; celelalte vin ca bucăți la
 * cerere, cu CSS-ul lor: înaintea primei randări când sunt alese (`main.tsx`), sau pe loc, din fereastra Aspectul. Fiecare
 * felie 28.x adaugă aici un aranjament; o alegere ținută a unuia care lipsește dă Insule (`alegereAranjament.ts`).
 *
 * Încărcarea stă separat de `aranjament.ts`, ca bucata unui aranjament (care importă tipul și Insulele de acolo) să nu
 * închidă un ciclu cu cine o cere.
 */
import { IDURI_ARANJAMENT, type IdAranjament } from './alegereAranjament.ts';
import { ARANJAMENT_MODERN, type Aranjament } from './aranjament.ts';

const INCARCA: { readonly [I in IdAranjament]?: () => Promise<Aranjament> } = {
  modern: () => Promise.resolve(ARANJAMENT_MODERN),
  atelier: () => import('./atelier.ts').then((m) => m.ARANJAMENT_ATELIER),
  clasic: () => import('./clasic.ts').then((m) => m.ARANJAMENT_CLASIC),
};

/** Aranjamentele pe care build-ul le are: o alegere ținută a unuia dintre ele se încarcă la pornire. */
export const ARANJAMENTE_DISPONIBILE: readonly IdAranjament[] = IDURI_ARANJAMENT.filter((i) => INCARCA[i] !== undefined);

/**
 * Cele pe care le oferă fereastra Aspectul: toate cele din build. Clasicul se oferă cu meniurile și bara de stare, fără să
 * aștepte docurile cu file (răspunsul owner-ului din 20.12, „Oferă-l acum”; ADR 0254, „Implementarea (28.2↑-23)”).
 */
export const ARANJAMENTE_OFERITE: readonly IdAranjament[] = ARANJAMENTE_DISPONIBILE;

/** Aranjamentul `id`, cu bucata lui adusă; respins pentru unul pe care build-ul nu-l are sau când bucata nu vine. */
export function incarcaAranjament(id: IdAranjament): Promise<Aranjament> {
  const f = INCARCA[id];
  return f ? f() : Promise.reject(new Error(`aranjamentul „${id}” nu e în build`));
}
