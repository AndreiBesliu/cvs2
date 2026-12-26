/**
 * Profilul reliefului din vectori (ADR 0380 §1, felia 21.E↑a): o cale deschisă de pe foaie, citită ca un grafic, așa cum se
 * vede: lățimea pe X-ul foii, de la capătul din stânga (u = 0) la cel din dreapta (u = W); înălțimea pe Y-ul foii, deasupra
 * punctului celui mai de jos (baza), deci h(u) ≥ 0, 1:1 cu desenul.
 *
 * - **Bucățile:** liniile exact; arcele exact, despărțite la capetele cercului de pe X (la stânga și la dreapta centrului), deci
 *   fiecare bucată e pe jumătatea de sus sau de jos a cercului: h = c_y ± √(r² − (u − c_x)²); cubicele aplatizate la 0,001 mm
 *   (T2), ca la stratul din formă.
 * - **Graficul:** toate bucățile cu lățime merg în același sens pe X (o latură verticală e un salt, fără lățime); un profil care
 *   se întoarce pe X, unul închis sau unul fără lățime se refuză, cu motivul.
 *
 * Doar + − × ÷, √ și comparații (ADR 0310 §3): aceeași înălțime în Node și în browser. Pur.
 */
import type { Contur } from '../geom/conturBaza.ts';
import { TOLERANTA_CUBICE } from './forme.ts';

/** O bucată monotonă pe u a profilului, cu u0 < u1: linia (h0 la u0, h1 la u1) sau un arc pe jumătatea de sus ori de jos. */
export type BucataProfil =
  | { readonly arc: false; readonly u0: number; readonly u1: number; readonly h0: number; readonly h1: number }
  | { readonly arc: true; readonly u0: number; readonly u1: number; readonly cx: number; readonly cy: number; readonly r: number; readonly sus: boolean };

/**
 * Profilul citit: lățimea W, înălțimea cea mai mare, bucățile (în ordinea lui u, de la 0 la W) și originea lui pe foaie:
 * capătul din stânga al bazei, (x_min, y_min), unde u = 0 și h = 0 (axa Spin-ului, începutul axei Turn-ului).
 */
export type ProfilGrafic = {
  readonly latime: number; readonly inaltime: number; readonly bucati: readonly BucataProfil[];
  readonly origine: { readonly x: number; readonly y: number };
};

/** De ce nu se citește profilul (codul, tradus de panou) și motivul, în română (pentru jurnal și probe). */
export type CodProfil = 'profil-inchis' | 'profil-puncte' | 'profil-nenumar' | 'profil-latime' | 'profil-intors';
export type ProfilCitit = { readonly ok: true; readonly profil: ProfilGrafic } | { readonly ok: false; readonly cod: CodProfil; readonly motiv: string };

/** O bucată în ordinea căii: de la x = xa la x = xb (xa ≠ xb). */
type Bruta =
  | { readonly arc: false; readonly xa: number; readonly xb: number; readonly ya: number; readonly yb: number }
  | { readonly arc: true; readonly xa: number; readonly xb: number; readonly cx: number; readonly cy: number; readonly r: number; readonly sus: boolean };

/** Un pseudo-unghi al direcției (vx, vy), în [0, 4), crescător în sens trigonometric (fără trigonometrie). */
function pseudo(vx: number, vy: number): number {
  const s = Math.abs(vx) + Math.abs(vy), t = vy / s;
  return vx >= 0 ? (vy >= 0 ? t : 4 + t) : 2 - t;
}

/** Bucățile unui arc de la a la b cu bulge β, în ordinea căii, despărțite la capetele cercului de pe X. */
function bucatiArc(ax: number, ay: number, bx: number, by: number, beta: number, out: Bruta[]): void {
  const dx = bx - ax, dy = by - ay, f = (1 - beta * beta) / (4 * beta);
  const cx = (ax + bx) / 2 - f * dy, cy = (ay + by) / 2 + f * dx;
  const r = (Math.sqrt(dx * dx + dy * dy) * (1 + beta * beta)) / (4 * Math.abs(beta));
  const trig = beta > 0;
  // Parametrul pe arc, în sensul căii: distanța pseudo-unghiulară de la a (trigonometric) sau spre a (orar).
  const pa = pseudo(ax - cx, ay - cy), pb = pseudo(bx - cx, by - cy);
  const rel = (p: number): number => { const d = trig ? p - pa : pa - p; return d < 0 ? d + 4 : d; };
  const tb = rel(pb) === 0 ? 4 : rel(pb);
  const pct: { x: number; y: number; t: number }[] = [{ x: ax, y: ay, t: 0 }];
  // Capetele cercului de pe X: (c_x + r, c_y), la pseudo-unghiul 0, și (c_x − r, c_y), la 2.
  for (const [vx, p] of [[1, 0], [-1, 2]] as const) {
    const t = rel(p);
    if (t > 0 && t < tb) pct.push({ x: cx + vx * r, y: cy, t });
  }
  pct.sort((p, q) => p.t - q.t);
  pct.push({ x: bx, y: by, t: tb });
  for (let k = 0; k + 1 < pct.length; k++) {
    const p = pct[k]!, q = pct[k + 1]!;
    if (p.x === q.x) continue;
    // Pe jumătatea de sus, trigonometric merge spre stânga; orar, spre dreapta.
    out.push({ arc: true, xa: p.x, xb: q.x, cx, cy, r, sus: trig ? q.x < p.x : q.x > p.x });
  }
}

/** Bucățile căii, în ordinea ei (liniile verticale și bucățile fără lățime sărite). */
function brute(c: Contur): Bruta[] {
  const out: Bruta[] = [];
  const linie = (ax: number, ay: number, bx: number, by: number): void => { if (ax !== bx) out.push({ arc: false, xa: ax, xb: bx, ya: ay, yb: by }); };
  const n = c.varfuri.length;
  for (let i = 0; i + 1 < n; i++) {
    const va = c.varfuri[i]!, a = va.p, b = c.varfuri[i + 1]!.p, s = va.s;
    if (s.tip === 'L') { linie(a.x, a.y, b.x, b.y); continue; }
    if (s.tip === 'A') {
      if (!(Math.abs(s.bulge) > 1e-12) || (a.x === b.x && a.y === b.y)) { linie(a.x, a.y, b.x, b.y); continue; }
      bucatiArc(a.x, a.y, b.x, b.y, s.bulge, out);
      continue;
    }
    // Cubica: n bucăți egale ale parametrului, cu abaterea cel mult 3/4 · M / n² (ca la stratul din formă).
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
  }
  return out;
}

/** Înălțimea pe bucată, la u (în coordonatele bucății). */
function hBucata(b: BucataProfil, u: number): number {
  if (!b.arc) return b.u1 === b.u0 ? b.h0 : b.h0 + ((u - b.u0) * (b.h1 - b.h0)) / (b.u1 - b.u0);
  const d = u - b.cx, q = b.r * b.r - d * d, s = Math.sqrt(q > 0 ? q : 0);
  return b.sus ? b.cy + s : b.cy - s;
}

/** Cea mai mică înălțime a bucății (la un arc de jos, fundul cercului, dacă e pe bucată). */
function minBucata(b: BucataProfil): number {
  const a = hBucata(b, b.u0), c = hBucata(b, b.u1), m = a < c ? a : c;
  if (b.arc && !b.sus && b.cx > b.u0 && b.cx < b.u1) { const f = b.cy - b.r; return f < m ? f : m; }
  return m;
}

/** Cea mai mare înălțime a bucății (la un arc de sus, vârful cercului, dacă e pe bucată). */
function maxBucata(b: BucataProfil): number {
  const a = hBucata(b, b.u0), c = hBucata(b, b.u1), m = a > c ? a : c;
  if (b.arc && b.sus && b.cx > b.u0 && b.cx < b.u1) { const v = b.cy + b.r; return v > m ? v : m; }
  return m;
}

/** Profilul dintr-o cale deschisă de pe foaie, sau de ce nu se poate. */
export function profilGrafic(c: Contur): ProfilCitit {
  if (c.inchis) return { ok: false, cod: 'profil-inchis', motiv: 'profilul trebuie să fie o cale deschisă (un contur închis nu e un grafic)' };
  if (c.varfuri.length < 2) return { ok: false, cod: 'profil-puncte', motiv: 'profilul trebuie să aibă cel puțin două puncte' };
  for (const v of c.varfuri) {
    if (!Number.isFinite(v.p.x) || !Number.isFinite(v.p.y)) return { ok: false, cod: 'profil-nenumar', motiv: 'profilul are un punct care nu e număr' };
  }
  const latime = { ok: false, cod: 'profil-latime', motiv: 'profilul n-are lățime pe X (e vertical sau un singur punct)' } as const;
  const bs = brute(c);
  if (bs.length === 0) return latime;
  const sens = bs[0]!.xb > bs[0]!.xa;
  if (bs.some((b) => (b.xb > b.xa) !== sens)) return { ok: false, cod: 'profil-intors', motiv: 'profilul se întoarce pe X: fiecare X trebuie să aibă o singură înălțime' };
  // În ordinea lui u; arcele își păstrează jumătatea, liniile își schimbă capetele.
  const ordonate = sens ? bs : [...bs].reverse();
  const x0 = sens ? bs[0]!.xa : bs[bs.length - 1]!.xb, x1 = sens ? bs[bs.length - 1]!.xb : bs[0]!.xa;
  const crude: BucataProfil[] = ordonate.map((b): BucataProfil => {
    const ua = sens ? b.xa : b.xb, ub = sens ? b.xb : b.xa;
    if (b.arc) return { arc: true, u0: ua, u1: ub, cx: b.cx, cy: b.cy, r: b.r, sus: b.sus };
    return { arc: false, u0: ua, u1: ub, h0: sens ? b.ya : b.yb, h1: sens ? b.yb : b.ya };
  });
  // Baza: cel mai de jos punct al profilului, și al laturilor verticale (salturile, care nu sunt bucăți).
  let ymin = Infinity;
  for (const b of crude) { const m = minBucata(b); if (m < ymin) ymin = m; }
  for (const v of c.varfuri) if (v.p.y < ymin) ymin = v.p.y;
  // Mutat cu baza în (x0, ymin): u de la 0 la W, h ≥ 0.
  const bucati = crude.map((b): BucataProfil => b.arc
    ? { arc: true, u0: b.u0 - x0, u1: b.u1 - x0, cx: b.cx - x0, cy: b.cy - ymin, r: b.r, sus: b.sus }
    : { arc: false, u0: b.u0 - x0, u1: b.u1 - x0, h0: b.h0 - ymin, h1: b.h1 - ymin });
  let H = 0;
  for (const b of bucati) { const m = maxBucata(b); if (m > H) H = m; }
  const W = x1 - x0;
  if (!(W > 1e-9)) return latime;
  return { ok: true, profil: { latime: W, inaltime: H, bucati, origine: { x: x0, y: ymin } } };
}

/** h(u) al profilului, u de la 0 la W; în afară, NaN. La un salt (o latură verticală), bucata din dreapta lui. */
export function inaltimeProfil(p: ProfilGrafic, u: number): number {
  if (!(u >= 0 && u <= p.latime)) return NaN;
  const bs = p.bucati;
  let lo = 0, hi = bs.length - 1;
  // Ultima bucată cu u0 ≤ u.
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (bs[m]!.u0 <= u) lo = m; else hi = m - 1; }
  const b = bs[lo]!, h = hBucata(b, u < b.u1 ? u : b.u1);
  return h > 0 ? h : 0;
}
