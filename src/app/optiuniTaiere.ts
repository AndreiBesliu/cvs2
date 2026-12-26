/**
 * Opțiunile tăierii (ADR 0180 §3, ADR 0181 §2, §6), ținute în browser pentru toate proiectele și aceleași în panoul Taie și în
 * bara uneltei Cuțit (o singură setare): „Închide bucățile” (implicit bifată; cheia ei de dinainte rămâne), „Prelungește
 * capetele” (nu), „Păstrează” (ambele părți), „șterge cuțitul-formă după tăiere” (nu), „Între bucăți” (nimic; spațiul sau
 * suprapunerea, cu lățimea lor, implicit 3 mm) și „Îmbinarea” (dreaptă; un model, cu pasul 40, înălțimea 20 și raza 3 mm); în
 * blocul panourilor, „Gravează numărul fiecărui panou” (nu) și înălțimea cifrelor (10 mm; felia 10.3↑n). Un singur depozit: ce
 * se schimbă într-un loc se vede pe loc și în celălalt.
 */
import { useSyncExternalStore } from 'react';
import { IMBINARE_MAXIMA, MODELE_IMBINARE, type Imbinare, type ModelImbinare } from '../model/imbinare.ts';
import { LATIME_IMPLICITA, latimeBuna } from '../model/intreBucati.ts';
import { INALTIME_NUMAR, inaltimeNumarBuna } from '../model/inaltimeNumar.ts';
import type { Intre, Pastrare, Prelungire } from '../model/taiere.ts';

/** Ce stă între bucăți: nimic, un spațiu sau o suprapunere (ADR 0181 §2). */
export type FelIntre = 'nimic' | Intre['fel'];
/** Marginea nouă: dreaptă sau un model de îmbinare (ADR 0181 §6). */
export type FelImbinare = 'dreapta' | ModelImbinare;

export type OptiuniTaiere = {
  readonly inchide: boolean;
  readonly prelungeste: Prelungire;
  readonly pastreaza: Pastrare;
  readonly stergeCutitul: boolean;
  readonly intre: FelIntre;
  /** Lățimea spațiului sau a suprapunerii, în mm (mereu una bună: un câmp greșit nu ajunge aici). */
  readonly latime: number;
  readonly imbinare: FelImbinare;
  /** Pasul, înălțimea și raza îmbinării, în mm (mereu bune). */
  readonly pas: number;
  readonly inaltime: number;
  readonly raza: number;
  /** Tăierea în panouri (felia 10.3↑n): numărul fiecărui panou, gravat pe el, și înălțimea cifrelor, în mm. */
  readonly numere: boolean;
  readonly inaltimeNumar: number;
};

export const CHEI_OPTIUNI_TAIERE = {
  inchide: 'cncvs2.taiere-inchide',
  prelungeste: 'cncvs2.taiere-prelungeste',
  pastreaza: 'cncvs2.taiere-pastreaza',
  stergeCutitul: 'cncvs2.taiere-sterge-cutitul',
  intre: 'cncvs2.taiere-intre',
  latime: 'cncvs2.taiere-latime',
  imbinare: 'cncvs2.taiere-imbinare',
  numere: 'cncvs2.taiere-numere',
  inaltimeNumar: 'cncvs2.taiere-inaltime-numar',
} as const;
const CHEI = CHEI_OPTIUNI_TAIERE;

/** Îmbinarea de la început: dreaptă, cu valorile implicite ale modelelor. */
const IMBINARE_IMPLICITA = { imbinare: 'dreapta', pas: 40, inaltime: 20, raza: 3 } as const;

/** O mărime a îmbinării bună: pozitivă (raza: cel puțin 0), cel mult 1 000 mm. */
export const marimeImbinareBuna = (x: number, zero = false): boolean => (zero ? x >= 0 : x > 0) && x <= IMBINARE_MAXIMA;

function citeste(): OptiuniTaiere {
  const ia = (k: string): string | null => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  const p = ia(CHEI.prelungeste), s = ia(CHEI.pastreaza), i = ia(CHEI.intre), l = Number(ia(CHEI.latime) ?? Number.NaN);
  let m: Record<string, unknown> = {};
  try {
    const x: unknown = JSON.parse(ia(CHEI.imbinare) ?? '{}');
    if (x && typeof x === 'object') m = x as Record<string, unknown>;
  } catch {
    // O valoare stricată în browser: îmbinarea de la început.
  }
  const nr = (v: unknown, implicit: number, zero = false): number => (typeof v === 'number' && marimeImbinareBuna(v, zero) ? v : implicit);
  return {
    inchide: ia(CHEI.inchide) !== '0',
    prelungeste: p === 'forma' || p === 'intreaga' ? p : 'nu',
    pastreaza: s === 'stanga' || s === 'dreapta' ? s : 'ambele',
    stergeCutitul: ia(CHEI.stergeCutitul) === '1',
    intre: i === 'spatiu' || i === 'suprapunere' ? i : 'nimic',
    latime: latimeBuna(l) ? l : LATIME_IMPLICITA,
    imbinare: (MODELE_IMBINARE as readonly unknown[]).includes(m['imbinare']) ? (m['imbinare'] as ModelImbinare) : 'dreapta',
    pas: nr(m['pas'], IMBINARE_IMPLICITA.pas),
    inaltime: nr(m['inaltime'], IMBINARE_IMPLICITA.inaltime),
    raza: nr(m['raza'], IMBINARE_IMPLICITA.raza, true),
    numere: ia(CHEI.numere) === '1',
    inaltimeNumar: inaltimeNumarBuna(Number(ia(CHEI.inaltimeNumar) ?? Number.NaN)) ? Number(ia(CHEI.inaltimeNumar)) : INALTIME_NUMAR.implicita,
  };
}

let acum: OptiuniTaiere | null = null;
let ascultFilele = false;
const ascultatori = new Set<() => void>();
const CHEILE = new Set<string>(Object.values(CHEI));

/**
 * O schimbare din altă filă a aceluiași browser (felia 3.Bz-2, ca la celelalte setări, 3.Bz): opțiunile ei, pe loc, și aici.
 * Altfel fila de aici ar tăia cu opțiunile ei vechi, iar la schimbarea ei următoare a îmbinării ar scrie pasul, înălțimea și
 * raza vechi peste cele noi. Opțiunile stau în mai multe chei: la oricare dintre ele, se citesc toate din nou din browser (unde
 * cealaltă filă le-a scris deja); stocarea golită (`key: null`) dă implicitele. Aceleași opțiuni nu redesenează nimic.
 */
function dinAltaFila(e: StorageEvent): void {
  if (e.key !== null && !CHEILE.has(e.key)) return;
  const nou = citeste();
  if (acum !== null && JSON.stringify(nou) === JSON.stringify(acum)) return;
  acum = nou;
  for (const f of ascultatori) f();
}

/** Ascultă filele celelalte de la prima citire sau scriere (o singură dată). */
function ascultaFilele(): void {
  if (ascultFilele || typeof window === 'undefined') return;
  ascultFilele = true;
  window.addEventListener('storage', dinAltaFila);
}

/** Opțiunile de acum (citite din browser la prima cerere). */
export function optiuniTaiere(): OptiuniTaiere {
  if (acum) return acum;
  ascultaFilele();
  acum = citeste();
  return acum;
}

/**
 * Schimbă opțiunile date: pe loc pentru toți cei care le arată, apoi în browser (fără stocare: cât ține pagina). O lățime sau o
 * mărime a îmbinării care nu e bună nu schimbă nimic.
 */
export function schimbaOptiuniTaiere(o: Partial<OptiuniTaiere>): void {
  ascultaFilele();
  if (o.latime !== undefined && !latimeBuna(o.latime)) return;
  if ((o.pas !== undefined && !marimeImbinareBuna(o.pas)) || (o.inaltime !== undefined && !marimeImbinareBuna(o.inaltime))) return;
  if (o.raza !== undefined && !marimeImbinareBuna(o.raza, true)) return;
  if (o.inaltimeNumar !== undefined && !inaltimeNumarBuna(o.inaltimeNumar)) return;
  acum = { ...optiuniTaiere(), ...o };
  try {
    if (o.inchide !== undefined) localStorage.setItem(CHEI.inchide, o.inchide ? '1' : '0');
    if (o.prelungeste !== undefined) localStorage.setItem(CHEI.prelungeste, o.prelungeste);
    if (o.pastreaza !== undefined) localStorage.setItem(CHEI.pastreaza, o.pastreaza);
    if (o.stergeCutitul !== undefined) localStorage.setItem(CHEI.stergeCutitul, o.stergeCutitul ? '1' : '0');
    if (o.intre !== undefined) localStorage.setItem(CHEI.intre, o.intre);
    if (o.latime !== undefined) localStorage.setItem(CHEI.latime, String(o.latime));
    if (o.numere !== undefined) localStorage.setItem(CHEI.numere, o.numere ? '1' : '0');
    if (o.inaltimeNumar !== undefined) localStorage.setItem(CHEI.inaltimeNumar, String(o.inaltimeNumar));
    if (o.imbinare !== undefined || o.pas !== undefined || o.inaltime !== undefined || o.raza !== undefined) {
      localStorage.setItem(CHEI.imbinare, JSON.stringify({ imbinare: acum.imbinare, pas: acum.pas, inaltime: acum.inaltime, raza: acum.raza }));
    }
  } catch {
    // Fără stocare (fereastră privată, date blocate): alegerea ține doar cât pagina.
  }
  for (const f of ascultatori) f();
}

/** Spațiul sau suprapunerea de cerut (ADR 0181 §2): doar cu închidere (fără ea, bucățile n-au o margine de mutat). */
export function intreDin(o: OptiuniTaiere): Intre | undefined {
  return o.inchide && o.intre !== 'nimic' ? { fel: o.intre, latime: o.latime } : undefined;
}

/** Îmbinarea de cerut (ADR 0181 §6): doar cu închidere și doar pe o tăietură dreaptă (`dreapta`). */
export function imbinareDin(o: OptiuniTaiere, dreapta: boolean): Imbinare | undefined {
  return o.inchide && dreapta && o.imbinare !== 'dreapta' ? { model: o.imbinare, pas: o.pas, inaltime: o.inaltime, raza: o.raza } : undefined;
}

/** Ascultă schimbările opțiunilor (din fila aceasta). */
export function ascultaOptiuniTaiere(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Opțiunile tăierii, ținute la zi în componentă (panoul Taie, bara Cuțitului). */
export function useOptiuniTaiere(): OptiuniTaiere {
  return useSyncExternalStore(ascultaOptiuniTaiere, optiuniTaiere, optiuniTaiere);
}
