/**
 * Celelalte insule ale discului unei urechi a golului (ADR 0394, felia 21.C↑l-2, recenzia lui 21.C↑l, constatarea 1). Discul
 * unei urechi trece de peretele golului cu raza lui: pe un perete subțire ajunge dincolo de insula urechii. Pentru cilindru
 * (21.C↑j) și pentru măsură (21.C↑i), insula urechii e inelul care ține golul, ca la urechile de afară (conturul lor cu golurile
 * lui): cel mai dinăuntru contur exterior care cuprinde golul (H), cu golurile lui directe (cele care nu stau într-o insulă
 * dinăuntrul lui H). Celelalte insule sunt tot restul, citit par-impar (`inRegiune`): insulele din goluri (cu golurile lor) și
 * cele de dincolo de H (cu golul altei insule în care stă H, dacă e cazul).
 */
import type { Contur, Punct } from '../geom/contur.ts';
import { inRegiune } from '../geom/distanta.ts';

/** Un contur al feliei: elementul lui (`id`; contururile aceluiași element nu sunt alte insule), latura și conturul în lume. */
export type ConturInsula = { readonly id: string; readonly latura: 'exterior' | 'interior'; readonly c: Contur };

const varf0 = (x: Contur): Punct | undefined => x.varfuri[0]?.p;
/**
 * Geometria exactă a unui contur (vârfurile și segmentele): două profile pe același contur dau aceeași cheie. Ținută pe contur:
 * lucrarea întreabă de fiecare gol cu urechi, iar o piesă cu sute de goluri ar scrie din nou vârfurile tuturor contururilor la
 * fiecare întrebare (recenzia lui 21.C↑l-3, constatarea 3: 144 de goluri, 9,4 s în loc de 0,3 s).
 */
const chei = new WeakMap<Contur, string>();
const cheie = (c: Contur): string => {
  let k = chei.get(c);
  if (k === undefined) { k = JSON.stringify(c.varfuri); chei.set(c, k); }
  return k;
};

/**
 * Câte un contur pe element și geometrie (recenzia lui 21.C↑l-2, constatarea 1): mai multe profile pe același contur dau mai multe
 * tăieturi cu același contur, iar o listă citită par-impar care îl numără de două ori își întoarce regiunea.
 */
export function faraDubluri<T extends { readonly id: string; readonly c: Contur }>(l: readonly T[]): T[] {
  const vazute = new Map<string, Set<string>>();
  return l.filter((x) => {
    const k = cheie(x.c);
    let ale = vazute.get(x.id);
    if (ale === undefined) { ale = new Set(); vazute.set(x.id, ale); }
    if (ale.has(k)) return false;
    ale.add(k);
    return true;
  });
}
/** Vârful 0 al lui `x` e în regiunea lui `y`? (Contururile feliei nu se taie, deci un vârf spune unde e tot conturul.) */
const inauntru = (x: Contur, y: Contur): boolean => { const q = varf0(x); return q !== undefined && inRegiune(q, [y]); };

/**
 * Celelalte insule ale discului unei urechi a golului `gol` (al elementului `idGol`), din contururile feliei, fiecare o dată
 * (`faraDubluri`): toate, afară de cele ale elementului golului, de inelul H (toate contururile elementului lui) și de golurile
 * directe ale lui H. Fără H (un gol pe care nu-l cuprinde niciun contur exterior), doar contururile din gol.
 */
export function insuleDinAfaraInelului(contururiCuDubluri: readonly ConturInsula[], idGol: string, gol: Contur): Contur[] {
  const contururi = faraDubluri(contururiCuDubluri), cheieGol = cheie(gol);
  const ext = contururi.filter((x) => x.latura === 'exterior');
  // Un profil exterior pus chiar pe gol (același contur) nu e inelul: vârful 0 al conturului poate ieși „înăuntrul” lui însuși
  // (recenzia lui 21.C↑l-2, constatarea 2). O insulă din gol nu poate cuprinde vârful golului.
  const tin = ext.filter((x) => cheie(x.c) !== cheieGol && inauntru(gol, x.c));
  const H = tin.find((x) => !tin.some((y) => y.id !== x.id && inauntru(y.c, x.c)));
  if (!H) return contururi.filter((x) => x.id !== idGol && inauntru(x.c, gol)).map((x) => x.c);
  const golDirect = (x: ConturInsula): boolean => x.latura === 'interior' && inauntru(x.c, H.c)
    && !ext.some((e) => e.id !== H.id && inauntru(e.c, H.c) && inauntru(x.c, e.c));
  return contururi.filter((x) => x.id !== idGol && x.id !== H.id && !golDirect(x)).map((x) => x.c);
}
