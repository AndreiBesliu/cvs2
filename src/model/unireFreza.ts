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
 * niciodată înaintea operațiilor piesei ei deja puse. Una care n-are altă operație cu aceeași freză în clasa ei rămâne după
 * vecina ei de dinainte (și după piesa ei). Dacă ordinea nouă nu are mai puține schimbări de sculă decât cea de acum, traseele
 * sunt deja unite: nu se scrie nimic.
 *
 * Siguranța se judecă pe tăieturi, în ordinea reală (felia 28.9↑g-9, ADR 0133, precizarea din 02.01): cu rangurile noi, toate
 * tăieturile unei operații stau împreună, deci o operație cu tăieturi pe mai multe niveluri (rolul „exterior” pe o piesă cu o
 * insulă în gaura ei, o piesă pusă de două ori) nu-și mai păstrează nivelurile. Se cere ordinea programului cu rangurile noi
 * (`ordineTaieturi`) și se refuză unirea dacă aduce o pereche nouă, față de ordinea de acum: o tăietură tăiată după gaura prin
 * foaie care o cuprinde (`unire-gaura`: piesa s-ar decupa dintr-o bucată deja eliberată) sau exteriorul unei instanțe tăiat
 * înaintea unei alte tăieturi a aceleiași instanțe (`unire-exterior`: tăietura s-ar face pe o piesă deja desprinsă). Cu bugetul
 * cuprinderilor sau al perechilor terminat, ordinea nu se poate judeca: `unire-nejudecata`.
 */

export type MotivUnire = 'unire-fara-taieturi' | 'unire-singura' | 'unire-deja' | 'unire-gaura' | 'unire-exterior' | 'unire-nejudecata';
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

/** O tăietură a foii, la fel în ordinea de acum și în cea nouă: operația piesei și elementul din lume. */
const cheieTaietura = (t: Taietura): string => `${t.piesa}\u0000${t.operatie}\u0000${t.idLume}`;
/** Clasa exterioarelor (`clasaTaieturii`): interioarele 0, pe linie 1, exterioarele 2, despărțirile 3. */
const CLASA_EXTERIOR = 2;
/**
 * Cât se compară cel mult la judecata exterioarelor (perechile exterior × altă tăietură a aceleiași instanțe, ca bugetul
 * cuprinderilor, `BUGET_CUPRINDERI`): peste el, unirea nu se judecă (`unire-nejudecata`).
 */
const BUGET_PERECHI = 50_000_000;

/** Locul primei și al ultimei treceri a fiecărei tăieturi (aceeași cheie poate veni de mai multe ori: contururile unui element). */
function locuri(ordine: readonly Taietura[], id: (t: Taietura) => number, n: number): { readonly prim: Float64Array; readonly ultim: Float64Array } {
  const prim = new Float64Array(n).fill(Number.POSITIVE_INFINITY), ultim = new Float64Array(n).fill(-1);
  ordine.forEach((t, i) => {
    const k = id(t);
    if (i < (prim[k] as number)) prim[k] = i;
    ultim[k] = i;
  });
  return { prim, ultim };
}

/** Rangurile noi pentru „Unește cu freza lui” pe instanța dată a foii `indexFoaie`, sau motivul pentru care nu se schimbă nimic. */
export function unesteCuFreza(doc: Document, indexFoaie: number, instanta: string): Unire {
  const foaie = doc.foi[indexFoaie];
  const piesa = foaie?.instante.find((i) => i.id === instanta)?.piesa;
  const ordine = ordineTaieturi(doc, indexFoaie);
  if (piesa === undefined || !ordine.some((t) => t.piesa === piesa)) return { ok: false, motiv: 'unire-fara-taieturi' };
  // Găurile care cuprind fiecare tăietură (felia 28.9↑g-9): aceleași în ordinea de acum și în cea nouă (doar rangurile diferă).
  // Fără toate, ordinea nu se poate judeca: nimic nu se scrie. Judecata e pe ordinile reale, deci ține și dacă ele s-au socotit
  // cu niveluri lipsă.
  const grosime = foaie?.stoc.grosime ?? Number.POSITIVE_INFINITY;
  const { cuprinse, complet } = gauriCareCuprind(ordine, grosime);
  if (!complet) return { ok: false, motiv: 'unire-nejudecata' };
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
  const rang = new Map(noua.map((k, i) => [k, i]));
  const operatii = new Map<string, readonly Operatie[]>();
  for (const p of doc.piese) {
    if (!p.operatii.some((o) => rang.has(cheieOperatie(p.id, o.id)))) continue;
    operatii.set(p.id, p.operatii.map((o) => {
      const r = rang.get(cheieOperatie(p.id, o.id));
      return r === undefined || o.rang === r ? o : { ...o, rang: r };
    }));
  }
  // Ordinea reală cu rangurile noi (felia 28.9↑g-9): perechile nesigure se judecă pe tăieturi, nu pe operații.
  const nou: Document = { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: [...(operatii.get(p.id) ?? p.operatii)] })) };
  const ordineNoua = ordineTaieturi(nou, indexFoaie);
  // Tăieturile, numerotate o dată (aceleași chei în ambele ordini: doar rangurile diferă).
  const ids = new Map<string, number>();
  const id = (t: Taietura): number => {
    const k = cheieTaietura(t);
    let i = ids.get(k);
    if (i === undefined) ids.set(k, (i = ids.size));
    return i;
  };
  for (const t of ordine) id(t);
  for (const t of ordineNoua) id(t);
  const acum = locuri(ordine, id, ids.size), noua2 = locuri(ordineNoua, id, ids.size);
  // O tăietură după gaura care o cuprinde (ultima ei trecere după prima a găurii): nesigur doar dacă e nou față de ordinea de acum.
  for (const [t, gauri] of cuprinse) {
    const it = id(t);
    for (const g of gauri) {
      const ig = id(g);
      if (ig === it) continue;
      const dupa = (l: typeof acum): boolean => (l.ultim[it] as number) > (l.prim[ig] as number);
      if (dupa(noua2) && !dupa(acum)) return { ok: false, motiv: 'unire-gaura' };
    }
  }
  // Exteriorul unei instanțe înaintea unei alte tăieturi a ei (prima lui trecere înaintea ultimei a celeilalte): nesigur doar dacă
  // e nou. (Insula din gaura propriei piese stă înaintea găurii și acum: ordinea operațiilor piesei nu se schimbă la unire.)
  const pe = new Map<string, { readonly ext: Set<number>; readonly alte: Set<number> }>();
  for (const t of ordine) {
    const c = clasaTaieturii(t);
    if (c > CLASA_EXTERIOR) continue;
    let x = pe.get(t.instanta);
    if (!x) pe.set(t.instanta, (x = { ext: new Set<number>(), alte: new Set<number>() }));
    (c === CLASA_EXTERIOR ? x.ext : x.alte).add(id(t));
  }
  let cost = 0;
  for (const { ext, alte } of pe.values()) {
    for (const o of alte) {
      for (const e of ext) {
        if (++cost > BUGET_PERECHI) return { ok: false, motiv: 'unire-nejudecata' };
        const inainte = (l: typeof acum): boolean => (l.prim[e] as number) < (l.ultim[o] as number);
        if (inainte(noua2) && !inainte(acum)) return { ok: false, motiv: 'unire-exterior' };
      }
    }
  }
  return { ok: true, operatii };
}
