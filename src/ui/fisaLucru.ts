/**
 * Fișa de lucru (ADR 0293, felia 28.8↑u): pagina de lipit lângă mașină, după export. Rândurile vin din rezumatul jobului
 * exportat (`RezumatJob`, socotit pe octeții programului): frezele în ordinea montării, operațiile în ordinea în care începe
 * tăierea lor, fiecare cu timpul ei; numele, freza și adâncimea tăiată ale unei operații le dă fereastra, după cheie. Pur, fără
 * React: componenta tipăririi (`FisaLucruTipar.tsx`) doar le scrie. Cu „Toate foile”, câte o pagină pe foaia din arhivă
 * (`paginiFisa`, ADR 0293 2b, felia 28.8↑y), fiecare cu rezumatul ei; după pagina unei foi, câte o pagină pe dopul unei
 * incrustații de pe ea (`paginiDopuri`, felia 28.8↑z), cu semifabricatul, fișierele și frezele lui.
 */
import type { Cutie, RezumatJob } from './actiuniExportTipuri.ts';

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

/**
 * O pagină a fișei: o foaie (cu cele identice ei, tăiate cu același program) sau, fără „Toate foile”, foaia activă. `fisa` e
 * null când timpul foii n-a putut fi socotit (`motiv`): pagina rămâne, cu foaia și fișierele, fără tabele.
 */
export type PaginaFisa = {
  /** Id-ul foii, pentru desenul ei; lipsă: foaia exportată singură. */
  readonly idFoaie?: string;
  readonly numeFoaie?: string;
  readonly identice: readonly string[];
  /** Arhiva din care vin fișierele paginii („Toate foile”). */
  readonly arhiva?: string;
  readonly fisiere: readonly { readonly nume: string; readonly amprenta: string }[];
  readonly fisa: FisaLucru | null;
  readonly motiv?: string;
  /**
   * O pagină de dop (felia 28.8↑z): numărul lui (de la 1, pe foaie, ca fișierul lui), incrustația pentru care e (numele
   * rândului ei) și semifabricatul. Fără ea, pagina e a unei foi.
   */
  readonly dop?: { readonly numar: number; readonly pentru: string; readonly semifabricat: SemifabricatFisa };
  /** Unde ajunge freza pe pagina asta (ADR 0297, S2): ca operatorul să-și verifice prinderea și clemele. */
  readonly cutie?: Cutie;
};

/** Semifabricatul unui dop: lățimea, înălțimea și grosimea cea mai mică (exactă: placa decupată prin, cu punți). */
export type SemifabricatFisa = { readonly latime: number; readonly inaltime: number; readonly grosimeMinima: number; readonly exacta?: true };

/** Un dop, cum îl dă exportul: semifabricatul, rezumatul programului lui și fișierele lui, fiecare cu amprenta. */
export type DopPentruFisa = {
  readonly semifabricat: SemifabricatFisa; readonly rezumat?: RezumatJob;
  readonly fisiere: readonly { readonly nume: string; readonly sha256: string }[];
  readonly cutie?: Cutie;
};

/**
 * Câte o pagină pe dop, în ordinea lor: semifabricatul, fișierele, frezele și timpul programului lui. Dopul e tot al operației
 * incrustației (rezumatul lui are o singură operație, a rândului ei), deci tabelul operațiilor ar repeta freza locașului: pagina
 * dopului îl lasă afară și spune incrustația în `pentru`.
 */
export function paginiDopuri(i: {
  readonly operatii: ReadonlyMap<string, DateOperatieFisa>;
  readonly dopuri: readonly DopPentruFisa[];
  readonly numeFoaie?: string; readonly arhiva?: string;
}): PaginaFisa[] {
  return i.dopuri.map((d, k) => {
    const r = d.rezumat;
    const cheie = r?.ok ? r.peOperatie[0]?.operatie : undefined;
    const pentru = (cheie === undefined ? undefined : i.operatii.get(cheie)?.nume) ?? cheie ?? '—';
    const fisiere = d.fisiere.map((f) => ({ nume: f.nume, amprenta: f.sha256.slice(0, AMPRENTA_FISA) }));
    return {
      ...(i.numeFoaie === undefined ? {} : { numeFoaie: i.numeFoaie }), identice: [],
      ...(i.arhiva === undefined ? {} : { arhiva: i.arhiva }), fisiere,
      dop: { numar: k + 1, pentru, semifabricat: d.semifabricat }, ...(d.cutie ? { cutie: d.cutie } : {}),
      ...(r?.ok ? { fisa: { ...fisaLucru({ rezumat: r, operatii: i.operatii, fisiere: [] }), operatii: [] } } : { fisa: null, ...(r ? { motiv: r.motiv } : {}) }),
    };
  });
}

/** O foaie din arhivă, cum o dă rezultatul exportului (`FoaieExportata`); id-ul și amprentele, când le are. */
export type FoaiePentruFisa = {
  readonly id?: string; readonly nume: string; readonly identice: readonly string[]; readonly fisiere: readonly string[];
  readonly amprente?: readonly string[]; readonly rezumat?: RezumatJob;
  /** Dopurile foii, cu fișierele lor din arhivă (și printre `fisiere`) și amprentele lor. */
  readonly dopuri?: readonly {
    readonly semifabricat: SemifabricatFisa; readonly rezumat?: RezumatJob; readonly fisiere: readonly string[]; readonly amprente?: readonly string[];
    readonly cutie?: Cutie;
  }[];
  readonly cutie?: Cutie;
};

/**
 * Câte o pagină pe foaia din arhivă, în ordinea ei: frezele, operațiile și timpii rezumatului ei, fișierele ei cu amprentele
 * lor; după ea, paginile dopurilor ei, cu fișierele lor (care nu mai stau pe pagina foii).
 */
export function paginiFisa(i: {
  readonly operatii: ReadonlyMap<string, DateOperatieFisa>;
  readonly foi: { readonly arhiva: string; readonly foi: readonly FoaiePentruFisa[] };
}): PaginaFisa[] {
  return i.foi.foi.flatMap((f) => {
    const aleDopurilor = new Set((f.dopuri ?? []).flatMap((d) => d.fisiere));
    const fisiere = f.fisiere.flatMap((nume, k) => (aleDopurilor.has(nume) ? [] : [{ nume, amprenta: (f.amprente?.[k] ?? '').slice(0, AMPRENTA_FISA) }]));
    const r = f.rezumat;
    const foaia: PaginaFisa = {
      ...(f.id === undefined ? {} : { idFoaie: f.id }),
      numeFoaie: f.nume, identice: f.identice, arhiva: i.foi.arhiva, fisiere, ...(f.cutie ? { cutie: f.cutie } : {}),
      ...(r?.ok ? { fisa: fisaLucru({ rezumat: r, operatii: i.operatii, fisiere: [] }) } : { fisa: null, ...(r ? { motiv: r.motiv } : {}) }),
    };
    const dopuri = paginiDopuri({
      operatii: i.operatii, numeFoaie: f.nume, arhiva: i.foi.arhiva,
      dopuri: (f.dopuri ?? []).map((d) => ({
        semifabricat: d.semifabricat, ...(d.rezumat ? { rezumat: d.rezumat } : {}), ...(d.cutie ? { cutie: d.cutie } : {}),
        fisiere: d.fisiere.map((nume, k) => ({ nume, sha256: d.amprente?.[k] ?? '' })),
      })),
    });
    return [foaia, ...dopuri];
  });
}
