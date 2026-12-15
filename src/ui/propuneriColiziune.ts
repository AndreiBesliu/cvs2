/**
 * Ce ar ajunge, în verdictul coliziunii (ADR 0395 §6, felia 21.D↑a): pe fiecare freză atinsă, fără să schimbe nimic.
 * - **Mandrina și motorul:** pe o bucată, lipsa unei părți e v − (z + h_jos − m), iar h_jos al mandrinei și al motorului crește
 *   exact cu cât iese freza în plus; deci o freză scoasă cu cea mai mare lipsă a celor două, pe toate operațiile ei, nu mai
 *   atinge (pe lemnul din proiect, cu marja).
 * - **Coada:** h_jos e tăișul, deci un tăiș mai lung cu cea mai mare lipsă a cozii nu mai lasă coada să atingă.
 * Valorile se rotunjesc în sus la 0,1 mm, ca să ajungă.
 */

/** Ce citește propunerea dintr-o atingere (forma lui `AtingereSim`, fără import din simulare). */
export type AtingerePropunere = { readonly numar: number; readonly parte: 'coada' | 'mandrina' | 'motorul'; readonly maxima: { readonly lipsa: number } };

/** Pe o freză: cât s-o scoți în plus din mandrină și cât de lung ar trebui tăișul (mm), doar ce trebuie. */
export type PropunereLungime = { readonly numar: number; readonly scoate?: number; readonly tais?: number };

/** Rotunjirea în sus la 0,1 mm; un rest sub 1e-7 mm (zgomotul calculului) nu urcă la zecimea următoare. */
export const zecimeInSus = (x: number): number => Math.ceil(x * 10 - 1e-6) / 10;

/** Câte o propunere pe freză atinsă, în ordinea numerelor T. */
export function propuneriLungime(atingeri: readonly AtingerePropunere[]): PropunereLungime[] {
  const pe = new Map<number, { scoate: number; tais: number }>();
  for (const a of atingeri) {
    const v = pe.get(a.numar) ?? { scoate: 0, tais: 0 };
    if (a.parte === 'coada') v.tais = Math.max(v.tais, a.maxima.lipsa);
    else v.scoate = Math.max(v.scoate, a.maxima.lipsa);
    pe.set(a.numar, v);
  }
  return [...pe.entries()].sort((a, b) => a[0] - b[0]).map(([numar, v]) => ({
    numar,
    ...(v.scoate > 0 ? { scoate: zecimeInSus(v.scoate) } : {}),
    ...(v.tais > 0 ? { tais: zecimeInSus(v.tais) } : {}),
  }));
}
