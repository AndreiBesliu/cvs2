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
 * - **Modelele de judecat** (felia 21.B↑c-2): fiecare loc (piesa / nod) o dată, cu de câte ori e pus pe foaie; numerele foii
 *   însumează fiecare instanță (o piesă pusă de două ori are de două ori aria), iar cheia lor ține și numărul T al frezelor.
 * - **Reliefurile** (felia 21.B↑d): doar „prea îngust”, cu freza în mm adevărați și celula de pe foaie; fără ascuns.
 */
import type { Document, FormaModel, FormaRelief, Matrice } from '../model/document.ts';
import { cheieCampModel, finisariFoaie } from '../model/finisare.ts';
import { frezaFinisareDin, type FrezaFinisare } from '../cam/reliefFinisare.ts';
import { PRAG_NEAJUNS } from '../cam/neajuns.ts';
import { NEJUDECAT, PRAG_ASCUNS } from '../model3d/ascunse.ts';
import { MASCA } from './inaccesibileCulori.ts';
import { cheieRelief } from './cheieRelief.ts';
import { cheieCuFelie } from '../model/fereastraFelie.ts';

export { CULOARE_ASCUNS, CULOARE_NEJUDECAT, MASCA } from './inaccesibileCulori.ts';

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

/** Un relief sau un model al foii, cum îl dă vederea 3D: locul (piesa / nod), felul și, la model, forma și scara instanței. */
export type LocFoaie = { readonly slot: string; readonly piesa: string; readonly nod: string; readonly fel: string };
type LocModel = { readonly fel: 'model'; readonly forma: FormaModel; readonly s: number };
type LocRelief = { readonly fel: 'relief'; readonly forma: FormaRelief; readonly matrice?: Matrice };
/**
 * Un loc de judecat: locul (prima lui instanță), de câte ori e pus pe foaie, scara lui pe foaie, cheia câmpului (a modelului,
 * ori a compusului reliefului; pe o felie, cu fereastra ei, felia 21.C↑c-4) și frezele finisărilor lui.
 */
export type ModelDeJudecat<R> = {
  readonly r: R & (LocModel | LocRelief); readonly ori: number; readonly s: number; readonly cheie: string;
  readonly freze: readonly FrezaFinisare[]; readonly vazute: readonly FrezaVazuta[];
};

/** Cheia compusului unui relief (felia 21.B↑d), din modulul ei mic (felia 21.B↑e-2). */
export { cheieRelief };

/**
 * Locurile de judecat din `locuri`, fiecare o dată, în ordinea primei instanțe, cu numărul instanțelor. Modelele 3D, toate
 * (ascunsul se judecă și fără finisare); reliefurile (felia 21.B↑d), doar cu o finisare: n-au ascuns, deci fără freză n-au ce
 * arăta. La model, frezele sunt în mm ai modelului (Z-ul se scalează cu el); la relief, în mm adevărați (Z-ul nu se scalează),
 * cu scara lui pe foaie din matrice.
 */
export function modeleDeJudecat<R extends LocFoaie>(doc: Document, locuri: readonly R[], indexFoaie = 0): ModelDeJudecat<R>[] {
  const ori = new Map<string, number>(), prima: (R & (LocModel | LocRelief))[] = [];
  for (const r of locuri) {
    if (r.fel !== 'model' && r.fel !== 'relief') continue;
    const n = ori.get(r.slot) ?? 0;
    if (n === 0) prima.push(r as R & (LocModel | LocRelief));
    ori.set(r.slot, n + 1);
  }
  return prima.flatMap((r): ModelDeJudecat<R>[] => {
    if (r.fel === 'model') return [{ r, ori: ori.get(r.slot)!, s: r.s, cheie: cheieCuFelie(cheieCampModel(r.forma), r.forma), ...frezeInaccesibil(doc, r.piesa, r.nod, r.s, indexFoaie) }];
    const fr = frezeInaccesibil(doc, r.piesa, r.nod, 1, indexFoaie);
    if (fr.freze.length === 0) return [];
    const m = r.matrice, s = m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1;
    return [{ r, ori: ori.get(r.slot)!, s, cheie: cheieCuFelie(cheieRelief(r.forma), r.forma), ...fr }];
  });
}

/**
 * Cheia locurilor de judecat: locul, câmpul, scara, numărul instanțelor, frezele de calcul și cele de pe bandă (cu numărul T).
 * Alt T pe aceeași freză schimbă doar banda, nu și masca (cheia măștii n-are T), deci masca ținută rămâne.
 */
export function cheieDeJudecat(lista: readonly ModelDeJudecat<LocFoaie>[]): string {
  return JSON.stringify(lista.map((x) => [x.r.slot, x.cheie, x.s, x.ori, x.freze, x.vazute]));
}

/** O parte a benzii zonelor inaccesibile (ADR 0393 §4), în ordinea în care se spune. */
export type ParteBanda =
  | { readonly fel: 'ascuns'; readonly aria: number; readonly volum: number }
  | { readonly fel: 'ingust' | 'nejudecat'; readonly aria: number }
  | { readonly fel: 'pas'; readonly pas: number }
  | { readonly fel: 'ascuns-nimic' | 'fara-finisare' | 'ingust-nimic' | 'lipsa-retea' | 'lipsa-relief' };

/**
 * Ce spune banda (felia 21.B↑e-2): doar ce s-a judecat. Ascunsul, doar cât s-a citit la un model (un relief n-are ascuns; un model
 * cu rețeaua lipsă nu și-a citit ascunsul); „doar ascunsul”, doar cât ascunsul s-a citit și nicio freză nu s-a judecat; prea
 * îngustul, cu frezele de pe bandă; apoi pasul, nejudecatul și ce lipsește din browser, pe nume (rețeaua unui model, straturile
 * unui relief). Fără nimic judecat, doar lipsa.
 */
export function partiBanda(b: {
  readonly numere: NumereInaccesibil; readonly vazute: readonly FrezaVazuta[]; readonly pas: number | null;
  readonly ascuns: boolean; readonly lipsaRetea: boolean; readonly lipsaRelief: boolean;
}): ParteBanda[] {
  const n = b.numere, parti: ParteBanda[] = [];
  if (b.ascuns) parti.push(n.ariaAscunsa > 0 ? { fel: 'ascuns', aria: n.ariaAscunsa, volum: n.volumAscuns } : { fel: 'ascuns-nimic' });
  if (b.vazute.length > 0) parti.push(n.ariaIngusta > 0 ? { fel: 'ingust', aria: n.ariaIngusta } : { fel: 'ingust-nimic' });
  else if (b.ascuns) parti.push({ fel: 'fara-finisare' });
  if (b.pas !== null) parti.push({ fel: 'pas', pas: b.pas });
  if (n.ariaNejudecata > 0) parti.push({ fel: 'nejudecat', aria: n.ariaNejudecata });
  if (b.lipsaRetea) parti.push({ fel: 'lipsa-retea' });
  if (b.lipsaRelief) parti.push({ fel: 'lipsa-relief' });
  return parti;
}

/** O parte a sumei: numerele unui model (pe o instanță), de câte ori e pus, frezele de pe bandă și pasul grilei de lucru. */
export type ParteInaccesibil = { readonly numere: NumereInaccesibil; readonly ori: number; readonly vazute: readonly FrezaVazuta[]; readonly pas: number | null };

/** Numerele foii (fiecare model înmulțit cu numărul instanțelor), frezele de pe bandă (fiecare o dată) și pasul cel mai mare. */
export function insumeazaInaccesibil(parti: readonly ParteInaccesibil[]): { readonly numere: NumereInaccesibil; readonly vazute: FrezaVazuta[]; readonly pas: number | null } {
  let ariaAscunsa = 0, volumAscuns = 0, ariaIngusta = 0, ariaNejudecata = 0, pas: number | null = null;
  const vazute = new Map<string, FrezaVazuta>();
  for (const x of parti) {
    ariaAscunsa += x.numere.ariaAscunsa * x.ori;
    volumAscuns += x.numere.volumAscuns * x.ori;
    ariaIngusta += x.numere.ariaIngusta * x.ori;
    ariaNejudecata += x.numere.ariaNejudecata * x.ori;
    for (const f of x.vazute) if (!vazute.has(JSON.stringify(f))) vazute.set(JSON.stringify(f), f);
    if (x.pas !== null) pas = Math.max(pas ?? 0, x.pas);
  }
  return { numere: { ariaAscunsa, volumAscuns, ariaIngusta, ariaNejudecata }, vazute: [...vazute.values()], pas };
}
