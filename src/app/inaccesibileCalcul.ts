/**
 * Zonele inaccesibile ale unui model 3D în vederea 3D (ADR 0393 §4, felia 21.B↑c), partea pură: masca texturii modelului (ce
 * culoare primește fiecare texel), numerele de pe bandă și frezele finisărilor modelului.
 *
 * - **Masca** are mărimea texturii modelului (w × h, factorul k peste câmpul nx × ny, ca `texturaCampModel`): un texel e
 *   **ascuns** dacă vreo celulă a blocului lui are aer peste prag, altfel **prea îngust** dacă vreo celulă are restul peste prag,
 *   altfel **nejudecat** dacă vreo celulă e nejudecată; altfel nimic. Pragurile sunt pe foaie, deci împărțite la scara s.
 * - **Restul** e pe grila de lucru (factorul q peste câmp): celula (i, j) a câmpului ia restul celulei (⌊i/q⌋, ⌊j/q⌋).
 * - **Frezele**: ale finisărilor elementului pe foaie (fiecare o dată), în mm ai modelului (raza / s), fără forma `profil` (nu e o
 *   freză a finisării).
 */
import type { Document } from '../model/document.ts';
import { finisariFoaie } from '../model/finisare.ts';
import { frezaFinisareDin, type FrezaFinisare } from '../cam/reliefFinisare.ts';
import { PRAG_NEAJUNS } from '../cam/neajuns.ts';
import { NEJUDECAT, PRAG_ASCUNS } from '../model3d/ascunse.ts';

/** Culoarea ascunsului de sus (violet); prea îngustul ia roșul pragului pantelor (`CULOARE_PESTE`). */
export const CULOARE_ASCUNS: readonly [number, number, number] = [0.52, 0.32, 0.86];
/** Culoarea a ce nu s-a putut judeca (gri). */
export const CULOARE_NEJUDECAT: readonly [number, number, number] = [0.58, 0.58, 0.6];

/** Codurile măștii (valorile texturii, citite de shader). */
export const MASCA = { nimic: 0, ascuns: 1, ingust: 2, nejudecat: 3 } as const;

/** Restul pe grila de lucru: `v[j · nx + i]`, cu factorul q peste câmpul modelului. */
export type RestLucru = { readonly v: ArrayLike<number>; readonly nx: number; readonly ny: number; readonly q: number };

/** O freză a finisării, cum o spune banda: numărul T, diametrul și forma (pe foaie). */
export type FrezaVazuta = { readonly numar: number; readonly diametru: number; readonly forma: FrezaFinisare['fel'] };

/**
 * Frezele finisărilor elementului (piesa, nod) de pe foaia `indexFoaie`, fiecare o dată: cele pentru calcul, în mm ai modelului
 * (raza / s), și cele pentru bandă, pe foaie.
 */
export function frezeInaccesibil(doc: Document, piesa: string, nod: string, s: number, indexFoaie = 0): { readonly freze: FrezaFinisare[]; readonly vazute: FrezaVazuta[] } {
  const freze: FrezaFinisare[] = [], vazute: FrezaVazuta[] = [], vazut = new Set<string>();
  for (const f of finisariFoaie(doc, indexFoaie)) {
    if (f.piesa !== piesa || !f.reliefuri.some((r) => r.nod === nod) || f.operatie.scula.forma?.tip === 'profil') continue;
    const fr = frezaFinisareDin(f.operatie.scula), cheie = JSON.stringify(fr);
    if (vazut.has(cheie)) continue;
    vazut.add(cheie);
    const pe = s > 0 ? s : 1;
    freze.push(fr.fel === 'toroidala' ? { ...fr, raza: fr.raza / pe, colt: fr.colt / pe }
      : fr.fel === 'v' ? { ...fr, raza: fr.raza / pe, varf: fr.varf / pe } : { ...fr, raza: fr.raza / pe });
    vazute.push({ numar: f.operatie.scula.numar, diametru: f.operatie.scula.diametru, forma: fr.fel });
  }
  return { freze, vazute };
}

/** Restul celulei (i, j) a câmpului, din grila de lucru (0 fără rest). */
function restCelula(rest: RestLucru | null, i: number, j: number): number {
  if (!rest) return 0;
  const a = Math.floor(i / rest.q), b = Math.floor(j / rest.q);
  return a < rest.nx && b < rest.ny ? rest.v[b * rest.nx + a]! : 0;
}

/**
 * Masca texturii (w = ⌈nx / k⌉, h = ⌈ny / k⌉), cu codurile `MASCA`, din aerul pe celulă (`aer`, NaN fără rețea, `NEJUDECAT`) și
 * restul pe grila de lucru; s, scara elementului (pragurile sunt pe foaie).
 */
export function mascaInaccesibil(nx: number, ny: number, k: number, aer: ArrayLike<number> | null, rest: RestLucru | null, s = 1): Float32Array {
  const w = Math.ceil(nx / k), h = Math.ceil(ny / k), m = new Float32Array(w * h);
  const pragA = PRAG_ASCUNS / s, pragR = PRAG_NEAJUNS / s;
  for (let j = 0; j < ny; j++) {
    const rand = Math.floor(j / k) * w;
    for (let i = 0; i < nx; i++) {
      const t = rand + Math.floor(i / k), a = aer ? aer[j * nx + i]! : NaN;
      const cod = a > pragA ? MASCA.ascuns : restCelula(rest, i, j) > pragR ? MASCA.ingust : a === NEJUDECAT ? MASCA.nejudecat : MASCA.nimic;
      const vechi = m[t]!;
      // Prioritatea: ascuns, apoi îngust, apoi nejudecat.
      if (cod !== MASCA.nimic && (vechi === MASCA.nimic || rang(cod) < rang(vechi))) m[t] = cod;
    }
  }
  return m;
}

const rang = (cod: number): number => (cod === MASCA.ascuns ? 0 : cod === MASCA.ingust ? 1 : 2);

/** Numerele de pe bandă, pe foaie: aria ascunsă (mm²), volumul ascuns (mm³), aria prea îngustă și aria nejudecată (mm²). */
export type NumereInaccesibil = { readonly ariaAscunsa: number; readonly volumAscuns: number; readonly ariaIngusta: number; readonly ariaNejudecata: number };

/** Numerele câmpului nx × ny (celula c, scara s), din aer și din rest. */
export function numereInaccesibil(nx: number, ny: number, c: number, aer: ArrayLike<number> | null, rest: RestLucru | null, s = 1): NumereInaccesibil {
  const pragA = PRAG_ASCUNS / s, pragR = PRAG_NEAJUNS / s;
  let na = 0, vol = 0, ni = 0, nn = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = aer ? aer[j * nx + i]! : NaN;
      if (a > pragA) { na++; vol += a; }
      if (a === NEJUDECAT) nn++;
      if (restCelula(rest, i, j) > pragR) ni++;
    }
  }
  const arie = c * c * s * s;
  return { ariaAscunsa: na * arie, volumAscuns: vol * arie * s, ariaIngusta: ni * arie, ariaNejudecata: nn * arie };
}
