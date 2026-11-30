/**
 * Vectorii unei plase așezate (ADR 0342, felia 3.Ct): ce iese în foaie dintr-o piesă 3D aleasă cu „Vectori” în fereastra
 * Importă. Plasa vine în mm, cu colțul de jos al cutiei în 0 (`asaza`), iar contururile ies în același sistem:
 * - `trepte` (implicit, răspunsul 2 al owner-ului): câte un grup pe fiecare treaptă (`trepte` din `sectiuni.ts`, fără consolă);
 * - `umbra`: conturul văzut de sus, un singur grup pe toată înălțimea;
 * - `sectiune`: secțiunea la o înălțime, ținută în plasă (cel puțin mijlocul primului strat, cel mult al ultimului).
 */
import type { Contur } from '../geom/contur.ts';
import { sectiune, trepte, umbra } from './sectiuni.ts';

export type FelVectori = 'trepte' | 'umbra' | 'sectiune';
export const FELURI_VECTORI: readonly FelVectori[] = ['trepte', 'umbra', 'sectiune'];

/** Un grup de contururi și înălțimile lui (mm): la trepte, treapta; la secțiune, z0 = z1 = înălțimea ei. */
export type GrupVectori = { readonly z0: number; readonly z1: number; readonly contururi: readonly Contur[] };

export type Vectori =
  | { readonly ok: true; readonly grupuri: readonly GrupVectori[] }
  | { readonly ok: false; readonly motiv: 'deschisa' | 'normalizare'; readonly z?: number; readonly detaliu?: string };

/** `strat1`: grosimea primului strat al treptelor (ca la feliatorul imprimantei, felia 3.Cu-1); lipsă, `strat`. */
export type CerereVectori = { readonly fel: FelVectori; readonly strat: number; readonly strat1?: number; readonly z?: number };

export function vectoriPlasei(T: Float32Array | Float64Array, o: CerereVectori): Vectori {
  let zmax = 0;
  for (let k = 2; k < T.length; k += 3) if (T[k]! > zmax) zmax = T[k]!;
  if (o.fel === 'trepte') {
    const r = trepte(T, { strat: o.strat, ...(o.strat1 === undefined ? {} : { strat1: o.strat1 }) });
    if (!r.ok) return { ok: false, motiv: r.motiv === 'deschisa' ? 'deschisa' : 'normalizare', z: r.z, ...(r.detaliu === undefined ? {} : { detaliu: r.detaliu }) };
    return { ok: true, grupuri: r.trepte.map((t) => ({ z0: t.z0, z1: t.z1, contururi: t.contururi })) };
  }
  if (o.fel === 'umbra') {
    const r = umbra(T, { strat: o.strat });
    return r.ok ? { ok: true, grupuri: r.contururi.length ? [{ z0: 0, z1: zmax, contururi: r.contururi }] : [] } : r;
  }
  const jum = Math.min(o.strat, zmax) / 2, z = Math.min(Math.max(o.z ?? zmax / 2, jum), zmax - jum);
  const r = sectiune(T, z);
  if (!r.ok) return { ...r, z };
  return { ok: true, grupuri: r.contururi.length ? [{ z0: z, z1: z, contururi: r.contururi }] : [] };
}
