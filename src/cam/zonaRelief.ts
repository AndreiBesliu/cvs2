/**
 * Zonele finisării și degroșării pe un model 3D sau pe un relief (ADR 0350 §6, felia 20.1↑f-2): unde are voie centrul frezei.
 *
 * O zonă, cum o vede lucrarea (`ZonaCam`), e în lume: inele închise (citite par-impar, deci găurile și insulele sar), lărgite cu
 * `d` (conturul modelului; 0 la dreptunghi și vectori), cu regula marginii. Centrul frezei de rază R are voie la distanța cu semn
 * față de zona lărgită cel mult `prag`: −R la `inauntru` (discul frezei stă în zonă), 0 la `centru`, R la `trece`. Cu
 * e = d + prag, locul permis e:
 *
 * - e ≥ 0: interiorul inelelor, plus tot ce e la cel mult e de muchiile lor (capsulele muchiilor);
 * - e < 0: interiorul inelelor, minus tot ce e la mai puțin de −e de muchii.
 *
 * La d = 0 (dreptunghi, vectori) e exact. La conturul cu d > 0 și `inauntru`, e o margine de jos a locului permis (discul în zona
 * lărgită): poate tăia ceva mai puțin într-un colț concav strâmt, niciodată afară.
 *
 * Liniile finisării sunt drepte, deci pe fiecare linie locul permis e o reuniune de intervale, socotită exact: trecerile prin
 * muchii (par-impar) și intersecția dreptei cu fiecare capsulă (o mulțime convexă, deci un interval). Un punct al liniei se
 * păstrează doar într-un interval permis, iar două puncte vecine rămân legate doar în același interval: segmentul dintre ele e
 * permis tot (nu doar capetele). O linie se rupe în bucăți la marginea zonei; în afara ei freza nu taie nimic.
 */

/** Regula marginii zonei: discul frezei în zonă (implicit), centrul pe margine, sau discul care o atinge. */
export type MargineZona = 'inauntru' | 'centru' | 'trece';

/** O zonă în lume: inele închise (x0, y0, x1, y1, …, fără să repete primul vârf), lărgite cu `d` (mm, ≥ 0). */
export type ZonaCam = { readonly inele: readonly Float64Array[]; readonly d: number; readonly margine: MargineZona };

const EPS = 1e-12;

/** Pragul regulii marginii, pentru freza de rază R. */
function prag(m: MargineZona, R: number): number {
  return m === 'inauntru' ? -R : m === 'centru' ? 0 : R;
}

/**
 * Intervalul de parametri t ∈ ℝ al dreptei P(t) = a + t·(b − a) pe care distanța la segmentul [p, q] e ≤ r (capsula e convexă,
 * deci un singur interval), sau null. Reuniunea celor trei bucăți ale capsulei: discurile din capete și dreptunghiul dintre ele.
 */
export function intervalCapsula(
  ax: number, ay: number, bx: number, by: number, px: number, py: number, qx: number, qy: number, r: number,
): readonly [number, number] | null {
  const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
  if (d2 < EPS) return null;
  let lo = Infinity, hi = -Infinity;
  const disc = (cx: number, cy: number): void => {
    // |a − c + t·d|² ≤ r²: d2·t² + 2·t·((a − c)·d) + |a − c|² − r² ≤ 0.
    const ox = ax - cx, oy = ay - cy, B = ox * dx + oy * dy, C = ox * ox + oy * oy - r * r, D = B * B - d2 * C;
    if (D < 0) return;
    const s = Math.sqrt(D);
    lo = Math.min(lo, (-B - s) / d2); hi = Math.max(hi, (-B + s) / d2);
  };
  disc(px, py); disc(qx, qy);
  const ex = qx - px, ey = qy - py, L = Math.hypot(ex, ey);
  if (L > EPS) {
    // În axele muchiei: u de-a lungul (0 … L), v pe normală (|v| ≤ r); amândouă afine în t.
    const ux = ex / L, uy = ey / L, u0 = (ax - px) * ux + (ay - py) * uy, du = dx * ux + dy * uy;
    const v0 = -(ax - px) * uy + (ay - py) * ux, dv = -dx * uy + dy * ux;
    let t0 = -Infinity, t1 = Infinity;
    for (const [c0, dc, mn, mx] of [[u0, du, 0, L], [v0, dv, -r, r]] as const) {
      if (Math.abs(dc) < EPS) { if (c0 < mn || c0 > mx) { t0 = 1; t1 = 0; } continue; }
      const ta = (mn - c0) / dc, tb = (mx - c0) / dc;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    }
    if (t1 >= t0) { lo = Math.min(lo, t0); hi = Math.max(hi, t1); }
  }
  return hi >= lo ? [lo, hi] : null;
}

/** Reuniunea intervalelor, sortată, cu cele care se ating unite. */
function uneste(iv: Array<readonly [number, number]>): Array<[number, number]> {
  iv.sort((u, v) => u[0] - v[0]);
  const out: Array<[number, number]> = [];
  for (const [a, b] of iv) {
    const ult = out[out.length - 1];
    if (ult && a <= ult[1]) ult[1] = Math.max(ult[1], b);
    else out.push([a, b]);
  }
  return out;
}

/** Cât de aproape de dreaptă e un vârf pe ea (mm). */
const TOL_MARGINE = 1e-9;

/**
 * Interiorul inelelor pe dreaptă, ca intervale de t în [0, 1], cu marginea înăuntru. Trecerile se numără pe toată dreapta,
 * de la −∞ (afară), cu partea „> 0” față de „≤ 0” (ca dreapta împinsă infinitezimal: un vârf pe dreaptă se numără o dată),
 * deci nu depind nici de sensul liniei, nici de latura pe care pornește (recenzia lui 20.1↑f). Muchiile de-a lungul dreptei
 * sunt margine: se adaugă înăuntru.
 */
function interior(inele: readonly Float64Array[], ax: number, ay: number, bx: number, by: number): Array<[number, number]> {
  const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
  if (d2 < EPS) return [];
  const tol = TOL_MARGINE * Math.sqrt(d2), t: number[] = [], pe: Array<readonly [number, number]> = [];
  const peT = (x: number, y: number): number => ((x - ax) * dx + (y - ay) * dy) / d2;
  for (const I of inele) {
    const n = I.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const x1 = I[2 * j]!, y1 = I[2 * j + 1]!, x2 = I[2 * i]!, y2 = I[2 * i + 1]!;
      let s1 = dx * (y1 - ay) - dy * (x1 - ax), s2 = dx * (y2 - ay) - dy * (x2 - ax);
      if (Math.abs(s1) <= tol) s1 = 0;
      if (Math.abs(s2) <= tol) s2 = 0;
      if (s1 === 0 && s2 === 0) {
        const u = peT(x1, y1), v = peT(x2, y2);
        pe.push(u < v ? [u, v] : [v, u]);
        continue;
      }
      if ((s1 > 0) === (s2 > 0)) continue;
      const f = s1 / (s1 - s2);
      t.push(peT(x1 + f * (x2 - x1), y1 + f * (y2 - y1)));
    }
  }
  t.sort((p, q) => p - q);
  const iv: Array<readonly [number, number]> = [];
  for (let k = 0; k + 1 < t.length; k += 2) iv.push([t[k]!, t[k + 1]!]);
  const out: Array<[number, number]> = [];
  for (const [u, v] of uneste([...iv, ...pe])) {
    const p = Math.max(0, u), q = Math.min(1, v);
    if (q > p) out.push([p, q]);
  }
  return out;
}

/**
 * Intervalele permise ale segmentului [a, b] (t ∈ [0, 1]), pentru freza de rază R: sortate, disjuncte, închise. Fără inele,
 * nimic (o zonă goală nu taie nimic).
 */
export function intervalePermise(z: ZonaCam, R: number, ax: number, ay: number, bx: number, by: number): Array<[number, number]> {
  const e = z.d + prag(z.margine, R);
  const ins = interior(z.inele, ax, ay, bx, by);
  if (Math.abs(e) < EPS) return ins;
  const caps: Array<readonly [number, number]> = [];
  const r = Math.abs(e);
  const mx0 = Math.min(ax, bx) - r, mx1 = Math.max(ax, bx) + r, my0 = Math.min(ay, by) - r, my1 = Math.max(ay, by) + r;
  for (const I of z.inele) {
    const n = I.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const x1 = I[2 * j]!, y1 = I[2 * j + 1]!, x2 = I[2 * i]!, y2 = I[2 * i + 1]!;
      if (Math.max(x1, x2) < mx0 || Math.min(x1, x2) > mx1 || Math.max(y1, y2) < my0 || Math.min(y1, y2) > my1) continue;
      const c = intervalCapsula(ax, ay, bx, by, x1, y1, x2, y2, r);
      if (c && c[1] >= 0 && c[0] <= 1) caps.push([Math.max(0, c[0]), Math.min(1, c[1])]);
    }
  }
  const cu = uneste(caps);
  if (e > 0) return uneste([...ins, ...cu]);
  // Interiorul minus capsulele (deschise: un punct la exact −e de muchie rămâne).
  const out: Array<[number, number]> = [];
  for (const [u, v] of ins) {
    let de = u;
    for (const [c0, c1] of cu) {
      if (c1 <= de || c0 >= v) continue;
      if (c0 > de) out.push([de, c0]);
      de = Math.max(de, c1);
    }
    if (de < v) out.push([de, v]);
  }
  return out.filter(([a, b]) => b >= a);
}

/** Tot segmentul [a, b] e permis (într-un singur interval). */
export function segmentPermis(z: ZonaCam, R: number, ax: number, ay: number, bx: number, by: number): boolean {
  if (Math.hypot(bx - ax, by - ay) < 1e-9) return intervalePermise(z, R, ax - 1e-6, ay, ax + 1e-6, ay).some(([u, v]) => u <= 0.5 && v >= 0.5);
  return intervalePermise(z, R, ax, ay, bx, by).some(([u, v]) => u <= 1e-12 && v >= 1 - 1e-12);
}

/**
 * Bucățile unei linii drepte (punctele x, y, în ordine) în zonă: șiruri de indici [i, j], fiecare punct într-un interval permis
 * și fiecare două puncte vecine în același interval. Punctele sunt pe dreapta de la primul la ultimul.
 */
export function bucatiPeZona(z: ZonaCam, R: number, x: ArrayLike<number>, y: ArrayLike<number>): Array<readonly [number, number]> {
  const N = x.length, out: Array<readonly [number, number]> = [];
  if (N === 0) return out;
  const ax = x[0]!, ay = y[0]!, bx = x[N - 1]!, by = y[N - 1]!, dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
  if (d2 < EPS) {
    if (segmentPermis(z, R, ax, ay, ax, ay)) out.push([0, N - 1]);
    return out;
  }
  const iv = intervalePermise(z, R, ax, ay, bx, by);
  // Intervalul fiecărui punct (−1: afară); punctele sunt crescătoare în t, deci intervalele se parcurg o dată.
  const unde = new Int32Array(N).fill(-1);
  let k = 0;
  for (let q = 0; q < N; q++) {
    const t = ((x[q]! - ax) * dx + (y[q]! - ay) * dy) / d2;
    while (k < iv.length && iv[k]![1] < t - 1e-12) k++;
    if (k < iv.length && iv[k]![0] <= t + 1e-12) unde[q] = k;
  }
  let q = 0;
  while (q < N) {
    if (unde[q] === -1) { q++; continue; }
    let j = q;
    while (j + 1 < N && unde[j + 1] === unde[q]) j++;
    out.push([q, j]);
    q = j + 1;
  }
  return out;
}

/**
 * Inelele siluetei celulelor pline (conturul modelului), în sistemul grilei (mm, originea în colțul stânga-jos, rândul j în
 * sus): marginile dintre o celulă plină și una goală (sau marginea grilei), legate în inele, cu vârfurile coliniare scoase.
 * Citite par-impar, dau exact reuniunea pătratelor pline.
 */
export function inelePeCelule(plin: (i: number, j: number) => boolean, nx: number, ny: number, c: number): Float64Array[] {
  const P = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < nx && j < ny && plin(i, j);
  // Muchii orientate (în sens trigonometric în jurul celulei pline), din vârful (i, j) al rețelei de colțuri.
  const urm = new Map<number, number[]>();
  const cheie = (i: number, j: number): number => j * (nx + 1) + i;
  const pune = (i0: number, j0: number, i1: number, j1: number): void => {
    const k = cheie(i0, j0), l = urm.get(k);
    if (l) l.push(cheie(i1, j1)); else urm.set(k, [cheie(i1, j1)]);
  };
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      if (!P(i, j)) continue;
      if (!P(i, j - 1)) pune(i, j, i + 1, j);
      if (!P(i + 1, j)) pune(i + 1, j, i + 1, j + 1);
      if (!P(i, j + 1)) pune(i + 1, j + 1, i, j + 1);
      if (!P(i - 1, j)) pune(i, j + 1, i, j);
    }
  }
  const inele: Float64Array[] = [];
  for (const [start, l0] of urm) {
    while (l0.length > 0) {
      const pts: number[] = [];
      let k = start;
      for (;;) {
        const l = urm.get(k);
        if (!l || l.length === 0) break;
        pts.push(k);
        k = l.pop()!;
        if (k === start) break;
      }
      // Fără vârfurile din mijlocul unei laturi drepte.
      const n = pts.length, xy: number[] = [];
      for (let q = 0; q < n; q++) {
        const a = pts[(q + n - 1) % n]!, b = pts[q]!, cc = pts[(q + 1) % n]!;
        const ai = a % (nx + 1), aj = (a - ai) / (nx + 1), bi = b % (nx + 1), bj = (b - bi) / (nx + 1), ci = cc % (nx + 1), cj = (cc - ci) / (nx + 1);
        if ((bi - ai) * (cj - bj) - (bj - aj) * (ci - bi) === 0) continue;
        xy.push(bi * c, bj * c);
      }
      if (xy.length >= 6) inele.push(Float64Array.from(xy));
    }
  }
  return inele;
}
