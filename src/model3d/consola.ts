/**
 * Consola treptelor unei plase, pentru imprimantă (ADR 0342, feliile 3.Cs și 3.Ct): treptele din `sectiuni.ts`, cu lărgirea
 * stratului de dedesubt prin offsetul lui Cavalier. Stă separat de secțiuni ca workerul care face vectorii piesei în foaie
 * (doar secțiunile, treptele și umbra) să nu aducă offsetul; aici îl aduce doar feliatorul imprimantei (felia 3.Cu).
 */
import { arieCuSemn, inverseaza, inSensTrigonometric, type Contur } from '../geom/contur.ts';
import { offsetFigura } from '../geom/offset.ts';
import { EPS_ARIE, reuniune, trepte, type Consola, type Treapta3D, type Trepte } from './sectiuni.ts';

/**
 * Lărgirea unei regiuni cu `d` (mm), pentru consolă: contururile ei lărgite (exteriorul trigonometric, golurile orare), ori
 * motivul refuzului. Aici, offsetul lui Cavalier (`largesteCuOffset`); o probă poate da alta.
 */
export type Largire = (contururi: readonly Contur[], d: number) =>
  { readonly ok: true; readonly contururi: readonly Contur[] } | { readonly ok: false; readonly detaliu: string };

/** Cât se poate abate un contur simplificat de cel adevărat (mm): ține offsetul lui Cavalier departe de segmentele minuscule. */
const EPS_SIMPLIFICARE = 0.002;

/**
 * Conturul (doar linii) fără vârfurile care se abat sub `EPS_SIMPLIFICARE` de coarda vecinilor (Douglas–Peucker, pe buclă,
 * pornit din vârful 0 și din cel mai depărtat de el). Ce scoate rămâne la cel mult atât de contur: o toleranță de 0,2 mm
 * nu simte diferența.
 */
function simplifica(c: Contur): Contur {
  const p = c.varfuri.map((v) => v.p), n = p.length;
  if (n <= 4) return c;
  const pastrat = new Uint8Array(n);
  let departe = 0, dmax = -1;
  for (let i = 1; i < n; i++) { const d = Math.hypot(p[i]!.x - p[0]!.x, p[i]!.y - p[0]!.y); if (d > dmax) { dmax = d; departe = i; } }
  pastrat[0] = 1; pastrat[departe] = 1;
  const stiva: [number, number][] = [[0, departe], [departe, n]];
  while (stiva.length > 0) {
    const [a, b] = stiva.pop()!;
    const A = p[a]!, B = p[b % n]!, dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy);
    let k = -1, dk = EPS_SIMPLIFICARE;
    for (let i = a + 1; i < b; i++) {
      const q = p[i]!, d = l > 0 ? Math.abs((q.x - A.x) * dy - (q.y - A.y) * dx) / l : Math.hypot(q.x - A.x, q.y - A.y);
      if (d > dk) { dk = d; k = i; }
    }
    if (k < 0) continue;
    pastrat[k] = 1;
    stiva.push([a, k], [k, b]);
  }
  const varfuri = c.varfuri.filter((_, i) => pastrat[i]);
  return varfuri.length >= 3 ? { inchis: true, varfuri } : c;
}

/** Lărgirea cu offsetul lui Cavalier, după simplificare: exteriorul trigonometric, golurile orare. */
export const largesteCuOffset: Largire = (contururi, d) => {
  const larg = offsetFigura(contururi.map(simplifica), d);
  if (!larg.ok) return { ok: false, detaliu: larg.motiv };
  return { ok: true, contururi: larg.regiuni.flatMap((r) => [inSensTrigonometric(r.exterior), ...r.gauri.map((g) => inverseaza(inSensTrigonometric(g)))]) };
};

export type ConsolaTrepte =
  | { readonly ok: true; readonly consola: Consola | null }
  | { readonly ok: false; readonly motiv: 'normalizare' | 'offset'; readonly z: number; readonly detaliu?: string };

/**
 * Prima consolă a unei liste de trepte (de jos în sus, felia 3.Cu-1): o treaptă care stă peste un gol (începe mai sus decât
 * se termină cea de dedesubt), ori care iese din cea de dedesubt lărgită cu `toleranta` (mm) cu mai mult de `EPS_ARIE`. Z-ul
 * consolei e mijlocul primului ei strat (de grosimea `strat`), aria, ce iese din lărgire. Într-o treaptă straturile sunt
 * egale, deci ajung treptele vecine: plasa nu se mai taie o dată.
 */
export function consolaIntre(t: readonly Treapta3D[], o: { readonly strat: number; readonly toleranta: number; readonly largeste: Largire }): ConsolaTrepte {
  for (let i = 1; i < t.length; i++) {
    const jos = t[i - 1]!, sus = t[i]!, z = sus.z0 + Math.min(o.strat, sus.z1 - sus.z0) / 2;
    if (sus.z0 > jos.z1 + 1e-9) return { ok: true, consola: { z, arie: sus.arie } };
    const u = reuniune(jos.contururi, sus.contururi);
    if (!u.ok) return { ok: false, motiv: 'normalizare', z, detaliu: u.detaliu };
    if (u.arie - jos.arie <= EPS_ARIE) continue;
    const larg = o.largeste(jos.contururi, o.toleranta);
    if (!larg.ok) return { ok: false, motiv: 'offset', z, detaliu: larg.detaliu };
    const arieLarga = larg.contururi.reduce((a, c) => a + arieCuSemn(c), 0);
    const ul = reuniune(larg.contururi, sus.contururi);
    if (!ul.ok) return { ok: false, motiv: 'normalizare', z, detaliu: ul.detaliu };
    if (ul.arie - arieLarga > EPS_ARIE) return { ok: true, consola: { z, arie: ul.arie - arieLarga } };
  }
  return { ok: true, consola: null };
}

/**
 * Treptele plasei, cu prima consolă (`consolaIntre`): un strat care iese din cel de dedesubt lărgit cu `toleranta` (mm), ori
 * care stă peste un gol. Cu `strat1`, primul strat are grosimea lui (ca la feliatorul imprimantei).
 */
export function treptePrint(T: Float32Array | Float64Array, o: { readonly strat: number; readonly strat1?: number; readonly toleranta: number }): Trepte {
  const r = trepte(T, { strat: o.strat, ...(o.strat1 === undefined ? {} : { strat1: o.strat1 }) });
  if (!r.ok) return r;
  const c = consolaIntre(r.trepte, { strat: o.strat, toleranta: o.toleranta, largeste: largesteCuOffset });
  if (!c.ok) return { ok: false, motiv: c.motiv, z: c.z, ...(c.detaliu === undefined ? {} : { detaliu: c.detaliu }) };
  return { ...r, consola: c.consola };
}
