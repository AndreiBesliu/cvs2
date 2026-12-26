/**
 * Opțiunile legării căilor (ADR 0182 §7, felia 10.3↑o), ținute în browser pentru toate proiectele, aceleași la comanda „Leagă
 * căile” și în panoul Verificare (o singură setare): lipirea (0,01 mm), golul de peste ea (cu o linie; până la N mm; doar
 * lipirea), unde se întâlnesc capetele lipite (pe capătul primei căi; la mijloc), căile cu operații diferite (nu se leagă;
 * iau operația primei) și felul legăturii peste gol (felia 10.3↑q: linie, curbă netedă, prelungire, racordare, teșitură). Implicitele sunt răspunsurile owner-ului; o valoare stricată în browser lasă implicitul ei.
 */
import { useSyncExternalStore } from 'react';
import { FELURI_LEGATURA, marimeLegaturaBuna, OPTIUNI_LEGARE, pragGolBun, tolerantaLegareBuna, type FelLegatura, type OptiuniLegare } from '../model/legareOptiuni.ts';

export const CHEIE_OPTIUNI_LEGARE = 'cncvs2.legare';
const CHEIE = CHEIE_OPTIUNI_LEGARE;

/** Opțiunile din textul ținut în browser (`null`: nimic ținut); o valoare stricată lasă implicitul ei. */
export function citesteOptiuniLegare(text: string | null): OptiuniLegare {
  let x: Record<string, unknown> = {};
  try {
    const v: unknown = JSON.parse(text ?? '{}');
    if (v && typeof v === 'object') x = v as Record<string, unknown>;
  } catch {
    // O valoare stricată: implicitele.
  }
  const nr = (v: unknown, bun: (n: number) => boolean, implicit: number): number => (typeof v === 'number' && bun(v) ? v : implicit);
  return {
    toleranta: nr(x['toleranta'], tolerantaLegareBuna, OPTIUNI_LEGARE.toleranta),
    gol: x['gol'] === 'prag' || x['gol'] === 'lipire' ? x['gol'] : 'linie',
    pragGol: nr(x['pragGol'], pragGolBun, OPTIUNI_LEGARE.pragGol),
    capete: x['capete'] === 'mijloc' ? 'mijloc' : 'prima',
    operatii: x['operatii'] === 'prima' ? 'prima' : 'refuza',
    legatura: FELURI_LEGATURA.includes(x['legatura'] as FelLegatura) ? x['legatura'] as FelLegatura : 'linie',
    raza: nr(x['raza'], marimeLegaturaBuna, OPTIUNI_LEGARE.raza),
    tesitura: nr(x['tesitura'], marimeLegaturaBuna, OPTIUNI_LEGARE.tesitura),
  };
}

/** Textul ținut în browser. */
export const textOptiuniLegare = (o: OptiuniLegare): string => JSON.stringify(o);

function citeste(): OptiuniLegare {
  try {
    return citesteOptiuniLegare(localStorage.getItem(CHEIE));
  } catch {
    // Fără stocare: implicitele.
    return citesteOptiuniLegare(null);
  }
}

let acum: OptiuniLegare | null = null;
let ascultFilele = false;
const ascultatori = new Set<() => void>();

/**
 * O schimbare din altă filă a aceluiași browser (felia 3.Bz-2, ca la celelalte setări, 3.Bz): opțiunile ei, pe loc, și aici.
 * Altfel fila de aici ar lega cu opțiunile ei vechi, iar la schimbarea ei următoare le-ar scrie întregi peste cele noi.
 * Cheia ștearsă sau stocarea golită (`key: null`) dau implicitele; aceeași valoare nu redesenează nimic.
 */
function dinAltaFila(e: StorageEvent): void {
  if (e.key !== CHEIE && e.key !== null) return;
  const nou = citesteOptiuniLegare(e.key === null ? null : e.newValue);
  if (acum !== null && textOptiuniLegare(nou) === textOptiuniLegare(acum)) return;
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
export function optiuniLegare(): OptiuniLegare {
  if (acum) return acum;
  ascultaFilele();
  acum = citeste();
  return acum;
}

/** Schimbă opțiunile date: pe loc pentru toți cei care le arată, apoi în browser. O lipire sau un prag greșit nu schimbă nimic. */
export function schimbaOptiuniLegare(o: Partial<OptiuniLegare>): void {
  ascultaFilele();
  if (o.toleranta !== undefined && !tolerantaLegareBuna(o.toleranta)) return;
  if (o.pragGol !== undefined && !pragGolBun(o.pragGol)) return;
  if ((o.raza !== undefined && !marimeLegaturaBuna(o.raza)) || (o.tesitura !== undefined && !marimeLegaturaBuna(o.tesitura))) return;
  acum = { ...optiuniLegare(), ...o };
  try {
    localStorage.setItem(CHEIE, textOptiuniLegare(acum));
  } catch {
    // Fără stocare (fereastră privată, date blocate): alegerea ține doar cât pagina.
  }
  for (const f of ascultatori) f();
}

/** Ascultă schimbările opțiunilor (din fila aceasta). */
export function ascultaOptiuniLegare(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Opțiunile legării, ținute la zi în componentă (secțiunea booleanului, panoul Verificare). */
export function useOptiuniLegare(): OptiuniLegare {
  return useSyncExternalStore(ascultaOptiuniLegare, optiuniLegare, optiuniLegare);
}
