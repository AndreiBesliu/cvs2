/**
 * Peretele unei teșiri, schimbat din panou (ADR 0306 §3, felia 16.B↑d-3), pur: felul secțiunii (V-ul cu unghiul lui, sfertul de
 * cerc convex sau concav cu raza lui) și valorile lui. Linia frântă (`puncte`) vine din document și rămâne cât nu se alege alt
 * fel. O operație care nu e teșire rămâne neschimbată.
 */
import type { Operatie, SectiuneTesireDoc } from './document.ts';

/** Felurile peretelui din panou: V-ul, rotunjit (convex) și scobit (concav); linia frântă doar se arată. */
export type FelPerete = 'v' | 'convex' | 'concav' | 'puncte';

/** Felul peretelui unei secțiuni. */
export function felPerete(s: SectiuneTesireDoc): FelPerete {
  return s.fel === 'rotund' ? s.spre : s.fel;
}

/** Unghiul implicit al unui perete în V nou: 90° (peretele la 45°). */
export const UNGHI_PERETE_IMPLICIT = 90;

/**
 * Secțiunea cu felul nou: la V, unghiul de dinainte (dacă era V) sau 90°; la rotunjit și scobit, raza de dinainte (dacă era un
 * sfert de cerc), altfel adâncimea teșirii (sfertul acoperă tot peretele). Aceeași secțiune, dacă felul nu se schimbă.
 */
export function sectiuneCuFel(s: SectiuneTesireDoc, fel: Exclude<FelPerete, 'puncte'>, adancime: number): SectiuneTesireDoc {
  if (felPerete(s) === fel) return s;
  if (fel === 'v') return { fel: 'v', unghi: UNGHI_PERETE_IMPLICIT };
  return { fel: 'rotund', raza: s.fel === 'rotund' ? s.raza : adancime, spre: fel };
}

/** Operația cu secțiunea schimbată (doar pe o teșire). */
export function cuSectiune(o: Operatie, f: (s: SectiuneTesireDoc, o: Operatie) => SectiuneTesireDoc): Operatie {
  if (o.tip !== 'tesire' || !o.tesire) return o;
  return { ...o, tesire: { ...o.tesire, sectiune: f(o.tesire.sectiune, o) } };
}
