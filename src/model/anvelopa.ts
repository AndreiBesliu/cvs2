/**
 * Anvelopa (ADR 0184, felia 10.6↑a), pură: formele alese se întind între două curbe-ghid, cea de jos și cea de sus. Cutia
 * comună a formelor (pe foaie) e dreptunghiul [x0, x1] × [y0, y1]; un punct (x, y) are u = (x − x0) / (x1 − x0) și
 * v = (y − y0) / (y1 − y0) și ajunge în P(u, v) = (1 − v) · J(u) + v · S(u), unde J și S sunt ghidurile parcurse după u:
 * - **pe lungime** (implicit): J(u) e punctul de la fracțiunea u din lungimea ghidului, pornit din capătul cu x mai mic;
 * - **pe X**: J(u) e punctul ghidului de la x = x0 + u · (x1 − x0); ghidul trebuie să meargă doar spre dreapta (sau doar spre
 *   stânga) și să acopere toată lățimea cutiei.
 * Ghidul de jos e cel cu media y mai mică (al marginii y0 a cutiei), media fiind pe lungime (integrala lui y pe parcurgere,
 * împărțită la lungime), deci nu depinde de felul segmentelor; ordinea alegerii lor nu contează.
 *
 * Fiecare segment al unei forme devine bucăți de curbă: pe intervalul [t0, t1] al parametrului lui, cubica Hermite cu capetele
 * și tangentele hărții (tangentele, prin derivata ei: ∂P/∂u · u′ + ∂P/∂v · v′); bucata se primește doar dacă, în 12 puncte ale
 * intervalului, cubica stă la cel mult toleranța de punctul hărții cu același parametru (deci și abaterea Hausdorff încape),
 * altfel se înjumătățește. O bucată cu mânerele pe coardă devine linie. Colțurile rămân vârfuri (capetele segmentelor vechi), iar
 * ghidurile se citesc exact (pe segmentele lor, nu pe o polilinie): punctele lor stau pe curbă, doar lungimea se citește dintr-un
 * tabel des.
 */
import { numarSegmente, segment, type Contur, type Punct } from '../geom/contur.ts';
import type { Cutie } from '../geom/cutie.ts';
import type { VarfDoc } from './document.ts';
import { derivataPe, punctPe, type Seg } from '../geom/segPunct.ts';

export type GhidareAnvelopa = 'lungime' | 'x';

/** Câte puncte are tabelul lungimii pe fiecare segment al unui ghid. */
const PE_SEGMENT = 256;
/** Cel mai adânc se înjumătățește o bucată (2^14 bucăți pe un segment). */
const ADANCIME = 14;
/** Cel mult atâtea segmente noi pe o formă: peste, anvelopa se refuză (`prea-multe`). */
export const SEGMENTE_MAXIME = 20000;

type P = Punct;
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Un ghid citit: segmentele lui (în sensul folosit) și tabelul lungimii (parametrul global → lungimea parcursă). */
export type Ghid = {
  readonly seg: readonly Seg[];
  /** Parametrul global k + t (segmentul k, t în [0, 1]) la fiecare punct al tabelului, și lungimea până acolo. */
  readonly par: readonly number[];
  readonly lung: readonly number[];
  readonly lungime: number;
  readonly mediaY: number;
};

function inversSeg(g: Seg): Seg {
  const s = g.s;
  if (s.tip === 'C') return { a: g.b, b: g.a, s: { tip: 'C', c1: s.c2, c2: s.c1 } };
  if (s.tip === 'A') return { a: g.b, b: g.a, s: { tip: 'A', bulge: -s.bulge } };
  return { a: g.b, b: g.a, s };
}

/** Ghidul dintr-o cale deschisă, pornit din capătul cu x mai mic (la egalitate, cu y mai mic); null dacă n-are lungime. */
export function citesteGhid(c: Contur): Ghid | null {
  const m = numarSegmente(c);
  if (c.inchis || m === 0) return null;
  let seg: Seg[] = Array.from({ length: m }, (_, i) => segment(c, i));
  const a = (seg[0] as Seg).a, z = (seg[m - 1] as Seg).b;
  if (z.x < a.x - 1e-9 || (Math.abs(z.x - a.x) <= 1e-9 && z.y < a.y)) seg = seg.reverse().map(inversSeg);
  const par: number[] = [0], lung: number[] = [0];
  // Media lui y pe lungime: trapezele tabelului (exacte pe o linie, ca tabelul pe arce și cubice).
  let prev = (seg[0] as Seg).a, L = 0, sy = 0;
  for (let k = 0; k < seg.length; k++) {
    const g = seg[k] as Seg;
    const n = g.s.tip === 'L' ? 1 : PE_SEGMENT;
    for (let j = 1; j <= n; j++) {
      const p = punctPe(g, j / n), ds = dist(p, prev);
      L += ds;
      sy += ((p.y + prev.y) / 2) * ds;
      prev = p;
      par.push(k + j / n);
      lung.push(L);
    }
  }
  return L > 1e-9 ? { seg, par, lung, lungime: L, mediaY: sy / L } : null;
}

/** Segmentul și parametrul lui pentru parametrul global g. */
function pePar(G: Ghid, g: number): { readonly s: Seg; readonly t: number } {
  const k = Math.min(G.seg.length - 1, Math.max(0, Math.floor(g)));
  return { s: G.seg[k] as Seg, t: Math.max(0, Math.min(1, g - k)) };
}

/** Parametrul global la lungimea s (interpolat liniar în tabel). */
function parLaLungime(G: Ghid, s: number): number {
  const L = G.lung;
  s = Math.max(0, Math.min(G.lungime, s));
  let lo = 0, hi = L.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if ((L[m] as number) <= s) lo = m; else hi = m; }
  const s0 = L[lo] as number, s1 = L[hi] as number, g0 = G.par[lo] as number, g1 = G.par[hi] as number;
  return s1 > s0 ? g0 + ((g1 - g0) * (s - s0)) / (s1 - s0) : g0;
}

/** Punctul și derivata după u a unui ghid parcurs într-un fel; null dacă u nu se poate citi (pe X: în afara ghidului). */
export type Parcurgere = {
  readonly la: (u: number) => { readonly p: P; readonly d: P } | null;
  /** Unde ghidul își rupe tangenta (îmbinările cu colț dintre segmente), ca valori ale lui u în (0, 1). */
  readonly rupturi: readonly number[];
};

/** Parametrii globali ai îmbinărilor cu colț (tangenta se rupe cu peste 1e-9 rad). */
function imbinariColt(G: Ghid): number[] {
  const rez: number[] = [];
  for (let k = 1; k < G.seg.length; k++) {
    const a = derivataPe(G.seg[k - 1] as Seg, 1), b = derivataPe(G.seg[k] as Seg, 0);
    if (Math.abs(Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y)) > 1e-9) rez.push(k);
  }
  return rez;
}

/** Parcurgerea pe lungime: J(u) la u · L, J′(u) = L · tangenta unitară. */
export function peLungime(G: Ghid): Parcurgere {
  const rupturi = imbinariColt(G).map((k) => (G.lung[G.par.indexOf(k)] as number) / G.lungime).filter((u) => u > 0 && u < 1);
  return { rupturi, la: (u) => {
    const { s, t } = pePar(G, parLaLungime(G, u * G.lungime));
    const p = punctPe(s, t), d = derivataPe(s, t), l = Math.hypot(d.x, d.y);
    return { p, d: l > 1e-15 ? { x: (d.x / l) * G.lungime, y: (d.y / l) * G.lungime } : { x: 0, y: 0 } };
  } };
}

/**
 * Ghidul merge doar într-un sens pe X (tabelul strict monoton) și acoperă [x0, x1]? Parcurgerea pe X: punctul cu x dat, găsit
 * prin înjumătățire pe segmentul lui; J′(u) = (x1 − x0) · tangenta / tangenta.x.
 */
export function peX(G: Ghid, x0: number, x1: number): Parcurgere | null {
  const xs = G.par.map((g) => { const { s, t } = pePar(G, g); return punctPe(s, t).x; });
  const cresc = (xs[xs.length - 1] as number) > (xs[0] as number);
  for (let i = 1; i < xs.length; i++) {
    const dx = (xs[i] as number) - (xs[i - 1] as number);
    if (cresc ? dx <= 0 : dx >= 0) return null;
  }
  const lo = Math.min(xs[0] as number, xs[xs.length - 1] as number), hi = Math.max(xs[0] as number, xs[xs.length - 1] as number);
  const eps = 1e-6 * Math.max(1, hi - lo);
  if (lo > x0 + eps || hi < x1 - eps) return null;
  const w = x1 - x0;
  const rupturi = imbinariColt(G).map((k) => ((xs[G.par.indexOf(k)] as number) - x0) / w).filter((u) => u > 0 && u < 1);
  return { rupturi, la: (u) => {
    const x = x0 + u * w;
    let a = 0, b = xs.length - 1;
    const f = (i: number): number => (cresc ? 1 : -1) * ((xs[i] as number) - x);
    if (f(a) > 0) b = a; else if (f(b) < 0) a = b;
    else while (b - a > 1) { const m = (a + b) >> 1; if (f(m) <= 0) a = m; else b = m; }
    let ga = G.par[a] as number, gb = G.par[b] as number;
    const gx = (g: number): number => { const { s, t } = pePar(G, g); return punctPe(s, t).x; };
    for (let it = 0; it < 60 && gb - ga > 1e-15; it++) {
      const gm = (ga + gb) / 2;
      if ((cresc ? 1 : -1) * (gx(gm) - x) <= 0) ga = gm; else gb = gm;
    }
    const { s, t } = pePar(G, (ga + gb) / 2);
    const p = punctPe(s, t), d = derivataPe(s, t);
    if (!(Math.abs(d.x) > 1e-12)) return null;
    return { p, d: { x: (d.x / d.x) * w, y: (d.y / d.x) * w } };
  } };
}

/**
 * Harta anvelopei: punctul și jacobianul (coloanele ∂P/∂x, ∂P/∂y) pentru un punct al foii, și x-urile foii pe care harta își
 * rupe derivata (rupturile ghidurilor): o bucată de curbă nu trece peste ele.
 */
export type Harta = {
  readonly la: (q: P) => { readonly p: P; readonly dx: P; readonly dy: P } | null;
  readonly rupturiX: readonly number[];
};

export function harta(jos: Parcurgere, sus: Parcurgere, k: Cutie): Harta {
  const w = k.maxX - k.minX, h = k.maxY - k.minY;
  const rupturiX = [...jos.rupturi, ...sus.rupturi].map((u) => k.minX + u * w).sort((a, b) => a - b);
  return { rupturiX, la: (q) => {
    const u = Math.max(0, Math.min(1, (q.x - k.minX) / w)), v = (q.y - k.minY) / h;
    const J = jos.la(u), S = sus.la(u);
    if (!J || !S) return null;
    return {
      p: { x: (1 - v) * J.p.x + v * S.p.x, y: (1 - v) * J.p.y + v * S.p.y },
      dx: { x: ((1 - v) * J.d.x + v * S.d.x) / w, y: ((1 - v) * J.d.y + v * S.d.y) / w },
      dy: { x: (S.p.x - J.p.x) / h, y: (S.p.y - J.p.y) / h },
    };
  } };
}

/**
 * Harta dintre două ghiduri citite (`jos`, `sus`), pentru cutia `k` a formelor, pe lungime sau pe X; null dacă pe X un ghid nu
 * merge doar într-un sens, nu acoperă lățimea cutiei sau stă vertical undeva în ea (un semicerc cât cutia, la capete: acolo n-are
 * derivată, deci formele s-ar sări). Verticala se caută pe 65 de u-uri egale și pe rupturile ghidurilor (recenzia lui 10.6↑a).
 * Comună conversiei (`conversie.ts`) și textului în anvelopă (`text/inAnvelopa.ts`, felia 10.6↑b).
 */
export function hartaGhiduri(jos: Ghid, sus: Ghid, k: Cutie, ghidare: GhidareAnvelopa): Harta | null {
  const pj = ghidare === 'x' ? peX(jos, k.minX, k.maxX) : peLungime(jos);
  const ps = ghidare === 'x' ? peX(sus, k.minX, k.maxX) : peLungime(sus);
  if (!pj || !ps) return null;
  if (ghidare === 'x') {
    const us = [...Array.from({ length: 65 }, (_, i) => i / 64), ...pj.rupturi, ...ps.rupturi];
    if (us.some((u) => !pj.la(u) || !ps.la(u))) return null;
  }
  return harta(pj, ps, k);
}

/** Parametrii (în (0, 1)) la care segmentul trece peste una din verticalele x = xk: schimbările de semn, prin înjumătățire. */
function treceriX(g: Seg, xs: readonly number[]): number[] {
  if (xs.length === 0) return [];
  const N = 64, X = Array.from({ length: N + 1 }, (_, i) => punctPe(g, i / N).x);
  const rez: number[] = [];
  for (const xk of xs) {
    for (let i = 0; i < N; i++) {
      const fa = (X[i] as number) - xk, fb = (X[i + 1] as number) - xk;
      // Chiar pe un eșantion: acolo e trecerea (o tangentă la verticală dă două, apoi se strâng mai jos).
      if (fa === 0) { rez.push(i / N); continue; }
      if (fb === 0 || (fa < 0) === (fb < 0)) continue;
      let lo = i / N, hi = (i + 1) / N;
      for (let it = 0; it < 60; it++) {
        const m = (lo + hi) / 2;
        if ((punctPe(g, m).x - xk < 0) === (fa < 0)) lo = m; else hi = m;
      }
      rez.push((lo + hi) / 2);
    }
  }
  const ts = rez.filter((t) => t > 1e-9 && t < 1 - 1e-9).sort((a, b) => a - b);
  return ts.filter((t, i) => i === 0 || t - (ts[i - 1] as number) > 1e-12);
}

export type StareAnvelopa = { abatere: number; curbe: number; linii: number };

/**
 * Conturul unei forme (pe foaie) trecut prin hartă: vârfurile noi, tot pe foaie, sau null dacă harta nu se poate citi undeva
 * ori ar ieși peste `SEGMENTE_MAXIME` segmente (`'prea-multe'`).
 */
export function anvelopaContur(c: Contur, H: Harta, tol: number, st: StareAnvelopa): VarfDoc[] | null | 'prea-multe' {
  const m = numarSegmente(c);
  const rez: VarfDoc[] = [];
  let rau = false;
  // Un punct al segmentului g la t: punctul hărții și derivata lui după t (regula lanțului).
  const pe = (g: Seg, t: number): { readonly p: P; readonly d: P } | null => {
    const q = punctPe(g, t), dq = derivataPe(g, t), x = H.la(q);
    return x ? { p: x.p, d: { x: x.dx.x * dq.x + x.dy.x * dq.y, y: x.dx.y * dq.x + x.dy.y * dq.y } } : null;
  };
  const bucata = (g: Seg, t0: number, t1: number, A: { p: P; d: P }, B: { p: P; d: P }, adanc: number): void => {
    if (rau) return;
    const dt = t1 - t0;
    const c1 = { x: A.p.x + (A.d.x * dt) / 3, y: A.p.y + (A.d.y * dt) / 3 };
    const c2 = { x: B.p.x - (B.d.x * dt) / 3, y: B.p.y - (B.d.y * dt) / 3 };
    let dev = 0;
    for (let j = 1; j <= 12 && dev <= tol; j++) {
      const tau = j / 13, w = 1 - tau;
      const x = pe(g, t0 + tau * dt);
      if (!x) { rau = true; return; }
      const k0 = w * w * w, k1 = 3 * w * w * tau, k2 = 3 * w * tau * tau, k3 = tau * tau * tau;
      dev = Math.max(dev, dist(x.p, { x: k0 * A.p.x + k1 * c1.x + k2 * c2.x + k3 * B.p.x, y: k0 * A.p.y + k1 * c1.y + k2 * c2.y + k3 * B.p.y }));
    }
    if (dev > tol && adanc < ADANCIME) {
      const tm = (t0 + t1) / 2, M = pe(g, tm);
      if (!M) { rau = true; return; }
      bucata(g, t0, tm, A, M, adanc + 1);
      bucata(g, tm, t1, M, B, adanc + 1);
      return;
    }
    st.abatere = Math.max(st.abatere, dev);
    if (rez.length >= SEGMENTE_MAXIME) { rau = true; return; }
    // Mânerele pe coardă (la 1e-9 din ea): o linie.
    const cx = B.p.x - A.p.x, cy = B.p.y - A.p.y, lc = Math.hypot(cx, cy);
    const peCoarda = (q: P): boolean => lc > 0 && Math.abs((q.x - A.p.x) * cy - (q.y - A.p.y) * cx) <= 1e-9 * lc * Math.max(1, lc);
    const intre = (q: P): boolean => { const s = ((q.x - A.p.x) * cx + (q.y - A.p.y) * cy) / (lc * lc); return s >= -1e-9 && s <= 1 + 1e-9; };
    if (lc === 0 || (peCoarda(c1) && peCoarda(c2) && intre(c1) && intre(c2))) {
      rez.push({ p: A.p, s: { tip: 'L' } });
      st.linii++;
    } else {
      rez.push({ p: A.p, s: { tip: 'C', c1, c2 } });
      st.curbe++;
    }
  };
  // Fiecare segment, împărțit pe rupturile hărții; tangentele capetelor, luate din interiorul bucății (de partea ei a rupturii).
  const capat = (g: Seg, t: number, spre: number): { readonly p: P; readonly d: P } | null => {
    const x = pe(g, t), y = pe(g, t + spre);
    return x && y ? { p: x.p, d: y.d } : null;
  };
  for (let i = 0; i < m && !rau; i++) {
    const g = segment(c, i);
    const ts = [0, ...treceriX(g, H.rupturiX), 1];
    for (let k = 0; k + 1 < ts.length && !rau; k++) {
      const t0 = ts[k] as number, t1 = ts[k + 1] as number, e = 1e-9 * (t1 - t0);
      const A = capat(g, t0, e), B = capat(g, t1, -e);
      if (!A || !B) return null;
      bucata(g, t0, t1, A, B, 0);
    }
  }
  if (rau) return rez.length >= SEGMENTE_MAXIME ? 'prea-multe' : null;
  if (!c.inchis) {
    const ultim = c.varfuri[c.varfuri.length - 1];
    const x = ultim ? H.la(ultim.p) : null;
    if (!x) return null;
    rez.push({ p: x.p, s: { tip: 'L' } });
  }
  return rez;
}
