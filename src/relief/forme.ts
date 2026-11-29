/**
 * Stratul din formă (ADR 0325 §1, felia 19.1↑a): din contururi închise (citite par-impar ca o regiune), pe grila unui relief,
 * înălțimea după un profil al distanței exacte de la centrul fiecărei celule la contur; în afara regiunii, gol (NaN).
 *
 * - **Contururile** sunt cele ale geometriei (`src/geom/conturBaza.ts`): liniile și arcele exact (arcul, din bulge, cu centrul
 *   și raza din coardă), cubicele aplatizate la 0,001 mm (T2). Doar cele închise fac regiunea.
 * - **Regiunea:** pe fiecare rând, tăieturile dreptei y = centrul rândului cu laturile (arcele, despărțite în bucăți monotone pe
 *   y, la vârf și la fund), cu regula jumătății deschise [y_min, y_max); o celulă e înăuntru când are la dreapta ei un număr
 *   impar de tăieturi.
 * - **Distanța:** exactă, cea mai mică dintre distanțele la toate laturile. Ca să nu se socotească toate pe fiecare celulă, un
 *   arbore pe blocuri: dintr-un bloc cu centrul o și jumătatea diagonalei h, cea mai apropiată latură a oricărui punct al lui
 *   are d(o) ≤ min d(o) + 2h, deci doar laturile acelea rămân candidate (și pentru sferturile blocului, dintre ele).
 * - **Profilurile** (tabelul ADR-ului): plan H; unghi d · tan α; rotunjit (H / ρ) · √(ρ² − (ρ − min(d, ρ))²); cupolă
 *   H · √(1 − (1 − d / D)²), cu D cea mai mare distanță dintre celulele regiunii. Înălțimea: min(start + scara · f(d), limita).
 *
 * Doar + − × ÷, √ și comparații: aceeași hartă în Node și în browser (ADR 0310 §3). Tangenta e a noastră (`tanGrade`).
 */
import type { Contur } from '../geom/conturBaza.ts';

/** Conturul unei forme (`src/geom`), pentru cine nu importă geometria (workerul reliefului). */
export type ConturForma = Contur;

export type Profil =
  | { readonly fel: 'plan'; readonly inaltime: number }
  | { readonly fel: 'unghi'; readonly unghi: number }
  | { readonly fel: 'rotunjit'; readonly raza: number; readonly inaltime: number }
  | { readonly fel: 'cupola'; readonly inaltime: number };

export type ParametriForma = {
  readonly profil: Profil;
  /** Înălțimea de start (mm), adăugată profilului. */
  readonly start: number;
  /** Scara profilului (fără unitate, pozitivă). */
  readonly scara: number;
  /** Plafonul înălțimii (mm); lipsă, fără plafon. */
  readonly limita?: number;
};

export type GrilaForma = { readonly nx: number; readonly ny: number; readonly celula: number };

export type StratForma =
  | { readonly ok: true; readonly valori: Float32Array; readonly celule: number; readonly dMax: number }
  | { readonly ok: false; readonly motiv: string };

/** Abaterea cea mai mare a liniilor care înlocuiesc o cubică (mm, T2). */
export const TOLERANTA_CUBICE = 0.001;

const PI = 3.141592653589793;

/** sin și cos pe [0, π/4], din serii (până la x²³ și x²²): sub un ulp de valoarea adevărată. */
function sinCosMic(x: number): readonly [number, number] {
  const x2 = x * x;
  let s = 0, c = 0;
  for (let k = 11; k >= 0; k--) {
    s = 1 / ((2 * k + 2) * (2 * k + 3)) * -x2 * s + 1;
    c = 1 / ((2 * k + 1) * (2 * k + 2)) * -x2 * c + 1;
  }
  return [x * s, c];
}

/**
 * sin și cos ale unghiului t, în grade, oricare ar fi, doar cu + − × ÷ (determinist pe orice motor, ca harta unui strat să fie
 * aceeași în browser și în Node): unghiul adus în [0°, 90°), apoi în [0°, 45°], cu seriile de mai sus. Multiplii de 90° dau
 * exact 0 și ±1. Planul înclinat (ADR 0325 §4, felia 19.1↑f) îl folosește pentru direcție.
 */
export function sinCosGrade(t: number): readonly [number, number] {
  const r = t - 360 * Math.floor(t / 360), k = Math.floor(r / 90), x = r - 90 * k;
  let s: number, c: number;
  if (x <= 45) [s, c] = sinCosMic((x * PI) / 180);
  else { const [a, b] = sinCosMic(((90 - x) * PI) / 180); s = b; c = a; }
  // 0 − x, nu −x: sin 180° e 0, nu −0.
  switch (k) {
    case 0: return [s, c];
    case 1: return [c, 0 - s];
    case 2: return [0 - s, 0 - c];
    default: return [0 - c, s];
  }
}

/** tan(α), α în grade, pentru 0 < α < 90, doar cu + − × ÷ (determinist pe orice motor; câteva ulp față de `Math.tan`). */
export function tanGrade(alfa: number): number {
  if (alfa === 45) return 1;
  if (alfa < 45) { const [s, c] = sinCosMic((alfa * PI) / 180); return s / c; }
  const [s, c] = sinCosMic(((90 - alfa) * PI) / 180);
  return c / s;
}

/**
 * arctan(x), în grade, doar cu + − × ÷ și √ (determinist pe orice motor, ca harta pantelor din analiză, ADR 0325 §6, să fie
 * aceeași în browser și în Node): peste 1, 90° − arctan(1 / x); apoi unghiul înjumătățit de două ori (arctan y =
 * 2·arctan(y / (1 + √(1 + y²)))), deci argumentul sub tan(11,25°), și seria lui Taylor (eroarea sub 1e-17 rad). 0 dă 0, ∞ dă 90.
 */
export function atanGrade(x: number): number {
  if (x < 0) return 0 - atanGrade(0 - x);
  if (x > 1) return 90 - atanGrade(1 / x);
  let y = x;
  for (let k = 0; k < 2; k++) y = y / (1 + Math.sqrt(1 + y * y));
  const y2 = y * y;
  let s = 0;
  for (let n = 12; n >= 0; n--) s = 1 / (2 * n + 1) - y2 * s;
  return (4 * y * s * 180) / PI;
}

/**
 * De ce nu se poate face stratul cu acești parametri, sau null. Cu `razaDinGrosime` (relieful din text, ADR 0325 §3), raza
 * rotunjitului nu se citește: o dă regiunea (D), deci nu se judecă.
 */
export function motivForma(o: ParametriForma, razaDinGrosime = false): string | null {
  const finit = (v: number): boolean => Number.isFinite(v);
  if (!finit(o.start)) return 'înălțimea de start trebuie să fie un număr';
  if (!(finit(o.scara) && o.scara > 0)) return 'scara trebuie să fie un număr pozitiv';
  if (o.limita !== undefined && !finit(o.limita)) return 'limita trebuie să fie un număr';
  const p = o.profil;
  switch (p.fel) {
    case 'plan': case 'cupola':
      return finit(p.inaltime) ? null : 'înălțimea profilului trebuie să fie un număr';
    case 'unghi':
      return finit(p.unghi) && p.unghi > 0 && p.unghi < 90 ? null : 'unghiul trebuie să fie între 0° și 90° (fără capete)';
    case 'rotunjit':
      if (!razaDinGrosime && !(finit(p.raza) && p.raza > 0)) return 'raza racordării trebuie să fie un număr pozitiv';
      return finit(p.inaltime) ? null : 'înălțimea profilului trebuie să fie un număr';
  }
}

/**
 * O latură a regiunii: linia [a, b], sau arcul în sens trigonometric de la a la b, cu centrul c, raza r și `mare` = baleiajul
 * peste π (un arc orar e trecut în trigonometric, cu capetele schimbate).
 */
type Latura =
  | { readonly arc: false; readonly ax: number; readonly ay: number; readonly bx: number; readonly by: number }
  | {
    readonly arc: true; readonly ax: number; readonly ay: number; readonly bx: number; readonly by: number;
    readonly cx: number; readonly cy: number; readonly r: number; readonly mare: boolean;
  };

/** Direcția (vx, vy), dinspre centru, e pe arcul trigonometric de la a la b (vezi `Latura`)? */
function peArc(l: Extract<Latura, { arc: true }>, vx: number, vy: number): boolean {
  const ux = l.ax - l.cx, uy = l.ay - l.cy, wx = l.bx - l.cx, wy = l.by - l.cy;
  if (!l.mare) return ux * vy - uy * vx >= 0 && vx * wy - vy * wx >= 0;
  // Peste π: e pe arc dacă nu e strict pe arcul mic, trigonometric, de la b la a.
  return !(wx * vy - wy * vx > 0 && vx * uy - vy * ux > 0);
}

/** Laturile contururilor închise: liniile și arcele exact, cubicele aplatizate (toleranța T2). */
function laturi(contururi: readonly Contur[]): Latura[] {
  const out: Latura[] = [];
  const linie = (ax: number, ay: number, bx: number, by: number): void => { if (ax !== bx || ay !== by) out.push({ arc: false, ax, ay, bx, by }); };
  for (const c of contururi) {
    if (!c.inchis) continue;
    const n = c.varfuri.length;
    for (let i = 0; i < n; i++) {
      const va = c.varfuri[i]!, vb = c.varfuri[(i + 1) % n]!, a = va.p, b = vb.p, s = va.s;
      if (s.tip === 'L') { linie(a.x, a.y, b.x, b.y); continue; }
      if (s.tip === 'A') {
        const beta = s.bulge;
        if (!(Math.abs(beta) > 1e-12) || (a.x === b.x && a.y === b.y)) { linie(a.x, a.y, b.x, b.y); continue; }
        const dx = b.x - a.x, dy = b.y - a.y, f = (1 - beta * beta) / (4 * beta);
        const cx = (a.x + b.x) / 2 - f * dy, cy = (a.y + b.y) / 2 + f * dx;
        const r = (Math.sqrt(dx * dx + dy * dy) * (1 + beta * beta)) / (4 * Math.abs(beta));
        const [p, q] = beta > 0 ? [a, b] : [b, a];
        out.push({ arc: true, ax: p.x, ay: p.y, bx: q.x, by: q.y, cx, cy, r, mare: Math.abs(beta) > 1 });
        continue;
      }
      // Cubica: n bucăți egale ale parametrului, cu abaterea cel mult 3/4 · M / n² (M: cea mai mare diferență a doua a punctelor).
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
  }
  return out;
}

/** O bucată monotonă pe y a unei laturi: linia, sau un sfert de cerc de partea `latura` (±1) a centrului. */
type Bucata = { readonly ylo: number; readonly yhi: number; readonly x: (y: number) => number };

/** Bucățile monotone pe y ale laturilor (arcele, despărțite la vârful și la fundul cercului, când sunt pe ele). */
function bucati(ls: readonly Latura[]): Bucata[] {
  const out: Bucata[] = [];
  for (const l of ls) {
    if (!l.arc) {
      if (l.ay === l.by) continue;
      const { ax, ay, bx, by } = l, k = (bx - ax) / (by - ay);
      out.push({ ylo: Math.min(ay, by), yhi: Math.max(ay, by), x: (y) => ax + (y - ay) * k });
      continue;
    }
    // Punctele arcului în ordine trigonometrică: începutul, vârful și fundul (cât sunt pe arc, ordonate după unghiul de la
    // început, printr-un pseudo-unghi fără trigonometrie), capătul.
    const { cx, cy, r } = l, pseudo = (vx: number, vy: number): number => {
      const s = Math.abs(vx) + Math.abs(vy), t = vy / s;
      return vx >= 0 ? (vy >= 0 ? t : 4 + t) : 2 - t;
    };
    const p0 = pseudo(l.ax - cx, l.ay - cy), rel = (vx: number, vy: number): number => { const d = pseudo(vx, vy) - p0; return d < 0 ? d + 4 : d; };
    const pct: { x: number; y: number; t: number }[] = [{ x: l.ax, y: l.ay, t: 0 }];
    for (const [vx, vy] of [[0, 1], [0, -1]] as const) {
      if (peArc(l, vx, vy)) { const t = rel(vx, vy); if (t > 0) pct.push({ x: cx, y: cy + vy * r, t }); }
    }
    pct.sort((p, q) => p.t - q.t);
    pct.push({ x: l.bx, y: l.by, t: 4 });
    for (let k = 0; k + 1 < pct.length; k++) {
      const p = pct[k]!, q = pct[k + 1]!;
      if (p.y === q.y) continue;
      // În sens trigonometric, partea dreaptă urcă, cea stângă coboară.
      const latura = q.y > p.y ? 1 : -1;
      out.push({ ylo: Math.min(p.y, q.y), yhi: Math.max(p.y, q.y), x: (y) => { const h = y - cy; return cx + latura * Math.sqrt(Math.max(0, r * r - h * h)); } });
    }
  }
  return out;
}

/** Celulele din regiune (1), par-impar, rând cu rând. */
function regiune(g: GrilaForma, bs: readonly Bucata[]): Uint8Array {
  const { nx, ny, celula: c } = g, m = new Uint8Array(nx * ny), xs: number[] = [];
  for (let j = 0; j < ny; j++) {
    const y = (j + 0.5) * c;
    xs.length = 0;
    for (const b of bs) if (b.ylo <= y && y < b.yhi) xs.push(b.x(y));
    if (xs.length === 0) continue;
    xs.sort((p, q) => p - q);
    // Celula i e înăuntru dacă la dreapta centrului ei sunt un număr impar de tăieturi.
    let k = 0;
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * c;
      while (k < xs.length && xs[k]! <= x) k++;
      if ((xs.length - k) % 2 === 1) m[j * nx + i] = 1;
    }
  }
  return m;
}

/**
 * Regiunea contururilor închise pe grilă (par-impar, cu centrele celulelor): 1 înăuntru, 0 în afară (ADR 0325 §2, Zero și Zero
 * Rest, felia 19.1↑d). Aceeași regiune ca a stratului din formă.
 */
export function mascaForma(g: GrilaForma, contururi: readonly Contur[]): Uint8Array {
  return regiune(g, bucati(laturi(contururi)));
}

/** Distanța de la (px, py) la latură. */
function distanta(l: Latura, px: number, py: number): number {
  if (l.arc) {
    const vx = px - l.cx, vy = py - l.cy, rho = Math.sqrt(vx * vx + vy * vy);
    if (rho === 0) return l.r;
    if (peArc(l, vx, vy)) return Math.abs(rho - l.r);
    const ax = px - l.ax, ay = py - l.ay, bx = px - l.bx, by = py - l.by;
    return Math.sqrt(Math.min(ax * ax + ay * ay, bx * bx + by * by));
  }
  const dx = l.bx - l.ax, dy = l.by - l.ay, l2 = dx * dx + dy * dy;
  let t = ((px - l.ax) * dx + (py - l.ay) * dy) / l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - (l.ax + t * dx), ey = py - (l.ay + t * dy);
  return Math.sqrt(ex * ex + ey * ey);
}

/** Cel mai mic bloc al arborelui (celule pe latură), sub care distanța se socotește pe celule. */
const BLOC_MIC = 8;

/**
 * Distanța exactă de la centrul fiecărei celule a regiunii la contur; în afara regiunii, NaN. Arborele de candidați: vezi
 * capul fișierului.
 */
export function distanteForma(g: GrilaForma, contururi: readonly Contur[]): Float64Array {
  const ls = laturi(contururi);
  return distanteInMasca(g, ls, regiune(g, bucati(ls)));
}

/**
 * Distanța exactă de la centrul fiecărei celule a grilei (înăuntru și în afară) la contur (estomparea între contururi, ADR 0325
 * §5, felia 19.1↑h-2); fără nicio latură, NaN peste tot.
 */
export function distanteLaContur(g: GrilaForma, contururi: readonly Contur[]): Float64Array {
  return distanteInMasca(g, laturi(contururi), new Uint8Array(g.nx * g.ny).fill(1));
}

/** Distanța exactă la laturile `ls` pe celulele măștii `m` (1); în rest, NaN. */
function distanteInMasca(g: GrilaForma, ls: readonly Latura[], m: Uint8Array): Float64Array {
  const { nx, ny, celula: c } = g;
  const d = new Float64Array(nx * ny).fill(NaN);
  if (ls.length === 0) return d;
  // Prefixele celulelor pline, ca un bloc fără nicio celulă a regiunii să se sară.
  const pref = new Int32Array((nx + 1) * (ny + 1));
  for (let j = 0; j < ny; j++) {
    let rand = 0;
    for (let i = 0; i < nx; i++) { rand += m[j * nx + i]!; pref[(j + 1) * (nx + 1) + i + 1] = pref[j * (nx + 1) + i + 1]! + rand; }
  }
  const pline = (i0: number, i1: number, j0: number, j1: number): number =>
    pref[j1 * (nx + 1) + i1]! - pref[j0 * (nx + 1) + i1]! - pref[j1 * (nx + 1) + i0]! + pref[j0 * (nx + 1) + i0]!;
  const toti = new Int32Array(ls.length);
  for (let k = 0; k < ls.length; k++) toti[k] = k;
  const bloc = (i0: number, i1: number, j0: number, j1: number, cand: Int32Array): void => {
    if (pline(i0, i1, j0, j1) === 0) return;
    // Centrul blocului (centrele celulelor lui de la i0 la i1 − 1) și jumătatea diagonalei.
    const ox = ((i0 + i1) / 2) * c, oy = ((j0 + j1) / 2) * c, hx = ((i1 - i0 - 1) / 2) * c, hy = ((j1 - j0 - 1) / 2) * c;
    const h = Math.sqrt(hx * hx + hy * hy);
    const dc = new Float64Array(cand.length);
    let min = Infinity;
    for (let k = 0; k < cand.length; k++) { const v = distanta(ls[cand[k]!]!, ox, oy); dc[k] = v; if (v < min) min = v; }
    // Cu o rezervă pentru rotunjiri: mulțimea rămâne mai largă, niciodată mai strâmtă.
    const prag = min + 2 * h + 1e-9 * (1 + min + h);
    let n = 0;
    for (let k = 0; k < cand.length; k++) if (dc[k]! <= prag) n++;
    const rest = new Int32Array(n);
    for (let k = 0, q = 0; k < cand.length; k++) if (dc[k]! <= prag) rest[q++] = cand[k]!;
    if ((i1 - i0 <= BLOC_MIC && j1 - j0 <= BLOC_MIC) || rest.length <= 2) {
      for (let j = j0; j < j1; j++) {
        const y = (j + 0.5) * c;
        for (let i = i0; i < i1; i++) {
          if (m[j * nx + i] !== 1) continue;
          const x = (i + 0.5) * c;
          let v = Infinity;
          for (let k = 0; k < rest.length; k++) { const w = distanta(ls[rest[k]!]!, x, y); if (w < v) v = w; }
          d[j * nx + i] = v;
        }
      }
      return;
    }
    const im = (i0 + i1) >> 1, jm = (j0 + j1) >> 1;
    if (i1 - i0 > 1 && j1 - j0 > 1) {
      bloc(i0, im, j0, jm, rest); bloc(im, i1, j0, jm, rest); bloc(i0, im, jm, j1, rest); bloc(im, i1, jm, j1, rest);
    } else if (i1 - i0 > 1) {
      bloc(i0, im, j0, j1, rest); bloc(im, i1, j0, j1, rest);
    } else {
      bloc(i0, i1, j0, jm, rest); bloc(i0, i1, jm, j1, rest);
    }
  };
  bloc(0, nx, 0, ny, toti);
  return d;
}

/** f(d) al profilului (D: cea mai mare distanță din regiune; doar cupola o folosește). */
function profil(p: Profil, d: number, D: number, tan: number): number {
  switch (p.fel) {
    case 'plan': return p.inaltime;
    case 'unghi': return d * tan;
    case 'rotunjit': { const r = p.raza, q = r - (d < r ? d : r); return (p.inaltime / r) * Math.sqrt(r * r - q * q); }
    case 'cupola': { const t = 1 - d / D; return p.inaltime * Math.sqrt(1 - t * t); }
  }
}

/**
 * Stratul din formă: înălțimile pe grilă (golul în afara regiunii), câte celule are regiunea și D. Cu `razaDinGrosime`
 * (relieful din text, ADR 0325 §3, răspunsul 4a), raza rotunjitului e D, jumătate din grosimea cea mai mare a regiunii: e
 * chiar raza scrisă D, bit cu bit (cine o ține, de exemplu rețeta, o ia din `dMax`); pe celelalte profiluri nu schimbă nimic.
 */
export function stratDinForma(g: GrilaForma, contururi: readonly Contur[], o: ParametriForma, razaDinGrosime = false): StratForma {
  const motiv = motivForma(o, razaDinGrosime);
  if (motiv) return { ok: false, motiv };
  const d = distanteForma(g, contururi), n = g.nx * g.ny;
  let D = 0, celule = 0;
  for (let k = 0; k < n; k++) { const v = d[k]!; if (v === v) { celule++; if (v > D) D = v; } }
  if (celule === 0) return { ok: false, motiv: 'regiunea nu cuprinde centrul niciunei celule a reliefului (doar contururile închise fac regiunea)' };
  const p: Profil = razaDinGrosime && o.profil.fel === 'rotunjit' ? { ...o.profil, raza: D } : o.profil;
  if (p.fel === 'rotunjit' && !(p.raza > 0)) return { ok: false, motiv: 'regiunea e prea subțire pentru grila reliefului: n-are grosime' };
  const valori = new Float32Array(n).fill(NaN), tan = p.fel === 'unghi' ? tanGrade(p.unghi) : 0, lim = o.limita ?? Infinity;
  for (let k = 0; k < n; k++) {
    const v = d[k]!;
    if (v !== v) continue;
    const z = o.start + o.scara * profil(p, v, D, tan);
    valori[k] = z < lim ? z : lim;
  }
  return { ok: true, valori, celule, dMax: D };
}
