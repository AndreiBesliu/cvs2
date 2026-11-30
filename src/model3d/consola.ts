/**
 * Consola treptelor unei plase, pentru imprimantă (ADR 0342, feliile 3.Cs și 3.Ct): treptele din `sectiuni.ts`, cu lărgirea
 * stratului de dedesubt prin offsetul lui Cavalier. Stă separat de secțiuni ca workerul care face vectorii piesei în foaie
 * (doar secțiunile, treptele și umbra) să nu aducă offsetul; aici îl aduce doar feliatorul imprimantei (felia 3.Cu).
 */
import { inverseaza, inSensTrigonometric, type Contur } from '../geom/contur.ts';
import { offsetFigura } from '../geom/offset.ts';
import { trepte, type Largire, type Trepte } from './sectiuni.ts';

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

/** Treptele plasei, cu prima consolă: un strat care iese din cel de dedesubt lărgit cu `toleranta` (mm), ori care stă peste un gol. */
export function treptePrint(T: Float32Array | Float64Array, o: { readonly strat: number; readonly toleranta: number }): Trepte {
  return trepte(T, { strat: o.strat, consola: { toleranta: o.toleranta, largeste: largesteCuOffset } });
}
