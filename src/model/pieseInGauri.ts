/**
 * Piesele din găurile altor piese (ADR 0133, precizarea din 27.12; felia 28.9↑g-7). O gaură tăiată prin foaie eliberează tot ce
 * stă în ea: o piesă așezată acolo (o placă mică în golul unei rame), tăiată după gaură, s-ar decupa dintr-o bucată deja
 * desprinsă. În ordinea automată, fiecare piesă se taie deci toată înaintea găurilor care o cuprind, pe oricâte niveluri de
 * cuibărire: întâi piesele cele mai adânc cuibărite (în cele mai multe găuri), apoi cele de deasupra; în fiecare nivel, ordinea
 * de azi (clasele, instanțele, operațiile, nodurile); despărțirile foii rămân la urmă. Fără nicio piesă într-o gaură, lista
 * rămâne exact cea primită, deci programul, octet cu octet.
 *
 * O gaură e o tăietură de profil pe interior, pe un contur închis, cel puțin cât grosimea foii. Unde stă o instanță o spune
 * primul punct al conturului primei ei tăieturi cu contur (ca `cuprinse`, ADR 0133 §3).
 */
import type { Punct } from '../geom/conturBaza.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import { inRegiune } from '../geom/distanta.ts';
import type { Matrice } from '../geom/matrice.ts';
import type { FormaDoc, Operatie } from './document.ts';
import { conturElement, esteContur } from './forme.ts';

/** Ce citește regula dintr-o tăietură a foii (`Taietura`, în `lume.ts`). */
export type TaieturaGaura = {
  readonly instanta: string; readonly piesa: string; readonly operatie: string; readonly tip: Operatie['tip']; readonly latura: Operatie['latura'];
  readonly adancime: number; readonly forma: FormaDoc; readonly matrice: Matrice;
};

/** „Cât foaia”: adâncimea scrisă e grosimea foii (numere zecimale scrise de om, deci practic egale; ca `catFoaia`). */
const EPS_FOAIE = 1e-9;

/**
 * Găurile prin foaie ale altor instanțe care cuprind fiecare instanță (lipsă = niciuna), ca tăieturi. Bugetul (vârfurile găurilor
 * măsurate) oprește cazurile patologice: peste el, cuprinderile rămase nu se mai caută, iar `complet` e fals.
 */
export function gauriCareCuprind<X extends TaieturaGaura>(
  taieturi: readonly X[], grosime: number, buget = 5_000_000,
): { readonly cuprinse: ReadonlyMap<string, readonly X[]>; readonly complet: boolean } {
  const gauri: Array<{ readonly t: X; readonly contur: ReturnType<typeof conturElement>; readonly cutie: Cutie }> = [];
  const puncte = new Map<string, Punct>();
  for (const t of taieturi) {
    if (!esteContur(t)) continue;
    const gaura = t.tip === 'profil' && t.latura === 'interior' && t.adancime >= grosime - EPS_FOAIE;
    if (!gaura && puncte.has(t.instanta)) continue;
    const c = conturElement(t);
    const p = c.varfuri[0]?.p;
    if (p && !puncte.has(t.instanta)) puncte.set(t.instanta, p);
    if (gaura && c.inchis) gauri.push({ t, contur: c, cutie: cutieContur(c) });
  }
  const cuprinse = new Map<string, X[]>();
  if (gauri.length === 0) return { cuprinse, complet: true };
  let ramas = buget;
  for (const [instanta, p] of puncte) {
    const aici: X[] = [];
    for (const g of gauri) {
      if (g.t.instanta === instanta || p.x < g.cutie.minX || p.x > g.cutie.maxX || p.y < g.cutie.minY || p.y > g.cutie.maxY) continue;
      ramas -= g.contur.varfuri.length;
      if (ramas < 0) return { cuprinse, complet: false };
      if (inRegiune(p, [g.contur])) aici.push(g.t);
    }
    if (aici.length > 0) cuprinse.set(instanta, aici);
  }
  return { cuprinse, complet: true };
}

/** Câte găuri prin foaie ale altor instanțe cuprind fiecare instanță (lipsă = niciuna): nivelul cuibăririi. */
export function cuibariri(
  taieturi: readonly TaieturaGaura[], grosime: number, buget?: number,
): { readonly adancimi: ReadonlyMap<string, number>; readonly complet: boolean } {
  const { cuprinse, complet } = gauriCareCuprind(taieturi, grosime, buget);
  return { adancimi: new Map([...cuprinse].map(([i, l]) => [i, l.length] as const)), complet };
}

/**
 * Tăieturile foii (în ordinea de azi, `taieturiFoaie`), cu fiecare piesă înaintea găurilor care o cuprind: sortate stabil după
 * nivelul cuibăririi, descrescător; cele pentru care `laUrma` e adevărat (despărțirile foii) rămân la capăt, în ordinea lor.
 */
export function cuPieseleInainteaGaurilor<X extends TaieturaGaura>(taieturi: readonly X[], grosime: number, laUrma: (t: X) => boolean): X[] {
  const { adancimi } = cuibariri(taieturi, grosime);
  if (adancimi.size === 0) return [...taieturi];
  const cheie = (t: X): number => (laUrma(t) ? Number.POSITIVE_INFINITY : -(adancimi.get(t.instanta) ?? 0));
  return taieturi.map((t, i) => ({ t, i })).sort((a, b) => cheie(a.t) - cheie(b.t) || a.i - b.i).map((x) => x.t);
}
