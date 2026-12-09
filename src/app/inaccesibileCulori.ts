/**
 * Codurile și culorile măștii zonelor inaccesibile (ADR 0393 §4), comune vederii 3D și planșei (felia 21.B↑e). Un modul mic,
 * fără nimic din CAM: desenul planșei îl ia fără judecata (care stă în `inaccesibileCalcul.ts`).
 */

/** Culoarea ascunsului de sus (violet); prea îngustul ia roșul pragului pantelor (`CULOARE_PESTE`). */
export const CULOARE_ASCUNS: readonly [number, number, number] = [0.52, 0.32, 0.86];
/** Culoarea a ce nu s-a putut judeca (gri). */
export const CULOARE_NEJUDECAT: readonly [number, number, number] = [0.58, 0.58, 0.6];

/** Codurile măștii (valorile texturii, citite de shader). */
export const MASCA = { nimic: 0, ascuns: 1, ingust: 2, nejudecat: 3 } as const;
