/**
 * Fișa de lucru (ADR 0293, felia 28.8↑u): pagina de lipit lângă mașină, după export. Rândurile vin din rezumatul jobului
 * exportat (`RezumatJob`, socotit pe octeții programului): frezele în ordinea montării, operațiile în ordinea în care începe
 * tăierea lor, fiecare cu timpul ei; numele, freza și adâncimea tăiată ale unei operații le dă fereastra, după cheie. Pur, fără
 * React: componenta tipăririi (`FisaLucruTipar.tsx`) doar le scrie.
 */
import type { RezumatJob } from './actiuniExportTipuri.ts';

/** Câte caractere din amprenta SHA-256 a unui fișier scrie fișa: destule ca omul să-l recunoască în mașină. */
export const AMPRENTA_FISA = 12;

/** Ce spune fereastra despre o operație: numele, freza („T1 Ø6”) și adâncimea pe care o taie lucrarea (null fără una bună). */
export type DateOperatieFisa = { readonly nume: string; readonly freza: string; readonly adancime: number | null };

export type IntrareFisa = {
  readonly rezumat: Extract<RezumatJob, { readonly ok: true }>;
  /** Pe cheia rândului (`<piesă>/<operație>`). */
  readonly operatii: ReadonlyMap<string, DateOperatieFisa>;
  readonly fisiere: readonly { readonly nume: string; readonly sha256: string }[];
};

export type FisaLucru = {
  /** În ordinea montării; `nr` de la 1. */
  readonly scule: readonly { readonly nr: number; readonly numar: number; readonly nume: string; readonly diametru: number; readonly secunde: number }[];
  /** În ordinea tăierii; `nr` de la 1. */
  readonly operatii: readonly {
    readonly nr: number; readonly cheie: string; readonly nume: string; readonly freza: string; readonly adancime: number | null; readonly secunde: number;
  }[];
  /** Pornirea și finalul (Z sigur, axul, retragerea), care nu țin de nicio operație. */
  readonly restul: number;
  readonly total: number;
  /** Opririle pentru schimbarea frezei: timpul lor (al omului) nu e în total. */
  readonly opriri: number;
  readonly fisiere: readonly { readonly nume: string; readonly amprenta: string }[];
};

export function fisaLucru(i: IntrareFisa): FisaLucru {
  const r = i.rezumat;
  return {
    scule: r.peScula.map((s, k) => ({ nr: k + 1, numar: s.numar, nume: s.nume, diametru: s.diametru, secunde: s.secunde })),
    operatii: r.peOperatie.map((p, k) => {
      const d = i.operatii.get(p.operatie);
      return { nr: k + 1, cheie: p.operatie, nume: d?.nume ?? p.operatie, freza: d?.freza ?? '—', adancime: d?.adancime ?? null, secunde: p.secunde };
    }),
    restul: r.restul.secunde,
    total: r.total.secunde,
    opriri: r.opriri,
    fisiere: i.fisiere.map((f) => ({ nume: f.nume, amprenta: f.sha256.slice(0, AMPRENTA_FISA) })),
  };
}
