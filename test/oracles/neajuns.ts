/**
 * Oracolul „prea îngust pentru freză” (ADR 0393 §1, §3, felia 21.B↑b), scris doar din ADR, fără importuri din `src/`: forța
 * brută după definiție, pe grile mici.
 *
 * Câmpul are valorile în centrele celulelor (NaN = baza modelului, 0). Freza, cu raza R și silueta h(r) (cât urcă suprafața ei
 * deasupra vârfului la raza r ≤ R), stă cu centrul în orice centru de celulă, și în afara grilei, cât ajunge la ea. Coborâtă în q,
 * vârful ei e la CL(q) = max [z(c) − h(|c − q|)] peste celulele c ale grilei cu |c − q| ≤ R. Suprafața lăsată în p e
 * C(p) = min [CL(q) + h(|p − q|)] peste pozițiile q cu |p − q| ≤ R; restul e C(p) − z(p).
 */

/** Freza oracolului: plata, bila, V-ul (unghiul inclus, vârful plat ca diametru), toroidala (raza colțului). */
export type FrezaO =
  | { readonly fel: 'plata'; readonly raza: number }
  | { readonly fel: 'bila'; readonly raza: number }
  | { readonly fel: 'v'; readonly raza: number; readonly unghi: number; readonly varf: number }
  | { readonly fel: 'toroidala'; readonly raza: number; readonly colt: number };

/** Silueta frezei pe hârtie: cât urcă la raza r (r ≤ R). */
export function urcareO(f: FrezaO, r: number): number {
  switch (f.fel) {
    case 'plata': return 0;
    case 'bila': return f.raza - Math.sqrt(f.raza * f.raza - r * r);
    case 'toroidala': {
      const plat = f.raza - f.colt;
      if (r <= plat) return 0;
      const w = r - plat;
      return f.colt - Math.sqrt(f.colt * f.colt - w * w);
    }
    case 'v': {
      const v = f.varf / 2;
      return r <= v ? 0 : (r - v) / Math.tan((f.unghi / 2) * (Math.PI / 180));
    }
  }
}

/** Restul pe fiecare celulă a grilei nx × ny de celulă c (rând cu rând, j în sus). */
export function restO(z: ArrayLike<number>, nx: number, ny: number, c: number, f: FrezaO): Float64Array {
  const R = f.raza, m = Math.floor(R / c) + 1;
  const val = (i: number, j: number): number => { const v = z[j * nx + i]!; return Number.isNaN(v) ? 0 : v; };
  // CL pe pozițiile din grilă și din jurul ei, până la m celule.
  const W = nx + 2 * m, H = ny + 2 * m, CL = new Float64Array(W * H).fill(-Infinity);
  for (let qj = -m; qj < ny + m; qj++) {
    for (let qi = -m; qi < nx + m; qi++) {
      let cl = -Infinity;
      for (let j = Math.max(0, qj - m); j <= Math.min(ny - 1, qj + m); j++) {
        for (let i = Math.max(0, qi - m); i <= Math.min(nx - 1, qi + m); i++) {
          const d = Math.hypot((i - qi) * c, (j - qj) * c);
          if (d > R) continue;
          const t = val(i, j) - urcareO(f, d);
          if (t > cl) cl = t;
        }
      }
      CL[(qj + m) * W + qi + m] = cl;
    }
  }
  const rest = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      let C = Infinity;
      for (let qj = j - m; qj <= j + m; qj++) {
        for (let qi = i - m; qi <= i + m; qi++) {
          const d = Math.hypot((i - qi) * c, (j - qj) * c);
          if (d > R) continue;
          const t = CL[(qj + m) * W + qi + m]! + urcareO(f, d);
          if (t < C) C = t;
        }
      }
      rest[j * nx + i] = C - val(i, j);
    }
  }
  return rest;
}
