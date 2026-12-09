/**
 * Cheia compusului unui relief (felia 21.B↑d), într-un modul mic, fără nimic din CAM: desenul planșei o ia pentru semnul
 * locurilor (felia 21.B↑e-2), fără judecata din `inaccesibileCalcul.ts`.
 */
import type { FormaRelief } from '../model/document.ts';

/**
 * Cheia compusului unui relief: grila, celula și straturile vizibile (modul și harta), de jos în sus; nu numele și nu straturile
 * ascunse (nu ating compusul).
 */
export function cheieRelief(f: FormaRelief): string {
  return `relief:${JSON.stringify([f.nx, f.ny, f.celula, f.straturi.flatMap((x) => (x.vizibil ? [[x.mod, x.dale]] : []))])}`;
}
