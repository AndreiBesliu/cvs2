import type { Document, Operatie } from './document.ts';
import { clasaTaieturii, type Taietura } from './lume.ts';
import { ordineTaieturi } from './ordineTaieturi.ts';
import { gauriCareCuprind } from './pieseInGauri.ts';

/**
 * „Unește cu freza lui” (ADR 0183 §3, felia 10.5↑b): traseele piesei unei instanțe trec, în ordinea de mână (ADR 0133),
 * imediat după celelalte trasee ale foii tăiate cu aceeași freză, fără schimbarea sculei între ele. Nicio mișcare nouă:
 * doar rangurile operațiilor, scrise ca la Exportă în „A mea” (0 … n−1, pe ordinea de acum a foii).
 *
 * O operație se mută doar în clasa ei (interioarele, pe linie, exterioarele, despărțirile; `clasaTaieturii`) și nu trece
 * niciodată înaintea operațiilor piesei ei deja puse: unirea nu duce un exterior înaintea unei tăieturi din interiorul
 * piesei. Una care n-are altă operație cu aceeași freză în clasa ei rămâne după vecina ei de dinainte (și după piesa ei).
 * Dacă ordinea nouă nu are mai puține schimbări de sculă decât cea de acum, traseele sunt deja unite: nu se scrie nimic. Nici
 * una care ar tăia o tăietură după gaura prin foaie care o cuprinde, dacă ordinea de acum n-o tăia așa (feliile 28.9↑g-7 și
 * 28.9↑g-8, ADR 0133, precizările din 27.12 și din 02.01): piesa s-ar decupa dintr-o bucată deja eliberată.
 */

export type MotivUnire = 'unire-fara-taieturi' | 'unire-singura' | 'unire-deja' | 'unire-gaura';
export type Unire =
  | { readonly ok: true; readonly operatii: ReadonlyMap<string, readonly Operatie[]> }
  | { readonly ok: false; readonly motiv: MotivUnire };

/** Freza unei tăieturi, ca la gruparea pe sculă (`grupeazaPeScula`): numărul T și diametrul. */
const cheieFreza = (t: Taietura): string => `${t.scula.numar}/${t.scula.diametru}`;
const cheieOperatie = (piesa: string, operatie: string): string => `${piesa}\u0000${operatie}`;

/** Câte schimbări de freză are ordinea dată a operațiilor (între două operații vecine cu freze diferite). */
function schimbari(chei: readonly string[], despre: ReadonlyMap<string, { readonly freza: string }>): number {
  let n = 0;
  for (let i = 1; i < chei.length; i++) if (despre.get(chei[i] as string)?.freza !== despre.get(chei[i - 1] as string)?.freza) n++;
  return n;
}

/** Rangurile noi pentru „Unește cu freza lui” pe instanța dată a foii `indexFoaie`, sau motivul pentru care nu se schimbă nimic. */
export function unesteCuFreza(doc: Document, indexFoaie: number, instanta: string): Unire {
  const foaie = doc.foi[indexFoaie];
  const piesa = foaie?.instante.find((i) => i.id === instanta)?.piesa;
  const ordine = ordineTaieturi(doc, indexFoaie);
  if (piesa === undefined || !ordine.some((t) => t.piesa === piesa)) return { ok: false, motiv: 'unire-fara-taieturi' };
  // Ordinea de acum, pe operații (prima apariție), cu freza și clasa fiecăreia.
  const chei: string[] = [];
  const despre = new Map<string, { readonly piesa: string; readonly operatie: string; readonly freza: string; readonly clasa: number }>();
  for (const t of ordine) {
    const k = cheieOperatie(t.piesa, t.operatie);
    if (despre.has(k)) continue;
    despre.set(k, { piesa: t.piesa, operatie: t.operatie, freza: cheieFreza(t), clasa: clasaTaieturii(t) });
    chei.push(k);
  }
  const aleseChei = chei.filter((k) => despre.get(k)?.piesa === piesa);
  const alese = new Set(aleseChei);
  const perecheFreza = (k: string, l: string): boolean => {
    const a = despre.get(k), b = despre.get(l);
    return a !== undefined && b !== undefined && a.freza === b.freza && a.clasa === b.clasa;
  };
  if (!aleseChei.some((k) => chei.some((l) => !alese.has(l) && perecheFreza(k, l)))) return { ok: false, motiv: 'unire-singura' };
  const noua = chei.filter((k) => !alese.has(k));
  for (const k of aleseChei) {
    let dupa = -1;
    for (let i = noua.length - 1; i >= 0; i--) {
      const l = noua[i];
      if (l !== undefined && perecheFreza(k, l)) {
        dupa = i;
        break;
      }
    }
    if (dupa < 0) {
      // Fără pereche: după vecina ei de dinainte din ordinea de acum, dacă e deja pusă; altfel la început.
      const vechi = chei.indexOf(k);
      let i = vechi - 1;
      while (i >= 0 && !noua.includes(chei[i] as string)) i--;
      dupa = i >= 0 ? noua.indexOf(chei[i] as string) : -1;
    }
    // Niciodată înaintea operațiilor deja puse ale aceleiași piese (cele dinaintea ei în ordinea de acum): exteriorul piesei
    // nu trece înaintea găurii ei mutate mai jos (recenzia 47672564311).
    for (let i = noua.length - 1; i > dupa; i--) {
      if (despre.get(noua[i] as string)?.piesa === piesa) {
        dupa = i;
        break;
      }
    }
    noua.splice(dupa + 1, 0, k);
  }
  // „Deja unită” (ADR 0183 §3): unirea nu câștigă nicio schimbare de sculă. Altfel ar scrie rangurile de mână pe toată foaia
  // fără niciun folos (de pildă, două găuri cu aceeași freză care stau deja una lângă alta, doar în altă ordine).
  if (schimbari(noua, despre) >= schimbari(chei, despre)) return { ok: false, motiv: 'unire-deja' };
  // Piesele din găuri (feliile 28.9↑g-7 și 28.9↑g-8): fiecare tăietură dintr-o gaură prin foaie, înaintea găurii; judecată pe
  // tăietură (punctul conturului ei), deci și elementul din gaură al unei piese cu mai multe elemente, și insula aceleiași piese.
  const grosime = foaie?.stoc.grosime ?? Number.POSITIVE_INFINITY;
  const { cuprinse } = gauriCareCuprind(ordine, grosime);
  if (cuprinse.size > 0) {
    const incalcari = (l: readonly string[]): Set<string> => {
      const loc = new Map(l.map((k, i) => [k, i] as const));
      const rez = new Set<string>();
      for (const [t, gauri] of cuprinse) {
        const k = cheieOperatie(t.piesa, t.operatie);
        for (const g of gauri) {
          const kg = cheieOperatie(g.piesa, g.operatie);
          if (k !== kg && (loc.get(k) ?? -1) > (loc.get(kg) ?? Number.POSITIVE_INFINITY)) rez.add(`${k}>${kg}`);
        }
      }
      return rez;
    };
    const acum = incalcari(chei);
    if ([...incalcari(noua)].some((x) => !acum.has(x))) return { ok: false, motiv: 'unire-gaura' };
  }
  const rang = new Map(noua.map((k, i) => [k, i]));
  const operatii = new Map<string, readonly Operatie[]>();
  for (const p of doc.piese) {
    if (!p.operatii.some((o) => rang.has(cheieOperatie(p.id, o.id)))) continue;
    operatii.set(p.id, p.operatii.map((o) => {
      const r = rang.get(cheieOperatie(p.id, o.id));
      return r === undefined || o.rang === r ? o : { ...o, rang: r };
    }));
  }
  return { ok: true, operatii };
}
