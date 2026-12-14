/**
 * Densitățile materialelor foii (ADR 0325 §7, răspunsul 5a al owner-ului, felia 19.1↑j), pentru greutatea unui relief: o listă
 * cu valori obișnuite, potrivită cu eticheta de material a foii după cuvinte (ca seturile frezelor, ADR 0305 §2), și densitatea
 * scrisă de mână când numele nu e în listă. Valorile sunt ale lemnului uscat la aer (în jur de 12 % umiditate); o placă anume
 * poate diferi cu ±15 %, deci greutatea e o estimare pentru ofertă, nu o cântărire.
 */
import { cuvinteMaterial } from './freza.ts';

export type MaterialDensitate = 'mdf' | 'pal' | 'pin' | 'molid' | 'tei' | 'fag' | 'stejar' | 'nuc' | 'plexi';

/** Lista, în ordinea din ADR 0325 §7; `nume` sunt cuvintele recunoscute în eticheta foii (în română și în engleză). */
export const DENSITATI: readonly { readonly id: MaterialDensitate; readonly kgM3: number; readonly nume: readonly string[] }[] = [
  { id: 'mdf', kgM3: 750, nume: ['MDF'] },
  { id: 'pal', kgM3: 650, nume: ['PAL', 'aglomerat', 'particleboard', 'chipboard'] },
  { id: 'pin', kgM3: 520, nume: ['pin', 'pine'] },
  { id: 'molid', kgM3: 450, nume: ['molid', 'brad', 'spruce'] },
  { id: 'tei', kgM3: 530, nume: ['tei', 'lime', 'linden', 'basswood'] },
  { id: 'fag', kgM3: 720, nume: ['fag', 'beech'] },
  { id: 'stejar', kgM3: 700, nume: ['stejar', 'oak'] },
  { id: 'nuc', kgM3: 650, nume: ['nuc', 'walnut'] },
  { id: 'plexi', kgM3: 1190, nume: ['plexi', 'plexiglas', 'plexiglass', 'acrilic', 'acrylic', 'PMMA'] },
];

/** O densitate scrisă de mână e bună: un număr strict pozitiv, cel mult 25 000 kg/m³. */
export const DENSITATE_MAXIMA = 25000;
export function densitateBuna(kgM3: number): boolean {
  return Number.isFinite(kgM3) && kgM3 > 0 && kgM3 <= DENSITATE_MAXIMA;
}

/**
 * Densitatea pentru eticheta de material a foii: primul material din listă al cărui nume e printre cuvintele etichetei (fără
 * majuscule și diacritice). Null fără etichetă sau fără potrivire.
 */
export function densitateDinMaterial(eticheta: string | null): { readonly id: MaterialDensitate; readonly kgM3: number } | null {
  if (eticheta === null) return null;
  const cuvinte = new Set(cuvinteMaterial(eticheta));
  if (cuvinte.size === 0) return null;
  for (const d of DENSITATI) {
    if (d.nume.some((x) => cuvinteMaterial(x).every((c) => cuvinte.has(c)))) return { id: d.id, kgM3: d.kgM3 };
  }
  return null;
}

/** Greutatea în grame a unui volum în mm³, la densitatea în kg/m³ (1 mm³ = 10⁻⁹ m³). */
export function greutateGrame(volumMm3: number, kgM3: number): number {
  return (volumMm3 * kgM3) / 1e6;
}
