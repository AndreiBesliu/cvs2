/**
 * ORACOLUL ÎMBINĂRILOR RELIEFULUI (ADR 0382). ZERO importuri din `src/`. Scris din textul ADR-ului, înaintea nucleului: fiecare
 * funcție `...O` face ce cere decizia, cât mai direct (o singură formulă, fără optimizări), pe o grilă nx × ny cu celula c
 * (j în sus, centrele celulelor la ((i + ½) c, (j + ½) c)); golul e NaN.
 *
 * - **Oglindirea** (§1): o permutare de indici, min / max dintre indice și oglinda lui (nu bucla nucleului); mijlocul unei
 *   laturi impare rămâne.
 * - **Decuparea** (§2): în afara regiunii, gol; înăuntru, dreaptă: neatins; teșită: |z| ≤ d · tan α, cu semnul lui z.
 * - **Îmbinarea spre contur** (§3): înăuntru, z′ = h + (z − h) · f(min(1, d / w)), cu f liniar, lin (t²(3 − 2t)) sau rotunjit
 *   (√(1 − (1 − t)²)).
 * - **Trecerea** (§4): t · A + (1 − t) · B, cu t dat ca funcție a punctului (din distanțe, de cel care cheamă), golul unuia
 *   luat 0 cât celălalt e plin.
 * - **Anvelopa** (§5): harta P(u, v) = (1 − v) J(u) + v S(u), cu ghidurile date exact (funcții ale lui u), inversată altfel decât
 *   nucleul: u prin înjumătățire pe semnul lui (S(u) − J(u)) × (P − J(u)), apoi v din proiecție; valoarea, din sursa dată ca
 *   funcție a punctului din cutie (o sursă liniară e exactă și biliniar).
 * Regiunea și distanța la contur sunt date de cel care cheamă, ca funcții (pe hârtie: cercul, d = R − r).
 */

export type GrilaO = { readonly nx: number; readonly ny: number; readonly celula: number };
export type DirectieO = 'stanga-dreapta' | 'dreapta-stanga' | 'jos-sus' | 'sus-jos';

/** Centrul celulei (i, j), în mm ai grilei. */
export const centruO = (g: GrilaO, i: number, j: number): readonly [number, number] => [(i + 0.5) * g.celula, (j + 0.5) * g.celula];

/**
 * Oglindirea ca permutare de indici (scrisă din ADR, altfel decât nucleul): stânga peste dreapta, fiecare coloană ia coloana cea
 * mai din stânga dintre ea și oglinda ei, min(i, nx − 1 − i); dreapta peste stânga, cea mai din dreapta, max(…); jos peste sus și
 * sus peste jos, la fel pe rânduri (j în sus). Mijlocul unei laturi impare e propria oglindă.
 */
export function oglindaO(v: ArrayLike<number>, g: GrilaO, d: DirectieO): Float64Array {
  const { nx, ny } = g, out = new Float64Array(nx * ny);
  const col = (i: number): number => (d === 'stanga-dreapta' ? Math.min(i, nx - 1 - i) : d === 'dreapta-stanga' ? Math.max(i, nx - 1 - i) : i);
  const rand = (j: number): number => (d === 'jos-sus' ? Math.min(j, ny - 1 - j) : d === 'sus-jos' ? Math.max(j, ny - 1 - j) : j);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out[j * nx + i] = v[rand(j) * nx + col(i)] ?? NaN;
  return out;
}

export type RegiuneO = { readonly inauntru: (x: number, y: number) => boolean; readonly d: (x: number, y: number) => number };

/** Regiunea cercului cu centrul (cx, cy) și raza R: înăuntru r < R, d = R − r. */
export const cercO = (cx: number, cy: number, R: number): RegiuneO => ({
  inauntru: (x, y) => Math.hypot(x - cx, y - cy) < R,
  d: (x, y) => R - Math.hypot(x - cx, y - cy),
});

export function decupareO(v: ArrayLike<number>, g: GrilaO, r: RegiuneO, unghi: number | null): Float64Array {
  const out = new Float64Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const [x, y] = centruO(g, i, j), k = j * g.nx + i, z = v[k] ?? NaN;
      if (!r.inauntru(x, y)) { out[k] = NaN; continue; }
      if (unghi === null || z !== z) { out[k] = z; continue; }
      const lim = r.d(x, y) * Math.tan((unghi * Math.PI) / 180);
      out[k] = Math.sign(z) * Math.min(Math.abs(z), lim);
    }
  }
  return out;
}

export type ProfilO = 'liniar' | 'lin' | 'rotunjit';
export const profilO = (p: ProfilO, t: number): number => (p === 'liniar' ? t : p === 'lin' ? t * t * (3 - 2 * t) : Math.sqrt(1 - (1 - t) * (1 - t)));

export function spreConturO(v: ArrayLike<number>, g: GrilaO, r: RegiuneO, w: number, h: number, p: ProfilO): Float64Array {
  const out = new Float64Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const [x, y] = centruO(g, i, j), k = j * g.nx + i, z = v[k] ?? NaN;
      out[k] = !r.inauntru(x, y) || z !== z ? z : h + (z - h) * profilO(p, Math.min(1, r.d(x, y) / w));
    }
  }
  return out;
}

/**
 * Trecerea din definiție (§4), cu ponderea dată ca funcție a centrului celulei (cel care cheamă o scrie din distanțe: pe hârtie,
 * proiecția pe dreapta dintre reperele liniare, ori distanța la centru). Stratul nou e t′ · A + (1 − t′) · B, cu t′ = t (liniar)
 * ori t²(3 − 2t) (lin); golul unuia e 0 cât celălalt e plin; golul amândurora rămâne gol.
 */
export function trecereO(a: ArrayLike<number>, b: ArrayLike<number>, g: GrilaO, pondere: (x: number, y: number) => number, lin: boolean): Float64Array {
  const out = new Float64Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const k = j * g.nx + i, za = a[k] ?? NaN, zb = b[k] ?? NaN, [x, y] = centruO(g, i, j), t = pondere(x, y);
      const w = lin ? t * t * (3 - 2 * t) : t;
      out[k] = za !== za && zb !== zb ? NaN : w * (za !== za ? 0 : za) + (1 - w) * (zb !== zb ? 0 : zb);
    }
  }
  return out;
}

export type PunctO = { readonly x: number; readonly y: number };
/** Un ghid exact: punctul de la parametrul u în [0, 1] (pe lungime sau pe X, după cum îl dă cel care cheamă). */
export type GhidO = (u: number) => PunctO;
export type CutieO = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number };

/**
 * (u, v) cu P(u, v) = p, sau null dacă p nu e în fâșie: u prin înjumătățire pe semnul produsului vectorial (fâșia fără pliu are
 * semnul schimbat o singură dată între capete), v din proiecția lui p pe J(u)S(u).
 */
export function inversaO(J: GhidO, S: GhidO, p: PunctO, eps = 1e-9): { readonly u: number; readonly v: number } | null {
  const g = (u: number): number => { const a = J(u), b = S(u); return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); };
  let lo = 0, hi = 1, glo = g(0);
  const ghi = g(1);
  if (glo === 0) hi = 0;
  else if (ghi === 0) lo = 1;
  else if (Math.sign(glo) === Math.sign(ghi)) return null;
  for (let it = 0; it < 200 && hi - lo > 1e-15; it++) {
    const m = (lo + hi) / 2, gm = g(m);
    if (Math.sign(gm) === Math.sign(glo)) { lo = m; glo = gm; } else hi = m;
  }
  const u = (lo + hi) / 2, a = J(u), b = S(u), dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
  const v = ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2;
  if (v < -eps || v > 1 + eps) return null;
  // P trebuie să stea chiar pe segment (nu doar pe dreapta lui).
  const qx = a.x + v * dx - p.x, qy = a.y + v * dy - p.y;
  return Math.hypot(qx, qy) <= 1e-6 * (1 + Math.sqrt(L2)) ? { u, v: Math.min(1, Math.max(0, v)) } : null;
}

/**
 * Anvelopa pe grilă: fiecare celulă, cu inversa ei, ia sursa în (x0 + u W, y0 + v H); în afara fâșiei, gol. `sursa` e o funcție
 * a punctului din cutie (pe hârtie, una liniară: biliniarul nucleului o dă exact).
 */
export function anvelopaO(g: GrilaO, J: GhidO, S: GhidO, k: CutieO, sursa: (x: number, y: number) => number): Float64Array {
  const out = new Float64Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const [x, y] = centruO(g, i, j), q = inversaO(J, S, { x, y });
      out[j * g.nx + i] = q ? sursa(k.x0 + q.u * (k.x1 - k.x0), k.y0 + q.v * (k.y1 - k.y0)) : NaN;
    }
  }
  return out;
}

/** Arcul trigonometric de rază R, centrul (cx, cy), de la unghiul a0 la a1 (radiani), parcurs pe lungime: unghiul la fracțiunea u. */
export const arcO = (cx: number, cy: number, R: number, a0: number, a1: number): GhidO => (u) => {
  const a = a0 + u * (a1 - a0);
  return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
};
/** Segmentul de la A la B, parcurs pe lungime. */
export const segmentO = (A: PunctO, B: PunctO): GhidO => (u) => ({ x: A.x + u * (B.x - A.x), y: A.y + u * (B.y - A.y) });
