/**
 * ORACOLUL RELIEFULUI DIN VECTORI (ADR 0380, felia 21.E↑a). ZERO importuri din `src/`. Scris din textul ADR-ului, înaintea
 * nucleului: fiecare funcție `...O` face ce cere decizia, cât mai direct (forța brută, fără arbori, cu trigonometria din
 * `Math`), pe o cale dată ca polilinie (arcele, eșantionate dens de cine cheamă) și pe un profil dat ca funcție scrisă pe
 * hârtie, h(u) pe [0, W].
 *
 * Contractul, scris din nou aici:
 * - **Extrudarea** (§2, cu precizarea din 26.12): stratul e unirea benzilor părților căii. Părțile, fiecare cu domeniul și
 *   distanța ei:
 *   - **latura:** punctele al căror picior pe segment cade pe el (proiecția între capete); distanța la segment;
 *   - **vârful dintre două laturi**, „în colț” (cu t_in · t_out ≥ −(1 − 2 / 10²): lungimea colțului cel mult 10 lățimi):
 *     unghiul din afară, dincolo de capătul laturii care intră și înaintea începutului celei care iese; distanța e cea mai
 *     mare dintre distanțele la cele două tangente. „Rotunjit” sau peste limită: tot planul, distanța la vârf;
 *   - **capătul unei căi deschise:** rotunjit, tot planul, distanța la capăt; drept, nimic.
 *   Partea: la latură, după produsul vectorial cu tangenta; la vârf, după suma celor două produse; la capăt, cu tangenta lui;
 *   la o cale închisă, + înăuntru (par-impar), oricare parte. s = ± distanța; u = W/2 − s (centrat), s (la stânga), −s (la
 *   dreapta). O parte acoperă punctul când punctul e în domeniul ei și u e în [0, W]; dintre ele câștigă cea mai apropiată
 *   (la egalitate, prima, în ordinea: laturile în ordine, fiecare cu latura, vârful de la capătul ei, apoi capătul de
 *   început). Niciuna: gol.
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

/** Limita colțului din ADR (§2): t_in · t_out ≥ −(1 − 2 / 10²), adică lungimea colțului cel mult 10 lățimi. */
const COS_LIMITA_O = 1 - 2 / (10 * 10);

/** h al extrudării în punct (înaintea startului, scării și limitei); NaN = gol. Forța brută peste toate părțile căii. */
export function extrudareO(px: number, py: number, c: CaleO, p: ProfilFunctieO, o: ExtrudareO): number {
  const ls = laturiO(c), n = ls.length, W = p.latime, inauntru = c.inchisa ? inPoligonO(px, py, c.puncte) : false;
  let best = Infinity, h = NaN;
  const parte = (d: number, latura: number): void => {
    const s = c.inchisa ? (inauntru ? d : -d) : latura * d;
    const u = o.asezare === 'mijloc' ? W / 2 - s : o.asezare === 'stanga' ? s : -s;
    if (u >= 0 && u <= W && d < best) { best = d; h = p.h(u); }
  };
  const semn = (v: number): number => (v >= 0 ? 1 : -1);
  ls.forEach((l, i) => {
    const dx = l.bx - l.ax, dy = l.by - l.ay, t = ((px - l.ax) * dx + (py - l.ay) * dy) / (dx * dx + dy * dy);
    if (t >= 0 && t <= 1) { const cr = cross(l.tx, l.ty, px - l.ax, py - l.ay); parte(Math.abs(cr), semn(cr)); }
    const ex = px - l.bx, ey = py - l.by;
    if (c.inchisa || i < n - 1) {
      const q = ls[(i + 1) % n]!, ci = cross(l.tx, l.ty, ex, ey), co = cross(q.tx, q.ty, ex, ey);
      if (o.colturi === 'ascutite' && l.tx * q.tx + l.ty * q.ty >= -COS_LIMITA_O) {
        if (ex * l.tx + ey * l.ty >= 0 && ex * q.tx + ey * q.ty <= 0) parte(Math.max(Math.abs(ci), Math.abs(co)), semn(ci + co));
      } else parte(Math.hypot(ex, ey), semn(ci + co));
    } else if (o.capete === 'rotunjite') parte(Math.hypot(ex, ey), semn(cross(l.tx, l.ty, ex, ey)));
    if (!c.inchisa && i === 0 && o.capete === 'rotunjite') parte(Math.hypot(px - l.ax, py - l.ay), semn(cross(l.tx, l.ty, px - l.ax, py - l.ay)));
  });
  return h;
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
