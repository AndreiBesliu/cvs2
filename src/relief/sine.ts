/**
 * Două șine, Two Rail Sweep (ADR 0380 §5, felia 21.E↑c): profilul întins între două căi deschise. Punctul de pe fiecare șină se
 * ia după lungimea parcursă, ca fracție (t de la 0 la 1, pe amândouă la fel); secțiunea la t e segmentul dintre cele două puncte,
 * iar profilul se întinde pe lungimea lui: u = w · W, w de la 0 (prima șină) la 1 (a doua). Înălțimea: scalată cu lățimea
 * locală (h · L(t) / W, implicit) sau păstrată. A doua șină se întoarce când e desenată în sens opus (capetele ei apropiate de
 * capetele opuse ale primei). Unde secțiunile se suprapun, câștigă cea mai înaltă.
 *
 * Calculul: șinele (liniile și arcele exact, cubicele aplatizate sub 0,001 mm), eșantionate la aceleași fracții de lungime,
 * din jumătate în jumătate de celulă pe șina mai lungă; între două secțiuni vecine, un patrulater, umplut rând cu rând (fără
 * cutia lui, care la o secțiune oblică ar fi cât pătratul lățimii), cu (t, w) din inversa hărții biliniare. Pe o șină curbă,
 * secțiunile vecine se unesc prin corzi: un punct stă la cel mult h² / (8R) de locul lui (h, pasul; R, raza șinei). Doar + − × ÷, √ și comparații; sin și
 * cos din seriile nucleului: aceeași hartă în Node și în browser. Pur.
 */
import type { Contur } from '../geom/conturBaza.ts';
import { atanGrade, sinCosGrade, TOLERANTA_CUBICE, type GrilaForma } from './forme.ts';
import { inaltimeProfil, type ProfilGrafic } from './profilGrafic.ts';

export type InaltimeSine = 'scalata' | 'pastrata';

/** Câte eșantioane are cel mult o șină (secțiunile): peste, pasul crește. */
export const ESANTIOANE_MAXIME = 200_000;

const PI = 3.141592653589793;

/** O bucată a unei șine, în sensul ei, cu lungimea ei: linia, sau arcul (centrul, vectorul de start, baleiajul în grade). */
type BucataSina =
  | { readonly arc: false; readonly ax: number; readonly ay: number; readonly bx: number; readonly by: number; readonly l: number }
  | { readonly arc: true; readonly cx: number; readonly cy: number; readonly ux: number; readonly uy: number; readonly teta: number; readonly l: number };

/** Bucățile unei căi deschise: liniile și arcele exact (punctul de pe arc, din unghi), cubicele aplatizate sub 0,001 mm. */
function bucatiSina(c: Contur): BucataSina[] {
  const out: BucataSina[] = [];
  const linie = (ax: number, ay: number, bx: number, by: number): void => {
    const l = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
    if (l > 0) out.push({ arc: false, ax, ay, bx, by, l });
  };
  for (let i = 0; i + 1 < c.varfuri.length; i++) {
    const va = c.varfuri[i]!, a = va.p, b = c.varfuri[i + 1]!.p, s = va.s;
    if (s.tip === 'A' && Math.abs(s.bulge) > 1e-12 && (a.x !== b.x || a.y !== b.y)) {
      const beta = s.bulge, dx = b.x - a.x, dy = b.y - a.y, f = (1 - beta * beta) / (4 * beta);
      const cx = (a.x + b.x) / 2 - f * dy, cy = (a.y + b.y) / 2 + f * dx;
      const r = (Math.sqrt(dx * dx + dy * dy) * (1 + beta * beta)) / (4 * Math.abs(beta)), teta = 4 * atanGrade(beta);
      out.push({ arc: true, cx, cy, ux: a.x - cx, uy: a.y - cy, teta, l: (r * Math.abs(teta) * PI) / 180 });
      continue;
    }
    if (s.tip === 'C') {
      const p0 = a, p1 = s.c1, p2 = s.c2, p3 = b;
      const m1x = p0.x - 2 * p1.x + p2.x, m1y = p0.y - 2 * p1.y + p2.y, m2x = p1.x - 2 * p2.x + p3.x, m2y = p1.y - 2 * p2.y + p3.y;
      const M = Math.sqrt(Math.max(m1x * m1x + m1y * m1y, m2x * m2x + m2y * m2y));
      const k = Math.max(1, Math.ceil(Math.sqrt((0.75 * M) / TOLERANTA_CUBICE)));
      let px = p0.x, py = p0.y;
      for (let q = 1; q <= k; q++) {
        const t = q / k, u = 1 - t;
        const x = q === k ? p3.x : u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
        const y = q === k ? p3.y : u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
        linie(px, py, x, y);
        px = x; py = y;
      }
      continue;
    }
    linie(a.x, a.y, b.x, b.y);
  }
  return out;
}

/** Punctul bucății la distanța d de începutul ei (0 ≤ d ≤ l). */
function punct(b: BucataSina, d: number): readonly [number, number] {
  const f = b.l > 0 ? d / b.l : 0, g = f < 0 ? 0 : f > 1 ? 1 : f;
  if (!b.arc) return [b.ax + g * (b.bx - b.ax), b.ay + g * (b.by - b.ay)];
  const [si, co] = sinCosGrade(b.teta * g);
  return [b.cx + b.ux * co - b.uy * si, b.cy + b.ux * si + b.uy * co];
}

/** Lungimea șinei. */
const lungime = (bs: readonly BucataSina[]): number => bs.reduce((s, b) => s + b.l, 0);

/** n + 1 puncte la fracțiile k / n ale lungimii șinei (primul și ultimul, capetele ei), în sensul dat. */
function esantioane(bs: readonly BucataSina[], n: number, invers: boolean): Float64Array {
  const out = new Float64Array(2 * (n + 1)), L = lungime(bs);
  let i = 0, inainte = 0;
  for (let k = 0; k <= n; k++) {
    const tinta = (L * (invers ? n - k : k)) / n;
    // Bucata pe care cade ținta (mersul înainte; întors, de la capăt).
    if (invers) { i = bs.length - 1; inainte = L - bs[i]!.l; while (i > 0 && inainte > tinta) { i--; inainte -= bs[i]!.l; } } else {
      while (i < bs.length - 1 && inainte + bs[i]!.l < tinta) { inainte += bs[i]!.l; i++; }
    }
    const [x, y] = punct(bs[i]!, tinta - inainte);
    out[2 * k] = x; out[2 * k + 1] = y;
  }
  return out;
}

const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;

/**
 * (τ, w) cu p = (1 − w)·[(1 − τ)·L0 + τ·L1] + w·[(1 − τ)·R0 + τ·R1], în [0, 1]² (cu o toleranță), sau null. Cu q = p − L0,
 * B = L1 − L0, C = R0 − L0, D = (R1 − L1) − (R0 − L0): q = τB + w(C + τD), deci cross(B, D)·τ² + (cross(B, C) − cross(q, D))·τ
 * − cross(q, C) = 0, apoi w din proiecție.
 */
function inversa(qx: number, qy: number, Bx: number, By: number, Cx: number, Cy: number, Dx: number, Dy: number): readonly [number, number] | null {
  const e = 1e-9, a = cross(Bx, By, Dx, Dy), b = cross(Bx, By, Cx, Cy) - cross(qx, qy, Dx, Dy), c = -cross(qx, qy, Cx, Cy);
  const scara = Math.abs(cross(Bx, By, Cx, Cy)) + Math.abs(a) + 1e-300;
  const radacini: number[] = [];
  if (Math.abs(a) <= 1e-12 * scara) { if (b !== 0) radacini.push(-c / b); } else {
    const d = b * b - 4 * a * c;
    if (d < 0) return null;
    const s = Math.sqrt(d), q = b >= 0 ? -(b + s) / 2 : -(b - s) / 2;
    radacini.push(q / a);
    if (q !== 0) radacini.push(c / q);
  }
  for (const t of radacini) {
    if (!(t >= -e && t <= 1 + e)) continue;
    const ex = Cx + t * Dx, ey = Cy + t * Dy, l2 = ex * ex + ey * ey;
    if (!(l2 > 0)) continue;
    const w = ((qx - t * Bx) * ex + (qy - t * By) * ey) / l2;
    if (w >= -e && w <= 1 + e) return [t < 0 ? 0 : t > 1 ? 1 : t, w < 0 ? 0 : w > 1 ? 1 : w];
  }
  return null;
}

/**
 * Marja intervalului de celule al unui patrulater, în celule, relativă la mărimea coordonatei (z = x / c, cel mult câteva mii
 * pe un relief): ~1e-9 · |z|, cu mult peste rotunjirea dublelor (2⁻⁵² · |z|), cu mult sub o celulă. Cu ea, o celulă cu centrul
 * chiar pe secțiunea comună a două patrulatere vecine (pe care le socotesc din capete opuse, cu rotunjiri diferite) nu scapă din
 * amândouă, iar una chiar pe marginea benzii (pe o șină, pe prima sau pe ultima secțiune) intră oricare ar fi rotunjirea
 * împărțirii (21.E↑-2). Doar lărgește intervalul: celula o primește sau o refuză tot inversa, după (t, w).
 */
const MARJA = 1e-9;
const deLa = (z: number): number => Math.ceil(z - MARJA * (1 + Math.abs(z)));
const panaLa = (z: number): number => Math.floor(z + MARJA * (1 + Math.abs(z)));

/**
 * Valorile pe grilă (golul NaN): `s1`, `s2`, deja în grilă (la scara foii); `z` face din h înălțimea stratului (startul, scara,
 * limita). Null dacă o șină n-are lungime.
 */
export function sine(
  g: GrilaForma, s1: Contur, s2: Contur, p: ProfilGrafic, cum: InaltimeSine, z: (h: number) => number,
): Float32Array | null {
  const { nx, ny, celula: c } = g, valori = new Float32Array(nx * ny).fill(NaN);
  const b1 = bucatiSina(s1), b2 = bucatiSina(s2), L1 = lungime(b1), L2 = lungime(b2);
  if (!(L1 > 0) || !(L2 > 0)) return null;
  // A doua șină, întoarsă dacă e desenată în sens opus: capetele ei mai aproape de capetele opuse ale primei.
  const d = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
  const a1 = s1.varfuri[0]!.p, z1 = s1.varfuri[s1.varfuri.length - 1]!.p, a2 = s2.varfuri[0]!.p, z2 = s2.varfuri[s2.varfuri.length - 1]!.p;
  const invers = d(a1, z2) + d(z1, a2) < d(a1, a2) + d(z1, z2);
  const n = Math.min(ESANTIOANE_MAXIME, Math.max(1, Math.ceil((2 * (L1 > L2 ? L1 : L2)) / c)));
  const S = esantioane(b1, n, false), T = esantioane(b2, n, invers), W = p.latime;
  for (let k = 0; k < n; k++) {
    const l0x = S[2 * k]!, l0y = S[2 * k + 1]!, l1x = S[2 * k + 2]!, l1y = S[2 * k + 3]!;
    const r0x = T[2 * k]!, r0y = T[2 * k + 1]!, r1x = T[2 * k + 2]!, r1y = T[2 * k + 3]!;
    const Bx = l1x - l0x, By = l1y - l0y, Cx = r0x - l0x, Cy = r0y - l0y, Dx = r1x - l1x - Cx, Dy = r1y - l1y - Cy;
    const xs = [l0x, r0x, r1x, l1x], ys = [l0y, r0y, r1y, l1y];
    let ymin = Infinity, ymax = -Infinity;
    for (const y of ys) { if (y < ymin) ymin = y; if (y > ymax) ymax = y; }
    const j0 = Math.max(0, deLa(ymin / c - 0.5)), j1 = Math.min(ny - 1, panaLa(ymax / c - 0.5));
    for (let j = j0; j <= j1; j++) {
      const y = (j + 0.5) * c;
      // Intervalul pe X al patrulaterului pe rândul y: tăieturile laturilor (și laturile pe rând), cu aceeași marjă pe Y (un rând
      // chiar pe o șină orizontală, cu centrul socotit cu un ulp deasupra ei, o atinge).
      const ey = MARJA * (1 + Math.abs(y / c)) * c;
      let xmin = Infinity, xmax = -Infinity;
      for (let e = 0; e < 4; e++) {
        const ax = xs[e]!, ay = ys[e]!, bx = xs[(e + 1) % 4]!, by = ys[(e + 1) % 4]!;
        if ((y < ay - ey && y < by - ey) || (y > ay + ey && y > by + ey)) continue;
        if (ay === by) { if (ax < xmin) xmin = ax; if (ax > xmax) xmax = ax; if (bx < xmin) xmin = bx; if (bx > xmax) xmax = bx; continue; }
        const f = (y - ay) / (by - ay), x = ax + (f < 0 ? 0 : f > 1 ? 1 : f) * (bx - ax);
        if (x < xmin) xmin = x;
        if (x > xmax) xmax = x;
      }
      if (!(xmin <= xmax)) continue;
      const i0 = Math.max(0, deLa(xmin / c - 0.5)), i1 = Math.min(nx - 1, panaLa(xmax / c - 0.5));
      for (let i = i0; i <= i1; i++) {
        const tw = inversa((i + 0.5) * c - l0x, y - l0y, Bx, By, Cx, Cy, Dx, Dy);
        if (!tw) continue;
        const [t, w] = tw, ex = Cx + t * Dx, ey = Cy + t * Dy, latime = Math.sqrt(ex * ex + ey * ey);
        const h = inaltimeProfil(p, w * W), v = z(cum === 'scalata' ? (h * latime) / W : h), k2 = j * nx + i, vechi = valori[k2]!;
        if (v === v && (vechi !== vechi || v > vechi)) valori[k2] = v;
      }
    }
  }
  return valori;
}
