/**
 * Oracolul sculpturii reliefului (ADR 0381 §1–§3), pe hârtie, fără importuri din `src/`: căderile pensulei, distanța de la un
 * punct la tușă (linia frântă), valoarea pensulelor pe o celulă și cele trei cazuri cu răspuns cunoscut (treapta netezită cu
 * media pe pătrat, panta întinsă înainte cu raza, ștergerea spre dedesubt). Scris din ADR, nu din cod: distanța e luată pe altă
 * cale (cel mai apropiat punct prin unghiuri, nu prin proiecția limitată), iar media pe pătrat se numără celulă cu celulă.
 */

export type CadereO = 'neteda' | 'sferica' | 'liniara' | 'plata';

/** f(u) din ADR 0381 §1 (0 de la u = 1 încolo). */
export function cadereO(c: CadereO, u: number): number {
  if (u >= 1) return 0;
  if (c === 'neteda') return (1 - u * u) * (1 - u * u);
  if (c === 'sferica') return Math.sqrt(1 - u * u);
  if (c === 'liniara') return 1 - u;
  return 1;
}

/**
 * Distanța de la (px, py) la segmentul AB: dacă unghiurile de la A și de la B sunt amândouă cel mult drepte (produsele scalare
 * nenegative), distanța la dreaptă (aria dublă împărțită la lungime); altfel, la capătul mai apropiat.
 */
export function distantaSegmentO(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const lx = bx - ax, ly = by - ay, l = Math.hypot(lx, ly);
  if (l === 0) return Math.hypot(px - ax, py - ay);
  const la = (px - ax) * lx + (py - ay) * ly, lb = (px - bx) * -lx + (py - by) * -ly;
  if (la >= 0 && lb >= 0) return Math.abs(lx * (py - ay) - ly * (px - ax)) / l;
  return Math.min(Math.hypot(px - ax, py - ay), Math.hypot(px - bx, py - by));
}

/** Distanța de la (px, py) la tușa dată prin puncte (x0, y0, x1, y1, …): cea mai mică, pe segmente; un punct singur, discul. */
export function distantaTusaO(px: number, py: number, puncte: readonly number[]): number {
  if (puncte.length === 2) return Math.hypot(px - puncte[0]!, py - puncte[1]!);
  let d = Infinity;
  for (let k = 0; k + 3 < puncte.length; k += 2) {
    d = Math.min(d, distantaSegmentO(px, py, puncte[k]!, puncte[k + 1]!, puncte[k + 2]!, puncte[k + 3]!));
  }
  return d;
}

/** Ponderea α = t · f(d / R) (0 dincolo de rază). */
export function ponderaO(t: number, c: CadereO, d: number, R: number): number {
  return t * cadereO(c, d / R);
}

/**
 * Adaugă (semn +1) sau scoate (−1) pe o celulă cu valoarea z (null: gol), la distanța d: ẑ ± h · α, golul citit ca 0 doar pe un
 * strat care adună sau scade (`golCaZero`); dincolo de rază, celula rămâne cum era.
 */
export function adaugaO(z: number | null, golCaZero: boolean, semn: 1 | -1, h: number, t: number, c: CadereO, d: number, R: number): number | null {
  if (d >= R) return z;
  if (z === null && !golCaZero) return null;
  return (z ?? 0) + semn * h * ponderaO(t, c, d, R);
}

/** k din ADR 0381 §2: min(64, max(1, round(R / (2c)))). */
export function kNetezireO(R: number, c: number): number {
  return Math.min(64, Math.max(1, Math.round(R / (2 * c))));
}

/**
 * Treapta verticală netezită (ADR 0381 §3): coloanele i < i0 la H, restul la 0; media pe pătratul (2k + 1)² al coloanei i,
 * departe de marginea grilei, numărată coloană cu coloană.
 */
export function treaptaNetezitaO(H: number, i0: number, k: number, i: number): number {
  let s = 0;
  for (let q = i - k; q <= i + k; q++) s += q < i0 ? H : 0;
  return s / (2 * k + 1);
}

/** Panta z = a · x întinsă (plată, tăria 1) cu tușa de-a lungul lui x: a · (x − min(σ, R)). */
export function pantaIntinsaO(a: number, x: number, sigma: number, R: number): number {
  return a * (x - Math.min(sigma, R));
}

/** Ștergerea spre ținta T, cu ponderea α: ẑ + α · (T − ẑ); spre dedesubt, cu α ≥ 1, golul (null). */
export function stergeO(z: number, alfa: number, T: number, dedesubt: boolean): number | null {
  if (dedesubt && alfa >= 1) return null;
  return z + alfa * (T - z);
}

/** Toleranța egalității dintre două segmente (ADR 0381 §1, completarea din 22.A↑-2): distanțele la cel mult 10⁻⁹ mm. */
export const EGALITATE_O = 1e-9;

/**
 * Segmentul tușei cel mai apropiat de (px, py), cu regula din ADR 0381 §1: discul primului punct, apoi segmentele în ordine
 * (cele de lungime 0 sărite); un segment ia locul celui de până la el doar dacă e mai aproape cu mai mult de 10⁻⁹ mm, deci la
 * egalitate primul câștigă. Întoarce distanța, σ (lungimea tușei până la piciorul perpendicularei, ori capătul) și direcția
 * segmentului câștigător (0 pe disc). Distanța pe altă cale decât în cod: unghiurile de la capete (`distantaSegmentO`); piciorul
 * e exact capătul când unghiul de la el e obtuz. Cu raza dată, în lanț intră doar discul și segmentele la mai puțin de
 * R + 10⁻⁹ mm (completarea din 22.A↑-3): unul mai departe nu ține locul nimănui (distanța întoarsă: Infinity, dacă niciunul).
 */
export function celMaiApropiatO(px: number, py: number, puncte: readonly number[], raza?: number): { readonly d: number; readonly sigma: number; readonly ux: number; readonly uy: number } {
  const inLant = (d: number): boolean => raza === undefined || d < raza + EGALITATE_O;
  const d0 = Math.hypot(px - puncte[0]!, py - puncte[1]!);
  let best = { d: inLant(d0) ? d0 : Infinity, sigma: 0, ux: 0, uy: 0 }, L = 0;
  for (let k = 0; k + 3 < puncte.length; k += 2) {
    const ax = puncte[k]!, ay = puncte[k + 1]!, bx = puncte[k + 2]!, by = puncte[k + 3]!, lx = bx - ax, ly = by - ay, l = Math.hypot(lx, ly);
    if (l === 0) continue;
    const la = (px - ax) * lx + (py - ay) * ly, lb = (px - bx) * -lx + (py - by) * -ly;
    const t = la <= 0 ? 0 : lb <= 0 ? 1 : la / (l * l);
    const d = distantaSegmentO(px, py, ax, ay, bx, by);
    if (inLant(d) && d < best.d - EGALITATE_O) best = { d, sigma: L + t * l, ux: lx / l, uy: ly / l };
    L += l;
  }
  return best;
}

/**
 * Biliniarul întinderii (ADR 0381 §2, completat în 22.A↑-2): punctul adus întâi în dreptunghiul centrelor celulelor (deci în afara
 * grilei, valoarea marginii se prelungește), apoi media celor patru centre vecine cu ponderile lor, doar pe cele pline
 * (renormalizată); toate goale: gol (NaN). `Z(i, j)` dă valoarea celulei, NaN pentru gol.
 */
export function biliniarO(Z: (i: number, j: number) => number, nx: number, ny: number, c: number, x: number, y: number): number {
  const fx = Math.min(nx - 1, Math.max(0, x / c - 0.5)), fy = Math.min(ny - 1, Math.max(0, y / c - 0.5));
  const i0 = Math.floor(fx), j0 = Math.floor(fy), wx = fx - i0, wy = fy - j0;
  let s = 0, w = 0;
  for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
    const ww = (di ? wx : 1 - wx) * (dj ? wy : 1 - wy), i = i0 + di, j = j0 + dj;
    if (ww === 0 || i >= nx || j >= ny) continue;
    const z = Z(i, j);
    if (z !== z) continue;
    s += ww * z;
    w += ww;
  }
  return w > 0 ? s / w : NaN;
}

/**
 * Întinderea pe celula (i, j) a grilei `v` (ADR 0381 §2): segmentul câștigător (`celMaiApropiatO`), q = p − min(σ, R) · u, valoarea
 * ẑ + α · (Z(q) − ẑ); golul citit ca 0 doar pe un strat care adună sau scade, rămas gol când iese exact 0; Z(q) gol: celula rămâne.
 */
export function intindeO(
  v: ArrayLike<number>, nx: number, ny: number, c: number, golCaZero: boolean,
  p: { readonly raza: number; readonly taria: number; readonly cadere: CadereO }, puncte: readonly number[], i: number, j: number,
): number {
  const px = (i + 0.5) * c, py = (j + 0.5) * c, z = v[j * nx + i]!, gol = z !== z;
  const b = celMaiApropiatO(px, py, puncte, p.raza);
  if (!(b.d < p.raza)) return z;
  if (gol && !golCaZero) return NaN;
  const Z = (a: number, e: number): number => { const w = v[e * nx + a]!; return w === w ? w : golCaZero ? 0 : NaN; };
  const s = Math.min(b.sigma, p.raza), zq = biliniarO(Z, nx, ny, c, px - s * b.ux, py - s * b.uy);
  if (zq !== zq) return z;
  const zh = gol ? 0 : z, r = zh + ponderaO(p.taria, p.cadere, b.d, p.raza) * (zq - zh);
  return gol && r === 0 ? NaN : r;
}
