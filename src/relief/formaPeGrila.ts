/**
 * Stratul din formă pe relieful ales (ADR 0325 §1, felia 19.1↑b): contururile alese, de pe foaie, duse în sistemul grilei
 * reliefului, la scara foii. Distanța profilului e cea de pe foaie (ce se taie): un relief mărit uniform de s ori (matricea lui
 * are scara s) are celula pe foaie c · s, deci contururile intră în grilă prin G = s · M⁻¹ · W, iar grila lor are celula c · s.
 * O matrice care nu e similitudine (un relief nu se înclină și nu se scalează neuniform, ADR 0310 §1) se refuză: un arc nu trece
 * exact prin ea. Pur, pe firul principal; workerul primește contururile gata duse.
 */
import type { Contur } from '../geom/conturBaza.ts';
import { inversa } from '../geom/inversa.ts';
import { esteSimilitudine, transformaContur, TOLERANTA_SIMILITUDINE_LUME, type Matrice } from '../geom/matrice.ts';

export type ContururiPeGrila =
  | { readonly ok: true; readonly contururi: readonly Contur[]; readonly scara: number }
  | { readonly ok: false; readonly motiv: 'neuniform' };

/** Contururile de pe foaie `lume`, în sistemul grilei reliefului cu matricea `m` pe foaie, la scara foii (celula grilei × scara). */
export function contururiPeGrila(lume: readonly Contur[], m: Matrice): ContururiPeGrila {
  const inv = esteSimilitudine(m, TOLERANTA_SIMILITUDINE_LUME) ? inversa(m) : null;
  if (!inv) return { ok: false, motiv: 'neuniform' };
  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  const g: Matrice = { a: s * inv.a, b: s * inv.b, c: s * inv.c, d: s * inv.d, e: s * inv.e, f: s * inv.f };
  return { ok: true, contururi: lume.map((c) => transformaContur(c, g)), scara: s };
}
