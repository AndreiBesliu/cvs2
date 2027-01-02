/**
 * Piesele din găuri (ADR 0133, precizările din 27.12 și din 02.01; feliile 28.9↑g-7 și 28.9↑g-8). O gaură tăiată prin foaie
 * eliberează tot ce stă în ea: o piesă așezată acolo (o placă mică în golul unei rame, insula din gaura aceleiași piese), tăiată
 * după gaură, s-ar decupa dintr-o bucată deja desprinsă. În ordinea automată, fiecare tăietură din interiorul unei găuri se face
 * deci înaintea ei, pe oricâte niveluri de cuibărire: întâi cele mai adânc cuibărite (în cele mai multe găuri), apoi cele de
 * deasupra; în fiecare nivel, ordinea de azi (clasele, instanțele, operațiile, nodurile); despărțirile foii rămân la urmă. Fără
 * nicio tăietură într-o gaură, lista rămâne exact cea primită, deci programul, octet cu octet.
 *
 * O gaură e o tăietură de profil pe interior, pe un contur închis, cel puțin cât grosimea foii la rotunjirea postului
 * (`prinFoaie`). Nivelul se socotește pe fiecare tăietură, nu pe instanță (felia 28.9↑g-8): unde stă o tăietură o spune primul
 * punct al conturului ei (al unei căi deschise, fiecare punct al ei, felia 28.9↑g-9: o gravură care trece marginea unei găuri
 * e în gaură), iar găurile care o cuprind pot fi ale oricărei instanțe, și ale aceleiași (o insulă din gaura propriei
 * piese), afară de tăieturile pe același element (un contur nu stă în el însuși). Un profil are nivelul lui; o operație care
 * sapă o regiune (buzunarul, V-carve-ul, teșirea, textura, găurirea) ia nivelul cel mai mare al tăieturilor ei, deci rămâne
 * întreagă, înaintea oricărei găuri care cuprinde o parte din ea.
 */
import type { Punct } from '../geom/conturBaza.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import { inRegiune } from '../geom/distanta.ts';
import type { Matrice } from '../geom/matrice.ts';
import type { FormaDoc, Operatie } from './document.ts';
import { conturElement, esteContur } from './forme.ts';
import { prinFoaie } from './pragPrinFoaie.ts';
import { puncteContur } from './puncteContur.ts';

/** Ce citește regula dintr-o tăietură a foii (`Taietura`, în `lume.ts`). */
export type TaieturaGaura = {
  readonly idLume: string; readonly instanta: string; readonly piesa: string; readonly operatie: string; readonly tip: Operatie['tip'];
  readonly latura: Operatie['latura']; readonly adancime: number; readonly forma: FormaDoc; readonly matrice: Matrice;
};

/**
 * Cât se măsoară cel mult (felia 28.9↑g-8: 50 M, sub o secundă; cu 28.9↑g-7 era 5 M, prea puțin pentru o gaură de 25 000 de
 * vârfuri cu 300 de piese în ea): fiecare punct comparat cu cutia unei găuri costă 1, fiecare punct judecat în conturul ei, câte
 * vârfuri are (felia 28.9↑g-9: înainte, comparațiile cu cutiile nu se numărau, iar fiecare punct trecea prin toate găurile).
 * Peste el, cuprinderile rămase nu se mai caută, iar `complet` e fals: lucrarea o spune la export (`laDepasire`), nu tace.
 */
export const BUGET_CUPRINDERI = 50_000_000;

/**
 * Găurile prin foaie care cuprind fiecare tăietură (lipsă = niciuna), ca tăieturi, în ordinea lor în listă. O tăietură e cuprinsă
 * de o gaură dacă un punct al ei (`puncteContur`: primul vârf al unui contur închis; vârfurile și punctele de pe segmentele unei
 * căi deschise) e în gaură. Punctele și găurile se baleiază după x (felia 28.9↑g-9): un punct se compară doar cu găurile a căror
 * cutie îi cuprinde x-ul. `cost` e cât s-a măsurat (aceeași unitate ca bugetul); peste buget, cuprinderile rămase nu se mai
 * caută, iar `complet` e fals.
 */
export function gauriCareCuprind<X extends TaieturaGaura>(
  taieturi: readonly X[], grosime: number, buget = BUGET_CUPRINDERI,
): { readonly cuprinse: ReadonlyMap<X, readonly X[]>; readonly complet: boolean; readonly cost: number } {
  const gauri: Array<{ readonly t: X; readonly contur: ReturnType<typeof conturElement>; readonly cutie: Cutie }> = [];
  const puncte: Array<{ readonly k: number; readonly p: Punct }> = [];
  taieturi.forEach((t, k) => {
    if (!esteContur(t)) return;
    const c = conturElement(t);
    for (const p of puncteContur(c)) puncte.push({ k, p });
    if (c.inchis && t.tip === 'profil' && t.latura === 'interior' && prinFoaie(t.adancime, grosime)) gauri.push({ t, contur: c, cutie: cutieContur(c) });
  });
  const cuprinse = new Map<X, X[]>();
  if (gauri.length === 0) return { cuprinse, complet: true, cost: 0 };
  const ordG = gauri.map((_, j) => j).sort((a, b) => (gauri[a] as (typeof gauri)[number]).cutie.minX - (gauri[b] as (typeof gauri)[number]).cutie.minX);
  const ordP = puncte.map((_, i) => i).sort((a, b) => (puncte[a] as (typeof puncte)[number]).p.x - (puncte[b] as (typeof puncte)[number]).p.x);
  // Găurile pornite (marginea din stânga la cel mult x) și încă deschise (cea din dreapta cel puțin x), pentru punctul de acum.
  const active: number[] = [];
  const gasite = new Map<number, Set<number>>();
  let urmatoarea = 0, cost = 0;
  const gata = (complet: boolean): { readonly cuprinse: ReadonlyMap<X, readonly X[]>; readonly complet: boolean; readonly cost: number } => {
    for (const [k, js] of [...gasite].sort((a, b) => a[0] - b[0])) cuprinse.set(taieturi[k] as X, [...js].sort((a, b) => a - b).map((j) => (gauri[j] as (typeof gauri)[number]).t));
    return { cuprinse, complet, cost };
  };
  for (const pi of ordP) {
    const { k, p } = puncte[pi] as (typeof puncte)[number];
    const t = taieturi[k] as X;
    while (urmatoarea < ordG.length && (gauri[ordG[urmatoarea] as number] as (typeof gauri)[number]).cutie.minX <= p.x) active.push(ordG[urmatoarea++] as number);
    let scrie = 0;
    for (let citeste = 0; citeste < active.length; citeste++) {
      const j = active[citeste] as number;
      const g = gauri[j] as (typeof gauri)[number];
      if (++cost > buget) return gata(false);
      if (g.cutie.maxX < p.x) continue;
      active[scrie++] = j;
      if (g.t.idLume === t.idLume || p.y < g.cutie.minY || p.y > g.cutie.maxY || gasite.get(k)?.has(j)) continue;
      cost += g.contur.varfuri.length;
      if (cost > buget) return gata(false);
      if (!inRegiune(p, [g.contur])) continue;
      const s = gasite.get(k);
      if (s) s.add(j);
      else gasite.set(k, new Set([j]));
    }
    active.length = scrie;
  }
  return gata(true);
}

/**
 * Nivelul cuibăririi fiecărei tăieturi (aliniat cu `taieturi`): în câte găuri prin foaie stă; o operație care sapă o regiune (nu
 * un profil) ia nivelul cel mai mare al tăieturilor ei. `laDepasire` spune bugetul terminat (unele niveluri pot lipsi).
 */
export function niveluri(taieturi: readonly TaieturaGaura[], grosime: number, laDepasire?: () => void, buget?: number): number[] {
  const { cuprinse, complet } = gauriCareCuprind(taieturi, grosime, buget);
  if (!complet) laDepasire?.();
  const nivel = taieturi.map((t) => cuprinse.get(t)?.length ?? 0);
  if (cuprinse.size === 0) return nivel;
  const cheie = (t: TaieturaGaura): string => `${t.instanta}\u0000${t.operatie}`;
  const maxim = new Map<string, number>();
  taieturi.forEach((t, i) => { if (t.tip !== 'profil') maxim.set(cheie(t), Math.max(maxim.get(cheie(t)) ?? 0, nivel[i] ?? 0)); });
  return taieturi.map((t, i) => (t.tip !== 'profil' ? maxim.get(cheie(t)) ?? 0 : nivel[i] ?? 0));
}

/** Nivelul cel mai mare al tăieturilor fiecărei instanțe (lipsă = niciuna într-o gaură): pentru probe și rapoarte. */
export function cuibariri(
  taieturi: readonly TaieturaGaura[], grosime: number, buget?: number,
): { readonly adancimi: ReadonlyMap<string, number>; readonly complet: boolean } {
  let complet = true;
  const n = niveluri(taieturi, grosime, () => { complet = false; }, buget);
  const adancimi = new Map<string, number>();
  taieturi.forEach((t, i) => { if ((n[i] ?? 0) > 0) adancimi.set(t.instanta, Math.max(adancimi.get(t.instanta) ?? 0, n[i] ?? 0)); });
  return { adancimi, complet };
}

/**
 * Tăieturile foii (în ordinea de azi, `taieturiFoaie`), cu fiecare tăietură înaintea găurilor care o cuprind: sortate stabil după
 * nivel, descrescător; cele pentru care `laUrma` e adevărat (despărțirile foii) rămân la capăt, în ordinea lor. Întoarce și
 * nivelul fiecăreia (al celor de la urmă, −∞), pentru gruparea pe freză, care nu trece granița nivelurilor.
 */
export function cuPieseleInainteaGaurilor<X extends TaieturaGaura>(
  taieturi: readonly X[], grosime: number, laUrma: (t: X) => boolean, laDepasire?: () => void,
): { readonly taieturi: X[]; readonly niveluri: number[] } {
  const n = niveluri(taieturi, grosime, laDepasire);
  const nivel = (t: X, i: number): number => (laUrma(t) ? Number.NEGATIVE_INFINITY : n[i] ?? 0);
  if (n.every((x) => x === 0)) return { taieturi: [...taieturi], niveluri: taieturi.map((t, i) => nivel(t, i)) };
  const sortate = taieturi.map((t, i) => ({ t, k: nivel(t, i), i })).sort((a, b) => b.k - a.k || a.i - b.i);
  return { taieturi: sortate.map((x) => x.t), niveluri: sortate.map((x) => x.k) };
}
