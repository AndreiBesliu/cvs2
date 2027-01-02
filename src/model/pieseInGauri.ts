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
 * punct al conturului ei, iar găurile care o cuprind pot fi ale oricărei instanțe, și ale aceleiași (o insulă din gaura propriei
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

/** Ce citește regula dintr-o tăietură a foii (`Taietura`, în `lume.ts`). */
export type TaieturaGaura = {
  readonly idLume: string; readonly instanta: string; readonly piesa: string; readonly operatie: string; readonly tip: Operatie['tip'];
  readonly latura: Operatie['latura']; readonly adancime: number; readonly forma: FormaDoc; readonly matrice: Matrice;
};

/**
 * Câte vârfuri ale găurilor se măsoară cel mult (felia 28.9↑g-8: 50 M, sub o secundă; cu 28.9↑g-7 era 5 M, prea puțin pentru o
 * gaură de 25 000 de vârfuri cu 300 de piese în ea). Peste el, cuprinderile rămase nu se mai caută, iar `complet` e fals:
 * lucrarea o spune la export (`laDepasire`), nu tace.
 */
export const BUGET_CUPRINDERI = 50_000_000;

/**
 * Găurile prin foaie care cuprind fiecare tăietură (lipsă = niciuna), ca tăieturi. Bugetul (vârfurile găurilor măsurate)
 * oprește cazurile patologice: peste el, cuprinderile rămase nu se mai caută, iar `complet` e fals.
 */
export function gauriCareCuprind<X extends TaieturaGaura>(
  taieturi: readonly X[], grosime: number, buget = BUGET_CUPRINDERI,
): { readonly cuprinse: ReadonlyMap<X, readonly X[]>; readonly complet: boolean } {
  const gauri: Array<{ readonly t: X; readonly contur: ReturnType<typeof conturElement>; readonly cutie: Cutie }> = [];
  const puncte: Array<{ readonly t: X; readonly p: Punct }> = [];
  for (const t of taieturi) {
    if (!esteContur(t)) continue;
    const c = conturElement(t);
    const p = c.varfuri[0]?.p;
    if (p) puncte.push({ t, p });
    if (c.inchis && t.tip === 'profil' && t.latura === 'interior' && prinFoaie(t.adancime, grosime)) gauri.push({ t, contur: c, cutie: cutieContur(c) });
  }
  const cuprinse = new Map<X, X[]>();
  if (gauri.length === 0) return { cuprinse, complet: true };
  let ramas = buget;
  for (const { t, p } of puncte) {
    const aici: X[] = [];
    for (const g of gauri) {
      if (g.t.idLume === t.idLume || p.x < g.cutie.minX || p.x > g.cutie.maxX || p.y < g.cutie.minY || p.y > g.cutie.maxY) continue;
      ramas -= g.contur.varfuri.length;
      if (ramas < 0) return { cuprinse, complet: false };
      if (inRegiune(p, [g.contur])) aici.push(g.t);
    }
    if (aici.length > 0) cuprinse.set(t, aici);
  }
  return { cuprinse, complet: true };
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
