/**
 * Pragul „prin foaie” al găurilor (ADR 0133, precizarea din 02.01; felia 28.9↑g-8): o tăietură trece prin foaie când postul o
 * scrie cel puțin cât grosimea, la rotunjirea lui în mm (3 zecimale, `numar`): de la grosime − 0,0005 în sus. Același prag îl
 * citesc ordinea pieselor din găuri (`pieseInGauri.ts`) și riscul găurii din fereastra exportului; oracolul (`gauri.ts`) îl are
 * scris din ADR. În inch (5 zecimale), o adâncime până la 0,5 µm sub grosime se scrie cu o unitate mai puțin, dar lasă mai puțin
 * de o fibră: pragul rămâne cel din mm, de partea sigură (piesa din gaură se taie întâi).
 */
export const PRAG_PRIN_FOAIE = 5e-4;

/** Adâncimea `adancime` trece prin foaia de grosime `grosime` (la rotunjirea postului, `PRAG_PRIN_FOAIE`). */
export const prinFoaie = (adancime: number, grosime: number): boolean => adancime >= grosime - PRAG_PRIN_FOAIE;
