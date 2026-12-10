/**
 * Ordinea cotelor (ADR 0331 §3, felia 10.4↑u), pură: „Aliniază cotele” și „Depărtează cotele”, pe cotele liniare alese
 * (orizontală, verticală, aliniată), cu cel puțin două. Doar linia cotei se schimbă (`linie.d`), capetele rămân.
 *
 * - **Aliniază:** fiecare cotă aleasă ia distanța liniei față de punctele ei a primei alese (aceeași depărtare de formă).
 * - **Depărtează:** cotele paralele alese stau una după alta, la `pas` mm, de la formă în afară: „în afară” e partea în care
 *   stă linia primei alese față de punctele ei; cea mai apropiată de formă rămâne pe loc, celelalte vin după ea, în ordinea
 *   în care stăteau.
 */
import { punctAncora } from './cote.ts';
import { directii } from './desenCota.ts';
import type { Cota, FelCota } from './document.ts';
import type { ElementLume } from './lume.ts';

type Punct = { readonly x: number; readonly y: number };
type Liniar = 'orizontala' | 'verticala' | 'aliniata';
export type RezultatOrdine = { readonly ok: true; readonly cote: Cota[] } | { readonly ok: false; readonly motiv: 'putine' | 'paralele' };

const liniar = (f: FelCota | string): f is Liniar => f === 'orizontala' || f === 'verticala' || f === 'aliniata';
const scalar = (a: Punct, b: Punct): number => a.x * b.x + a.y * b.y;

type Linie = { readonly c: Cota; readonly a: Punct; readonly b: Punct; readonly u: Punct; readonly n: Punct };

/** Cotele liniare alese (în ordinea lui `ids`), cu punctele de acum și direcțiile lor. */
function liniare(cote: readonly Cota[], ids: readonly string[], lume: ReadonlyMap<string, ElementLume>): Linie[] {
  const r: Linie[] = [];
  for (const id of ids) {
    const c = cote.find((x) => x.id === id);
    const [pa, pb] = c?.puncte ?? [];
    if (!c || !pa || !pb || !liniar(c.fel)) continue;
    const a = punctAncora(pa, lume).p, b = punctAncora(pb, lume).p;
    const dir = directii(c.fel, a, b);
    if (dir) r.push({ c, a, b, ...dir });
  }
  return r;
}

const cuD = (c: Cota, d: number): Cota => ({ ...c, linie: { ...(c.linie ?? {}), d } });
const dDe = (c: Cota): number => (typeof c.linie?.d === 'number' ? c.linie.d : 0);

function aplica(cote: readonly Cota[], noi: ReadonlyMap<string, Cota>): Cota[] {
  return cote.map((c) => noi.get(c.id) ?? c);
}

/** Aliniază: distanța liniei primei cote liniare alese, pe toate celelalte. */
export function aliniazaCote(cote: readonly Cota[], ids: readonly string[], lume: ReadonlyMap<string, ElementLume>): RezultatOrdine {
  const l = liniare(cote, ids, lume);
  if (l.length < 2) return { ok: false, motiv: 'putine' };
  const d = dDe(l[0]!.c);
  return { ok: true, cote: aplica(cote, new Map(l.slice(1).map((x) => [x.c.id, cuD(x.c, d)]))) };
}

/** Depărtează: cotele paralele alese, una după alta la `pas` mm, de la formă în afară. */
export function departeazaCote(cote: readonly Cota[], ids: readonly string[], lume: ReadonlyMap<string, ElementLume>, pas: number): RezultatOrdine {
  const l = liniare(cote, ids, lume);
  if (l.length < 2) return { ok: false, motiv: 'putine' };
  const ref = l[0]!;
  if (l.some((x) => Math.abs(x.u.x * ref.u.y - x.u.y * ref.u.x) > 1e-9)) return { ok: false, motiv: 'paralele' };
  // Normala comună, spre partea în care stă linia primei cote față de punctele ei.
  const semn = dDe(ref.c) < 0 ? -1 : 1;
  const n = { x: ref.n.x * semn, y: ref.n.y * semn };
  // Pe n: unde stă linia fiecărei cote (mijlocul punctelor plus d pe normala ei) și unde e capătul cel mai dinafară al punctelor.
  const loc = l.map((x) => {
    const k = scalar(x.n, n); // ±1: normala cotei, în același sens cu n sau invers
    const mijloc = (scalar(x.a, n) + scalar(x.b, n)) / 2;
    return { x, k, mijloc, linie: mijloc + dDe(x.c) * k, forma: Math.max(scalar(x.a, n), scalar(x.b, n)) };
  });
  // De la formă în afară: întâi cea mai apropiată; la egalitate, ordinea alegerii.
  const ordonate = loc.map((v, i) => ({ v, i })).sort((p, q) => p.v.linie - q.v.linie || p.i - q.i).map((p) => p.v);
  const noi = new Map<string, Cota>();
  let pe = -Infinity;
  for (const v of ordonate) {
    // Prima rămâne; fiecare următoare, la pas după cea dinainte, dar niciodată peste capetele ei.
    const tinta = pe === -Infinity ? v.linie : Math.max(pe + pas, v.forma);
    noi.set(v.x.c.id, cuD(v.x.c, (tinta - v.mijloc) / v.k));
    pe = tinta;
  }
  return { ok: true, cote: aplica(cote, noi) };
}
