/**
 * ORACOLUL pieselor din găuri (feliile 28.9↑g-7 și 28.9↑g-8; ADR 0133, precizările din 27.12 și din 02.01), scris din textul
 * ADR-ului, cu geometria regiunii (`regiune.ts`), fără importuri din `src/`:
 * - o gaură prin foaie e un inel „gol” (o tăietură de profil pe interior, pe un contur închis) a cărui cea mai adâncă operație
 *   pe interior ajunge la grosimea foii, la rotunjirea postului în mm (3 zecimale: cel mult 0,0005 sub grosime);
 * - o tăietură (un element al unei instanțe, `idLume`) stă într-o gaură dacă punctul conturului ei (`Contur.punct`) e strict
 *   înăuntrul găurii, oricare ar fi instanța găurii, și aceeași (insula din gaura propriei piese), afară de gaura pe același
 *   element; nivelul ei = în câte asemenea găuri stă;
 * - o cale deschisă (felia 28.9↑g-9; ADR 0133, precizarea din 02.01) stă într-o gaură dacă ORICARE punct al ei e în gaură: se
 *   judecă pe punctele primitivelor ei, la cel mult `PAS_CALE_O` de-a lungul lor (o gravură care pleacă de pe ramă și intră în
 *   gaură e în gaură);
 * - 15 (NOUĂ): după eticheta unei găuri prin foaie, nicio etichetă a unei tăieturi pe care gaura o cuprinde (piesa s-ar decupa
 *   dintr-o bucată deja eliberată); câte o încălcare pe pereche (tăietura, gaura);
 * - §8 (ADR 0037, amendat): ordinea așteptată e cea a claselor, cu tăieturile cele mai adânc cuibărite întâi (nivelul,
 *   descrescător, stabil), iar despărțirile (clasa 3) la urmă.
 * ALEGERE: un element fără contur nu are punct, deci nu stă în nicio gaură. Tăieturile care nu sunt profile (buzunarul,
 * V-carve-ul: o regiune, nu un contur al unui element) nu sunt judecate aici.
 */
import type { EtichetaActiva } from './sens.ts';
import { lungime, punctLa, type Contur, type Pt, type Regiune } from './regiune.ts';
import type { TaieturaV10O } from './document.v10.ts';

/** O gaură prin foaie: elementul ei, instanța și conturul, în lume. */
export type GauraPrinO = { readonly idLume: string; readonly instanta: string; readonly contur: Contur };

/** „Prin foaie”, la rotunjirea postului în mm: cel mult o jumătate din ultima zecimală (0,001) sub grosime. */
const TOL_GROSIME = 5e-4;
const instantaDe = (idLume: string): string => idLume.slice(0, idLume.indexOf('/'));

/** Găurile prin foaie ale regiunii (antetul). */
export function gauriPrinFoaieO(reg: Regiune, grosime: number): GauraPrinO[] {
  const rez: GauraPrinO[] = [];
  for (const inel of reg.inele) {
    if (inel.rol !== 'gol') continue;
    const adancimi = reg.taieturi.get(inel.idLume)?.laturi.get('interior') ?? [];
    if (adancimi.some((d) => d >= grosime - TOL_GROSIME)) rez.push({ idLume: inel.idLume, instanta: instantaDe(inel.idLume), contur: inel.contur });
  }
  return rez;
}

/** Pasul punctelor pe primitivele unei căi deschise (mai mic decât al aplicației, 0,5 mm: nicio trecere reală nu-l scapă). */
const PAS_CALE_O = 0.25;

/** Punctele fiecărei tăieturi, în ordinea regiunii: al unui contur închis, punctul lui; al unei căi deschise, toate punctele ei. */
function puncteO(reg: Regiune): Map<string, Pt[]> {
  const rez = new Map<string, Pt[]>();
  for (const [idLume, t] of reg.taieturi) {
    if (!t.contur) continue;
    if (!t.contur.deschis) { rez.set(idLume, [t.contur.punct]); continue; }
    const ps: Pt[] = [t.contur.punct];
    for (const q of t.contur.primitive) {
      const L = lungime(q);
      const n = Math.max(1, Math.ceil(L / PAS_CALE_O));
      for (let k = 1; k <= n; k++) ps.push(punctLa(q, (L * k) / n));
    }
    rez.set(idLume, ps);
  }
  return rez;
}

/** Găurile în care stă fiecare tăietură (cheia: `idLume`), afară de gaura pe același element; lipsă = niciuna. */
export function gauriCareCuprindO(reg: Regiune, grosime: number): Map<string, GauraPrinO[]> {
  const gauri = gauriPrinFoaieO(reg, grosime);
  const rez = new Map<string, GauraPrinO[]>();
  for (const [idLume, ps] of puncteO(reg)) {
    const aici = gauri.filter((g) => g.idLume !== idLume && ps.some((p) => g.contur.contine(p)));
    if (aici.length > 0) rez.set(idLume, aici);
  }
  return rez;
}

/** 15: nicio etichetă a unei tăieturi după eticheta unei găuri prin foaie care o cuprinde. */
export function verificaPieseInGauriO(
  etichete: readonly EtichetaActiva[], reg: Regiune, grosime: number,
): Array<{ readonly invarianta: 15; readonly linia: number; readonly mesaj: string }> {
  const cuprind = gauriCareCuprindO(reg, grosime);
  if (cuprind.size === 0) return [];
  const gauri = new Set(gauriPrinFoaieO(reg, grosime).map((g) => g.idLume));
  const taiata = new Map<string, number>();
  const spuse = new Set<string>();
  const rez: Array<{ readonly invarianta: 15; readonly linia: number; readonly mesaj: string }> = [];
  for (const e of etichete) {
    const et = e.eticheta;
    if (!et) continue;
    for (const g of cuprind.get(et.idLume) ?? []) {
      const l = taiata.get(g.idLume);
      if (l === undefined || spuse.has(`${et.idLume}|${g.idLume}`)) continue;
      spuse.add(`${et.idLume}|${g.idLume}`);
      rez.push({
        invarianta: 15, linia: e.linia,
        mesaj: `piesa din gaură: ${et.idLume} (instanța ${instantaDe(et.idLume)}) se taie după gaura ${g.idLume} (linia ${l}), care o cuprinde: piesa s-ar decupa dintr-o bucată deja eliberată`,
      });
    }
    if (et.latura === 'interior' && gauri.has(et.idLume) && et.adancime >= grosime - TOL_GROSIME && !taiata.has(et.idLume)) taiata.set(et.idLume, e.linia);
  }
  return rez;
}

/** §8, amendat (antetul): ordinea claselor, cu tăieturile cele mai adânc cuibărite întâi; despărțirile la urmă. */
export function ordineCuGauriO(ord: readonly TaieturaV10O[], reg: Regiune, grosime: number): TaieturaV10O[] {
  const cuprind = gauriCareCuprindO(reg, grosime);
  if (cuprind.size === 0) return [...ord];
  const nivel = (t: TaieturaV10O): number => (t.clasa === 3 ? Number.POSITIVE_INFINITY : -(cuprind.get(t.idLume)?.length ?? 0));
  return ord.map((t, i) => ({ t, i })).sort((a, b) => nivel(a.t) - nivel(b.t) || a.i - b.i).map((x) => x.t);
}
