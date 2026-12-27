/**
 * ORACOLUL RELIEFULUI DIN VECTORI (ADR 0380, felia 21.E↑a; extrudarea scrisă din nou în 21.E↑-3). ZERO importuri din `src/`.
 * Scris din textul ADR-ului: fiecare funcție `...O` face ce cere decizia, cât mai direct (forța brută, fără arbori, cu
 * trigonometria din `Math`), pe o cale dată ca polilinie, cu arce exacte la cerere (`bulge`, ca la contururi) sau eșantionate
 * dens de cine cheamă, și pe un profil dat ca funcție scrisă pe hârtie, h(u) pe [0, W].
 *
 * Contractul, scris din nou aici:
 * - **Extrudarea** (§2, cu precizările din 26.12): stratul e unirea benzilor părților căii; pentru fiecare bucată a căii
 *   (latură sau arc) oracolul ia **punctul ei cel mai apropiat** (proiecția pe segment; pe arc, prin unghiul din `atan2`),
 *   apoi:
 *   - **banda bucății:** punctul acela e în interiorul bucății (sau pe normala unui capăt: (p − P) ⟂ tangenta); distanța
 *     |p − P|, partea după produsul vectorial cu tangenta în P;
 *   - **vârful V dintre două bucăți:** V e punctul cel mai apropiat al amândurora (unghiul din afară); „în colț” (cu
 *     t_in · t_out ≥ −(1 − 2 / 10²): lungimea colțului cel mult 10 lățimi), distanța e cea mai mare dintre distanțele la
 *     cele două tangente din V; „rotunjit” sau peste limită, |p − V|. Partea: cea din afara întoarcerii (la stânga pentru o
 *     întoarcere la dreapta, la dreapta pentru una la stânga); la o întoarcere nedeslușită (produsul tangentelor sub 1e-12:
 *     drept înainte sau întoarcere completă), partea față de bucata care intră;
 *   - **capătul unei căi deschise**, rotunjit: capătul e punctul cel mai apropiat al bucății lui (semiplanul din spate);
 *     distanța |p − E|, partea după tangenta capătului; drept, nimic.
 *   La o cale închisă, partea e + înăuntru (par-impar, cu arcele exacte), oricare parte. s = ± distanța; u = W/2 − s
 *   (centrat), s (la stânga), −s (la dreapta). O parte acoperă punctul când punctul e în domeniul ei și u e în [0, W]; dintre
 *   ele câștigă cea mai apropiată (la egalitate, prima, în ordinea: bucățile în ordine, fiecare cu banda, vârful de la
 *   capătul ei, apoi capătul de început). Niciuna: gol.
 * - **Spin:** z = h(|p − O|) pentru |p − O| ≤ W, în sectorul [de, la] (grade, trigonometric, de la X), ori pe 360°.
 * - **Turn:** u = (p − O) · e, v = e × (p − O), r = h(u); z = √(r² − v²) pentru |v| ≤ r.
 */

export type PunctO = readonly [number, number];
/**
 * Calea, ca polilinie în sensul ei; închisă: ultimul punct se leagă de primul (fără să se repete). `bulge[i]` (opțional): bucata
 * de la punctul i la următorul e un arc cu acest bulge (tan(baleiaj / 4), pozitiv trigonometric), ca la contururi.
 */
export type CaleO = { readonly puncte: readonly PunctO[]; readonly inchisa: boolean; readonly bulge?: readonly number[] };
export type ProfilFunctieO = { readonly latime: number; readonly h: (u: number) => number };
export type ExtrudareO = {
  readonly asezare: 'mijloc' | 'stanga' | 'dreapta';
  readonly colturi: 'ascutite' | 'rotunjite';
  readonly capete: 'drepte' | 'rotunjite';
};

const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;

/** O bucată a căii: capetele și, la un arc, centrul, raza, unghiul de start și baleiajul cu semn (radiani). */
type BucataO = {
  readonly ax: number; readonly ay: number; readonly bx: number; readonly by: number;
  readonly arc: { readonly cx: number; readonly cy: number; readonly r: number; readonly a0: number; readonly sw: number } | null;
};

/** Bucățile căii, fără cele de lungime 0. */
function bucatiO(c: CaleO): BucataO[] {
  const n = c.puncte.length, m = c.inchisa ? n : n - 1, out: BucataO[] = [];
  for (let i = 0; i < m; i++) {
    const [ax, ay] = c.puncte[i]!, [bx, by] = c.puncte[(i + 1) % n]!, L = Math.hypot(bx - ax, by - ay), beta = c.bulge?.[i] ?? 0;
    if (!(L > 0)) continue;
    if (Math.abs(beta) <= 1e-12) { out.push({ ax, ay, bx, by, arc: null }); continue; }
    const sw = 4 * Math.atan(beta), r = L / (2 * Math.sin(Math.abs(sw) / 2));
    const h = Math.sqrt(Math.max(0, r * r - (L * L) / 4)) * (Math.abs(sw) > Math.PI ? -1 : 1) * Math.sign(sw);
    const cx = (ax + bx) / 2 - ((by - ay) / L) * h, cy = (ay + by) / 2 + ((bx - ax) / L) * h;
    out.push({ ax, ay, bx, by, arc: { cx, cy, r, a0: Math.atan2(ay - cy, ax - cx), sw } });
  }
  return out;
}

/** Tangenta unitară (în sensul căii) la unghiul φ al unui arc. */
const tangentaArcO = (sw: number, phi: number): PunctO => (sw > 0 ? [-Math.sin(phi), Math.cos(phi)] : [Math.sin(phi), -Math.cos(phi)]);

/** Capătul bucății (de început sau de sfârșit) și tangenta acolo. */
function capatO(b: BucataO, sfarsit: boolean): { x: number; y: number; t: PunctO } {
  const x = sfarsit ? b.bx : b.ax, y = sfarsit ? b.by : b.ay;
  if (!b.arc) { const L = Math.hypot(b.bx - b.ax, b.by - b.ay); return { x, y, t: [(b.bx - b.ax) / L, (b.by - b.ay) / L] }; }
  return { x, y, t: tangentaArcO(b.arc.sw, b.arc.a0 + (sfarsit ? b.arc.sw : 0)) };
}

/** Punctul cel mai apropiat de (px, py) pe bucată, cu tangenta acolo și distanța. */
function apropiatO(b: BucataO, px: number, py: number): { x: number; y: number; t: PunctO; d: number } {
  if (!b.arc) {
    const dx = b.bx - b.ax, dy = b.by - b.ay, L = Math.hypot(dx, dy);
    const t = Math.min(1, Math.max(0, ((px - b.ax) * dx + (py - b.ay) * dy) / (L * L))), x = b.ax + t * dx, y = b.ay + t * dy;
    return { x, y, t: [dx / L, dy / L], d: Math.hypot(px - x, py - y) };
  }
  const { cx, cy, r, a0, sw } = b.arc, phi = Math.atan2(py - cy, px - cx);
  // Cât s-a mers pe arc, în sensul lui, de la start până la direcția punctului (în [0, 2π)).
  let s = (sw > 0 ? phi - a0 : a0 - phi) % (2 * Math.PI);
  if (s < 0) s += 2 * Math.PI;
  if (s <= Math.abs(sw)) {
    const x = cx + r * Math.cos(phi), y = cy + r * Math.sin(phi);
    return { x, y, t: tangentaArcO(sw, phi), d: Math.hypot(px - x, py - y) };
  }
  const A = capatO(b, false), B = capatO(b, true), da = Math.hypot(px - A.x, py - A.y), db = Math.hypot(px - B.x, py - B.y);
  return da <= db ? { ...A, d: da } : { ...B, d: db };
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

/** Înăuntrul căii închise (par-impar, raza spre +x), cu arcele exacte. */
function inauntruO(px: number, py: number, bs: readonly BucataO[]): boolean {
  let in_ = false;
  for (const b of bs) {
    if (!b.arc) {
      if ((b.ay > py) !== (b.by > py) && px < ((b.bx - b.ax) * (py - b.ay)) / (b.by - b.ay) + b.ax) in_ = !in_;
      continue;
    }
    const { cx, cy, r, a0, sw } = b.arc, dy = py - cy;
    if (!(Math.abs(dy) < r)) continue;
    const dx = Math.sqrt(r * r - dy * dy);
    for (const x of [cx - dx, cx + dx]) {
      if (!(x > px)) continue;
      let s = (sw > 0 ? Math.atan2(dy, x - cx) - a0 : a0 - Math.atan2(dy, x - cx)) % (2 * Math.PI);
      if (s < 0) s += 2 * Math.PI;
      if (s <= Math.abs(sw)) in_ = !in_;
    }
  }
  return in_;
}

/** Punctul e înăuntrul căii închise (par-impar, raza spre +x, cu arcele exacte)? */
export const inauntruCaleO = (px: number, py: number, c: CaleO): boolean => inauntruO(px, py, bucatiO(c));

/** Limita colțului din ADR (§2): t_in · t_out ≥ −(1 − 2 / 10²), adică lungimea colțului cel mult 10 lățimi. */
const COS_LIMITA_O = 1 - 2 / (10 * 10);
/** Cât de aproape de 0 e o egalitate (o normală, un punct cel mai apropiat), relativ la distanță. */
const EGAL_O = 1e-9;

/** h al extrudării în punct (înaintea startului, scării și limitei); NaN = gol. Forța brută peste toate părțile căii. */
export function extrudareO(px: number, py: number, c: CaleO, p: ProfilFunctieO, o: ExtrudareO): number {
  const bs = bucatiO(c), n = bs.length, W = p.latime, inauntru = c.inchisa ? inauntruO(px, py, bs) : false;
  let best = Infinity, h = NaN;
  // În rotunjirea coordonatelor, o distanță e 0 (punctul e pe cale) și o parte e nedeslușită (punctul e pe linia care desparte
  // părțile): atunci, partea așezării. La egalitate (în 1e-12 relativ), rămâne partea dinainte.
  const zero = 1e-12 * (1 + Math.abs(px) + Math.abs(py)), implicit = o.asezare === 'dreapta' ? -1 : 1;
  const parte = (d0: number, cr: number): void => {
    const d = d0 <= zero ? 0 : d0, latura = cr > zero ? 1 : cr < -zero ? -1 : implicit;
    const s = c.inchisa ? (inauntru ? d : -d) : latura * d;
    const u = o.asezare === 'mijloc' ? W / 2 - s : o.asezare === 'stanga' ? s : -s;
    if (u >= 0 && u <= W && d < best - 1e-12 * (1 + d)) { best = d; h = p.h(u); }
  };
  const apr = bs.map((b) => apropiatO(b, px, py));
  // Capătul bucății k e punctul ei cel mai apropiat?
  const laCapat = (k: number, sfarsit: boolean): boolean => {
    const E = capatO(bs[k]!, sfarsit), d = Math.hypot(px - E.x, py - E.y);
    return d <= apr[k]!.d + EGAL_O * (1 + apr[k]!.d);
  };
  bs.forEach((b, i) => {
    const P = apr[i]!, ex = px - P.x, ey = py - P.y;
    // Banda: punctul cel mai apropiat e în interiorul bucății (p − P perpendicular pe tangenta în P).
    if (Math.abs(ex * P.t[0] + ey * P.t[1]) <= EGAL_O * (1 + P.d)) parte(P.d, cross(P.t[0], P.t[1], ex, ey));
    if (c.inchisa || i < n - 1) {
      // Vârful de la capătul bucății: punctul cel mai apropiat al amândurora.
      const j = (i + 1) % n;
      if (laCapat(i, true) && laCapat(j, false)) {
        const V = capatO(b, true), [ix, iy] = V.t, [ox, oy] = capatO(bs[j]!, false).t, vx = px - V.x, vy = py - V.y;
        const ci = cross(ix, iy, vx, vy), co = cross(ox, oy, vx, vy), intoarcere = cross(ix, iy, ox, oy);
        const latura = Math.abs(intoarcere) > 1e-12 ? (intoarcere > 0 ? -1 : 1) : ci;
        const inColt = o.colturi === 'ascutite' && ix * ox + iy * oy >= -COS_LIMITA_O;
        parte(inColt ? Math.max(Math.abs(ci), Math.abs(co)) : Math.hypot(vx, vy), latura);
      }
    } else if (o.capete === 'rotunjite' && laCapat(i, true)) {
      const E = capatO(b, true);
      parte(Math.hypot(px - E.x, py - E.y), cross(E.t[0], E.t[1], px - E.x, py - E.y));
    }
    if (!c.inchisa && i === 0 && o.capete === 'rotunjite' && laCapat(0, false)) {
      const S = capatO(b, false);
      parte(Math.hypot(px - S.x, py - S.y), cross(S.t[0], S.t[1], px - S.x, py - S.y));
    }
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
