/**
 * ORACOLUL RELIEFULUI DIN VECTORI (ADR 0380, felia 21.E↑a). ZERO importuri din `src/`. Scris din textul ADR-ului, înaintea
 * nucleului: fiecare funcție `...O` face ce cere decizia, cât mai direct (forța brută, fără arbori, cu trigonometria din
 * `Math`), pe o cale dată ca polilinie (arcele, eșantionate dens de cine cheamă) și pe un profil dat ca funcție scrisă pe
 * hârtie, h(u) pe [0, W].
 *
 * Contractul, scris din nou aici:
 * - **Extrudarea:** s = distanța semnată la cale, + la stânga căii (privind în sensul ei); la o cale închisă, + înăuntru
 *   (par-impar). u = W/2 − s (centrat), s (la stânga), −s (la dreapta); h(u) pe [0, W], altfel gol.
 *   - „rotunjite”: s = distanța la cel mai apropiat punct al căii, cu partea lui (la un vârf, partea după suma produselor
 *     vectoriale ale celor două tangente);
 *   - „în colț”: banda fiecărei laturi, între bisectoarele de la capetele ei (la capătul unei căi deschise, perpendiculara),
 *     cu distanța la dreapta laturii; câștigă cea mai mică dintre benzile care cuprind punctul;
 *   - capetele „drepte”: în spatele începutului și dincolo de capăt, gol.
 * - **Spin:** z = h(|p − O|) pentru |p − O| ≤ W, în sectorul [de, la] (grade, trigonometric, de la X), ori pe 360°.
 * - **Turn:** u = (p − O) · e, v = e × (p − O), r = h(u); z = √(r² − v²) pentru |v| ≤ r.
 */

export type PunctO = readonly [number, number];
/** Calea, ca polilinie în sensul ei; închisă: ultimul punct se leagă de primul (fără să se repete). */
export type CaleO = { readonly puncte: readonly PunctO[]; readonly inchisa: boolean };
export type ProfilFunctieO = { readonly latime: number; readonly h: (u: number) => number };
export type ExtrudareO = {
  readonly asezare: 'mijloc' | 'stanga' | 'dreapta';
  readonly colturi: 'ascutite' | 'rotunjite';
  readonly capete: 'drepte' | 'rotunjite';
};

const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;

/** Laturile căii: capetele și tangenta unitară. */
function laturiO(c: CaleO): { ax: number; ay: number; bx: number; by: number; tx: number; ty: number }[] {
  const n = c.puncte.length, m = c.inchisa ? n : n - 1, out = [];
  for (let i = 0; i < m; i++) {
    const [ax, ay] = c.puncte[i]!, [bx, by] = c.puncte[(i + 1) % n]!, l = Math.hypot(bx - ax, by - ay);
    if (l > 0) out.push({ ax, ay, bx, by, tx: (bx - ax) / l, ty: (by - ay) / l });
  }
  return out;
}

/** Punctul e înăuntrul poligonului (par-impar, cu raza spre +x)? */
export function inPoligonO(px: number, py: number, p: readonly PunctO[]): boolean {
  let in_ = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i]!, [xj, yj] = p[j]!;
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) in_ = !in_;
  }
  return in_;
}

/** s „rotunjit”: cel mai apropiat punct al căii, prin forța brută; null în spatele unui capăt drept. */
function sRotunjitO(px: number, py: number, c: CaleO, capete: ExtrudareO['capete']): number | null {
  const ls = laturiO(c);
  let best = Infinity, k = -1, t = 0;
  ls.forEach((l, i) => {
    const dx = l.bx - l.ax, dy = l.by - l.ay;
    const q = Math.min(1, Math.max(0, ((px - l.ax) * dx + (py - l.ay) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(px - (l.ax + q * dx), py - (l.ay + q * dy));
    if (d < best - 1e-12) { best = d; k = i; t = q; }
  });
  const l = ls[k]!;
  if (c.inchisa) return inPoligonO(px, py, c.puncte) ? best : -best;
  const fx = l.ax + t * (l.bx - l.ax), fy = l.ay + t * (l.by - l.ay), ex = px - fx, ey = py - fy;
  if (t > 0 && t < 1) return Math.sign(cross(l.tx, l.ty, ex, ey)) * best;
  const i = t === 0 ? k - 1 : k + 1;
  if (i < 0 || i >= ls.length) {
    const fata = ex * l.tx + ey * l.ty;
    if (capete === 'drepte' && (t === 0 ? fata < 0 : fata > 0)) return null;
    return (cross(l.tx, l.ty, ex, ey) >= 0 ? 1 : -1) * best;
  }
  const o = ls[i]!, s = cross(l.tx, l.ty, ex, ey) + cross(o.tx, o.ty, ex, ey);
  return (s >= 0 ? 1 : -1) * best;
}

/** s „în colț”: benzile laturilor, între bisectoarele capetelor; câștigă cea mai mică |s|; null în afara tuturor benzilor. */
function sInColtO(px: number, py: number, c: CaleO): number | null {
  const ls = laturiO(c), n = ls.length;
  // Normala bisectoarei la începutul laturii i: t_{i−1} + t_i (la începutul unei căi deschise, t_0).
  const m = (i: number): PunctO => {
    const l = ls[i]!;
    if (!c.inchisa && i === 0) return [l.tx, l.ty];
    const p = ls[(i - 1 + n) % n]!;
    return [p.tx + l.tx, p.ty + l.ty];
  };
  const mCapat = (i: number): PunctO => {
    const l = ls[i]!;
    if (!c.inchisa && i === n - 1) return [l.tx, l.ty];
    const q = ls[(i + 1) % n]!;
    return [l.tx + q.tx, l.ty + q.ty];
  };
  let best: number | null = null;
  ls.forEach((l, i) => {
    const [ax, ay] = m(i), [bx, by] = mCapat(i);
    if ((px - l.ax) * ax + (py - l.ay) * ay < 0 || (px - l.bx) * bx + (py - l.by) * by > 0) return;
    const s = cross(l.tx, l.ty, px - l.ax, py - l.ay);
    if (best === null || Math.abs(s) < Math.abs(best)) best = s;
  });
  if (best === null || !c.inchisa) return best;
  return inPoligonO(px, py, c.puncte) ? Math.abs(best) : -Math.abs(best);
}

/** h al extrudării în punct (înaintea startului, scării și limitei); NaN = gol. */
export function extrudareO(px: number, py: number, c: CaleO, p: ProfilFunctieO, o: ExtrudareO): number {
  const s = o.colturi === 'rotunjite' ? sRotunjitO(px, py, c, o.capete) : sInColtO(px, py, c);
  if (s === null) return NaN;
  const W = p.latime, u = o.asezare === 'mijloc' ? W / 2 - s : o.asezare === 'stanga' ? s : -s;
  return u >= 0 && u <= W ? p.h(u) : NaN;
}

/** h al Spin-ului în punct, în jurul lui O; sectorul [de, la] (grade, trigonometric, de la X) sau pe 360°. */
export function spinO(px: number, py: number, O: PunctO, p: ProfilFunctieO, sector?: { readonly de: number; readonly la: number }): number {
  const vx = px - O[0], vy = py - O[1], r = Math.hypot(vx, vy);
  if (r > p.latime) return NaN;
  if (sector && r > 0) {
    const norm = (a: number): number => ((a % 360) + 360) % 360;
    const t = norm((Math.atan2(vy, vx) * 180) / Math.PI), a = norm(sector.de), span = norm(sector.la - sector.de);
    if (norm(t - a) > span) return NaN;
  }
  return p.h(r);
}

/** h al Turn-ului în punct: axa de la O în direcția (unitară) e. */
export function turnO(px: number, py: number, O: PunctO, e: PunctO, p: ProfilFunctieO): number {
  const wx = px - O[0], wy = py - O[1], u = wx * e[0] + wy * e[1], v = cross(e[0], e[1], wx, wy);
  if (u < 0 || u > p.latime) return NaN;
  const r = p.h(u);
  return Math.abs(v) <= r ? Math.sqrt(r * r - v * v) : NaN;
}

/** z din h, cu startul, scara și limita (ca la stratul din formă). */
export function inaltimeVectoriO(h: number, start: number, scara: number, limita?: number): number {
  return Number.isNaN(h) ? NaN : Math.min(start + scara * h, limita ?? Infinity);
}

/** Polilinia unui arc de la a la b cu bulge β, n bucăți (fără primul punct), în sensul lui. */
export function arcO(a: PunctO, b: PunctO, bulge: number, n: number): PunctO[] {
  const teta = 4 * Math.atan(bulge), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  const r = L / (2 * Math.sin(Math.abs(teta) / 2)), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  // Centrul: pe mediatoare, la stânga coardei pentru un arc trigonometric mai mic de π.
  const h = Math.sqrt(Math.max(0, r * r - (L * L) / 4)) * (Math.abs(teta) > Math.PI ? -1 : 1) * Math.sign(teta);
  const cx = mx - (dy / L) * h, cy = my + (dx / L) * h, a0 = Math.atan2(a[1] - cy, a[0] - cx);
  const out: PunctO[] = [];
  for (let k = 1; k <= n; k++) { const t = a0 + (teta * k) / n; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
}
