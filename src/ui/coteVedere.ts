/**
 * Cotele văzute în afara uneltei (ADR 0330 §5, felia 10.4↑a-4): un depozit mic, fără model, prin care unealta Cote (o bucată
 * la cerere) spune panoului de proprietăți și listei ce cotă e aleasă și ce rânduri are foaia, iar lista îi cere unealta cu o
 * cotă aleasă. Tot aici, foile cu cotele ascunse de ochiul listei, ținute în browser (`cncvs2.cote-ascunse`). Nu importă nimic
 * din model: panoul și lista îl pot citi fără să tragă codul cotelor în bucata lor.
 */
import { useSyncExternalStore } from 'react';
import type { RezultatActiune } from './actiuni.ts';

/** Un rând al listei: cota, felul, cifra ei (cum e desenată) și dacă e dezlegată. */
export type RandCota = { readonly id: string; readonly fel: string; readonly cifra: string; readonly dezlegata: boolean };

/** Ce arată panoul pentru cota aleasă: felul, valoarea exactă (mm sau grade), cifra, textul, legătura și distanța liniei. */
export type CotaPanou = {
  readonly foaie: string;
  readonly id: string;
  readonly fel: string;
  readonly valoare: number | null;
  readonly cifra: string;
  /** Textul scris de om (cu `<>` pentru valoare), sau gol: doar cifra. */
  readonly text: string;
  readonly stare: 'libera' | 'legata' | 'dezlegata';
  readonly motiv: 'forma' | 'noduri' | null;
  readonly d: number;
  /** Toleranța (felia 10.4↑e-1): abaterea de sus și cea de jos, în mm (la unghi, grade), sau null. */
  readonly toleranta: { readonly sus: number; readonly jos: number } | null;
  /** Cota poate schimba desenul (ADR 0331 §1): liniară, rază sau diametru, cu ambele capete legate. */
  readonly conducatoare: boolean;
  /** Câte cote sunt alese, cu aceasta (ADR 0331 §3, felia 10.4↑u). */
  readonly alese: number;
  readonly actiuni: {
    readonly dezleaga: () => RezultatActiune;
    /** „Leagă din nou” (ADR 0333 §2): capetele dezlegate, de punctul formei aflat exact acolo. */
    readonly leaga: () => RezultatActiune;
    readonly text: (text: string) => RezultatActiune;
    readonly distanta: (d: number) => RezultatActiune;
    /** Toleranța nouă, sau null (fără); refuzată în afara marginilor sau cu cea de sus sub cea de jos. */
    readonly toleranta: (t: { readonly sus: number; readonly jos: number } | null) => RezultatActiune;
    readonly sterge: () => RezultatActiune;
    /** „Schimbă valoarea…” (ADR 0331 §1): câmpul peste cifra cotei, pe pânză. */
    readonly schimba: () => void;
    /** „Aliniază cotele” și „Depărtează cotele” (ADR 0331 §3), pe cotele alese, cu aceasta ca referință. */
    readonly aliniaza: () => RezultatActiune;
    readonly departeaza: () => RezultatActiune;
    /** „Fă desen din cotă” (felia 10.4↑d-2), cu „Șterge cota” sau fără: vine după fontul cifrelor, deci la o promisiune. */
    readonly desen: (sterge: boolean) => Promise<RezultatActiune>;
  };
};

type Stare = {
  /** Cota aleasă (a uneltei Cote), pe foaia ei. */
  readonly aleasa: { readonly foaie: string; readonly id: string } | null;
  /** Celelalte cote alese pe aceeași foaie, cu Shift + clic (ADR 0331 §3, felia 10.4↑u); cea dintâi rămâne `aleasa`. */
  readonly alteAlese: readonly string[];
  readonly panou: CotaPanou | null;
  readonly randuri: { readonly foaie: string; readonly randuri: readonly RandCota[] } | null;
  /** Câte cereri a făcut lista („treci la Cote cu cota asta”): editorul ascultă schimbarea. */
  readonly cereri: number;
};

let stare: Stare = { aleasa: null, alteAlese: [], panou: null, randuri: null, cereri: 0 };
const ascultatori = new Set<() => void>();
const schimba = (s: Stare): void => {
  stare = s;
  for (const f of ascultatori) f();
};
function asculta(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}
const citeste = (): Stare => stare;

/** Starea de acum (pentru cod fără React și pentru probe). */
export const stareCote = citeste;

export function useStareCote(): Stare {
  return useSyncExternalStore(asculta, citeste, citeste);
}

/** Alege o cotă (sau niciuna) pe o foaie: unealta Cote o arată aleasă, panoul o descrie. */
export function alegeCota(foaie: string, id: string | null): void {
  const a = stare.aleasa;
  if ((id === null ? a === null : a?.foaie === foaie && a.id === id) && stare.alteAlese.length === 0) return;
  schimba({ ...stare, aleasa: id === null ? null : { foaie, id }, alteAlese: [] });
}

/**
 * Shift + clic pe o cotă (ADR 0331 §3, felia 10.4↑u): o adaugă la cele alese, sau o scoate. Cea dintâi (`aleasa`) e cea de
 * referință a lui „Aliniază”; scoasă, îi ia locul următoarea.
 */
export function comutaCota(foaie: string, id: string): void {
  const a = stare.aleasa;
  if (!a || a.foaie !== foaie) {
    schimba({ ...stare, aleasa: { foaie, id }, alteAlese: [] });
    return;
  }
  if (a.id === id) {
    const [urm, ...rest] = stare.alteAlese;
    schimba({ ...stare, aleasa: urm === undefined ? null : { foaie, id: urm }, alteAlese: rest });
    return;
  }
  const are = stare.alteAlese.includes(id);
  schimba({ ...stare, alteAlese: are ? stare.alteAlese.filter((x) => x !== id) : [...stare.alteAlese, id] });
}

/** Lista cere unealta Cote, cu o cotă aleasă: editorul trece la ea. */
export function cereCota(foaie: string, id: string): void {
  schimba({ ...stare, aleasa: { foaie, id }, alteAlese: [], cereri: stare.cereri + 1 });
}

/**
 * Editorul ascultă cererile listei fără să se redeseneze la fiecare schimbare a depozitului: `f` se cheamă doar când lista
 * cere unealta Cote.
 */
export function laCerereaListei(f: () => void): () => void {
  let vazute = stare.cereri;
  return asculta(() => {
    if (stare.cereri === vazute) return;
    vazute = stare.cereri;
    f();
  });
}

/** Unealta Cote își publică cota aleasă pentru panou (sau niciuna). */
export function publicaPanou(p: CotaPanou | null): void {
  if (p === stare.panou) return;
  schimba({ ...stare, panou: p });
}

/** Unealta Cote își publică rândurile foii active pentru listă. */
export function publicaRanduri(foaie: string, randuri: readonly RandCota[]): void {
  const r = stare.randuri;
  if (r?.foaie === foaie && r.randuri.length === randuri.length && r.randuri.every((x, k) => {
    const y = randuri[k];
    return y !== undefined && x.id === y.id && x.fel === y.fel && x.cifra === y.cifra && x.dezlegata === y.dezlegata;
  })) return;
  schimba({ ...stare, randuri: { foaie, randuri } });
}

// Foile cu cotele ascunse de ochiul listei: o vedere, ținută în browser, nu în proiect.
export const CHEIE_ASCUNSE = 'cncvs2.cote-ascunse';

/** Pură: foile ascunse din textul ținut (o listă de id-uri); orice altceva, niciuna. */
export function citesteAscunse(text: string | null): ReadonlySet<string> {
  try {
    const x: unknown = text === null ? null : JSON.parse(text);
    return new Set(Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []);
  } catch {
    return new Set();
  }
}

export const textAscunse = (s: ReadonlySet<string>): string => JSON.stringify([...s]);

let ascunse: ReadonlySet<string> | null = null;
let ascultFilele = false;
const ascultatoriAscunse = new Set<() => void>();

/**
 * Ochiul apăsat în altă filă a aceluiași browser (felia 10.4↑g-2): foile ascunse ale ei, pe loc, și aici. Altfel fila de aici
 * ar arăta ochiul de dinainte și, la apăsarea ei următoare, ar scrie lista ei veche peste cea nouă.
 */
function ascunseDinAltaFila(e: StorageEvent): void {
  if (e.key !== CHEIE_ASCUNSE && e.key !== null) return;
  const nou = citesteAscunse(e.key === null ? null : e.newValue);
  if (ascunse !== null && textAscunse(nou) === textAscunse(ascunse)) return;
  ascunse = nou;
  for (const f of ascultatoriAscunse) f();
}

/** Foile ascunse de acum (citite din browser la prima cerere); exportată pentru proba filelor (10.4↑g-3). */
export function citesteAscunseAcum(): ReadonlySet<string> {
  if (ascunse) return ascunse;
  if (!ascultFilele && typeof window !== 'undefined') {
    ascultFilele = true;
    window.addEventListener('storage', ascunseDinAltaFila);
  }
  let text: string | null = null;
  try {
    text = localStorage.getItem(CHEIE_ASCUNSE);
  } catch {
    // Fără stocare: nicio foaie ascunsă.
  }
  ascunse = citesteAscunse(text);
  return ascunse;
}

/** Ochiul listei: ascunde sau arată cotele unei foi pe pânză (nu le șterge). */
export function comutaAscunsa(foaie: string): void {
  const s = new Set(citesteAscunseAcum());
  if (s.has(foaie)) s.delete(foaie);
  else s.add(foaie);
  ascunse = s;
  try {
    localStorage.setItem(CHEIE_ASCUNSE, textAscunse(s));
  } catch {
    // Fără stocare: ține cât pagina.
  }
  for (const f of ascultatoriAscunse) f();
}

export function ascultaAscunse(f: () => void): () => void {
  ascultatoriAscunse.add(f);
  return () => { ascultatoriAscunse.delete(f); };
}

export function useAscunse(): ReadonlySet<string> {
  return useSyncExternalStore(ascultaAscunse, citesteAscunseAcum, citesteAscunseAcum);
}
