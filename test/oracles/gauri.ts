/**
 * ORACOLUL pieselor din găuri (felia 28.9↑g-7; ADR 0133, precizarea din 27.12), scris din textul ADR-ului, cu geometria
 * regiunii (`regiune.ts`), fără importuri din `src/`:
 * - o gaură prin foaie e un inel „gol” (o tăietură de profil pe interior, pe un contur închis) a cărui cea mai adâncă operație
 *   pe interior ajunge la grosimea foii (± 1e-6);
 * - o instanță stă într-o gaură a altei instanțe dacă punctul primei ei tăieturi (al conturului ei, `Contur.punct`, în ordinea
 *   regiunii) e strict înăuntrul găurii; nivelul ei = în câte asemenea găuri stă;
 * - 15 (NOUĂ): după eticheta unei găuri prin foaie, nicio etichetă a unei instanțe pe care gaura o cuprinde (piesa s-ar decupa
 *   dintr-o bucată deja eliberată); câte o încălcare pe pereche (instanța, gaura);
 * - §8 (ADR 0037, amendat): ordinea așteptată e cea a claselor, cu instanțele cele mai adânc cuibărite întâi (nivelul,
 *   descrescător, stabil), iar despărțirile (clasa 3) la urmă.
 * ALEGERE: o instanță fără nicio tăietură cu contur nu are punct, deci nu stă în nicio gaură.
 */
import type { EtichetaActiva } from './sens.ts';
import type { Contur, Pt, Regiune } from './regiune.ts';
import type { TaieturaV10O } from './document.v10.ts';

/** O gaură prin foaie: elementul ei, instanța și conturul, în lume. */
export type GauraPrinO = { readonly idLume: string; readonly instanta: string; readonly contur: Contur };

const TOL_GROSIME = 1e-6;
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

/** Punctul fiecărei instanțe: al conturului primei ei tăieturi, în ordinea regiunii. */
function puncteO(reg: Regiune): Map<string, Pt> {
  const rez = new Map<string, Pt>();
  for (const [idLume, t] of reg.taieturi) {
    const inst = instantaDe(idLume);
    if (!rez.has(inst) && t.contur) rez.set(inst, t.contur.punct);
  }
  return rez;
}

/** Găurile (ale altor instanțe) în care stă fiecare instanță; lipsă = niciuna. */
export function gauriCareCuprindO(reg: Regiune, grosime: number): Map<string, GauraPrinO[]> {
  const gauri = gauriPrinFoaieO(reg, grosime);
  const rez = new Map<string, GauraPrinO[]>();
  for (const [inst, p] of puncteO(reg)) {
    const aici = gauri.filter((g) => g.instanta !== inst && g.contur.contine(p));
    if (aici.length > 0) rez.set(inst, aici);
  }
  return rez;
}

/** 15: nicio etichetă a unei instanțe după eticheta unei găuri prin foaie care o cuprinde. */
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
    const inst = instantaDe(et.idLume);
    for (const g of cuprind.get(inst) ?? []) {
      const l = taiata.get(g.idLume);
      if (l === undefined || spuse.has(`${inst}|${g.idLume}`)) continue;
      spuse.add(`${inst}|${g.idLume}`);
      rez.push({
        invarianta: 15, linia: e.linia,
        mesaj: `piesa din gaură: ${et.idLume} (instanța ${inst}) se taie după gaura ${g.idLume} (linia ${l}), care o cuprinde: piesa s-ar decupa dintr-o bucată deja eliberată`,
      });
    }
    if (et.latura === 'interior' && gauri.has(et.idLume) && et.adancime >= grosime - TOL_GROSIME && !taiata.has(et.idLume)) taiata.set(et.idLume, e.linia);
  }
  return rez;
}

/** §8, amendat (antetul): ordinea claselor, cu instanțele cele mai adânc cuibărite întâi; despărțirile la urmă. */
export function ordineCuGauriO(ord: readonly TaieturaV10O[], reg: Regiune, grosime: number): TaieturaV10O[] {
  const cuprind = gauriCareCuprindO(reg, grosime);
  if (cuprind.size === 0) return [...ord];
  const nivel = (t: TaieturaV10O): number => (t.clasa === 3 ? Number.POSITIVE_INFINITY : -(cuprind.get(t.instanta)?.length ?? 0));
  return ord.map((t, i) => ({ t, i })).sort((a, b) => nivel(a.t) - nivel(b.t) || a.i - b.i).map((x) => x.t);
}
