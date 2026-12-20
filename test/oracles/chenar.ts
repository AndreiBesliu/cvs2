/**
 * Oracolul chenarului vectorial (ADR 0187, felia 10.8↑a-1), scris separat de aplicație (fără nimic din `src/`): citește
 * formele ieșite ca JSON (vârfuri cu segmente L / A cu bulge / C), le eșantionează des și judecă rezultatul după definiția din
 * ADR, pe contururi cu formula pe hârtie (un cerc, un dreptunghi cu laturile pe axe), cu un motiv care e un dreptunghi plin:
 * - **banda:** fiecare punct al motivelor stă la o distanță de contur (cu semn, spre partea aleasă) în [vmin, vmax];
 * - **acoperirea exactă:** pe o rețea de puncte din bandă, fiecare punct e în exact un motiv (niciun gol, nicio suprapunere),
 *   afară de punctele de lângă marginile motivelor (la sub `marja`);
 * - **aria:** suma ariilor motivelor = aria benzii (cu colțurile ei).
 */

type P = { readonly x: number; readonly y: number };
type SegJson = { readonly tip: 'L' } | { readonly tip: 'A'; readonly bulge: number } | { readonly tip: 'C'; readonly c1: P; readonly c2: P };
export type FormaJson = { readonly inchis: boolean; readonly varfuri: ReadonlyArray<{ readonly p: P; readonly s: SegJson }> };

/** Conturul pe hârtie: un cerc sau un dreptunghi cu laturile pe axe. */
export type ConturHartie =
  | { readonly fel: 'cerc'; readonly c: P; readonly r: number }
  | { readonly fel: 'dreptunghi'; readonly x: number; readonly y: number; readonly w: number; readonly h: number }
  /** Dreptunghiul cu colțurile rotunjite de rază `r` (distanța euclidiană, banda cu colțuri rotunde). */
  | { readonly fel: 'rotunjit'; readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly r: number }
  /**
   * Un poligon convex, cu vârfurile în sens trigonometric: distanța e cea mai mare distanță cu semn la dreapta unei laturi,
   * deci banda are colțurile în teșitură (în afară: laturile prelungite până se întâlnesc; înăuntru: tăiate pe bisectoare).
   */
  | { readonly fel: 'convex'; readonly varfuri: readonly P[] };

/** Eșantioanele unei forme închise, câte `n` pe segment (fără capătul care se repetă). */
export function poligon(f: FormaJson, n = 64): P[] {
  const v = f.varfuri, rez: P[] = [];
  const m = f.inchis ? v.length : v.length - 1;
  for (let i = 0; i < m; i++) {
    const a = (v[i] as { p: P; s: SegJson }).p, b = (v[(i + 1) % v.length] as { p: P }).p, s = (v[i] as { s: SegJson }).s;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      if (s.tip === 'C') {
        const u = 1 - t;
        rez.push({
          x: u * u * u * a.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * b.x,
          y: u * u * u * a.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * b.y,
        });
      } else if (s.tip === 'A' && Math.abs(s.bulge) > 1e-12) {
        // Arcul din bulge: unghiul la centru 4·atan(bulge), centrul pe mediatoarea coardei.
        const th = 4 * Math.atan(s.bulge), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        const r = d / (2 * Math.sin(th / 2)), hgt = r * Math.cos(th / 2);
        const c = { x: (a.x + b.x) / 2 - (dy / d) * hgt, y: (a.y + b.y) / 2 + (dx / d) * hgt };
        const u0 = Math.atan2(a.y - c.y, a.x - c.x), R = Math.abs(r);
        rez.push({ x: c.x + R * Math.cos(u0 + th * t), y: c.y + R * Math.sin(u0 + th * t) });
      } else rez.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  if (!f.inchis) rez.push((v[v.length - 1] as { p: P }).p);
  return rez;
}

export function arie(p: readonly P[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const u = p[i] as P, w = p[(i + 1) % p.length] as P; a += u.x * w.y - w.x * u.y; }
  return a / 2;
}

function inPoligon(q: P, p: readonly P[]): boolean {
  let in_ = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i] as P, b = p[j] as P;
    if ((a.y > q.y) !== (b.y > q.y) && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) in_ = !in_;
  }
  return in_;
}

function distSegment(q: P, a: P, b: P): number {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(q.x - a.x - dx * t, q.y - a.y - dy * t);
}

/**
 * Distanța de la contur, cu semn: pozitivă în afară. La dreptunghi, în afară, banda are colțuri drepte (ca chenarul cu
 * motivul de colț pătrat): distanța e max(dx, dy).
 */
export function distantaCuSemn(q: P, c: ConturHartie): number {
  if (c.fel === 'cerc') return Math.hypot(q.x - c.c.x, q.y - c.c.y) - c.r;
  if (c.fel === 'rotunjit') {
    // Distanța la dreptunghiul micșorat cu r, minus r (pe partea dinăuntru, cât timp nu trece de r).
    const qx = Math.abs(q.x - (c.x + c.w / 2)) - (c.w / 2 - c.r), qy = Math.abs(q.y - (c.y + c.h / 2)) - (c.h / 2 - c.r);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - c.r;
  }
  if (c.fel === 'convex') {
    let d = -Infinity;
    for (let i = 0; i < c.varfuri.length; i++) {
      const a = c.varfuri[i] as P, b = c.varfuri[(i + 1) % c.varfuri.length] as P;
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      d = Math.max(d, ((b.y - a.y) * (q.x - a.x) - (b.x - a.x) * (q.y - a.y)) / l);
    }
    return d;
  }
  const dx = Math.max(c.x - q.x, 0, q.x - (c.x + c.w)), dy = Math.max(c.y - q.y, 0, q.y - (c.y + c.h));
  if (dx > 0 || dy > 0) return Math.max(dx, dy);
  return -Math.min(q.x - c.x, c.x + c.w - q.x, q.y - c.y, c.y + c.h - q.y);
}

export function judecaChenarul(o: {
  readonly motive: ReadonlyArray<readonly FormaJson[]>;
  readonly contur: ConturHartie;
  /** +1: banda în afară; −1: înăuntru. */
  readonly semn: 1 | -1;
  readonly vmin: number;
  readonly vmax: number;
  /** Aria benzii, socotită pe hârtie (cu colțurile ei). */
  readonly arieBanda: number;
  readonly tol: number;
  /** Pasul rețelei de puncte și cât de aproape de o margine un punct nu se judecă. */
  readonly pas: number;
  readonly marja: number;
  /** La dreptunghi, în afară, fără motiv de colț: cadranele colțurilor rămân goale și nu se judecă. */
  readonly colturiGoale?: boolean;
}): string[] {
  const rau: string[] = [];
  const poli = o.motive.map((fs) => fs.filter((f) => f.inchis).map((f) => poligon(f, 96)));
  // Banda.
  let peste = 0;
  for (const fs of poli) for (const p of fs) for (const q of p) {
    const v = o.semn * distantaCuSemn(q, o.contur);
    if (v < o.vmin - o.tol || v > o.vmax + o.tol) peste = Math.max(peste, Math.max(o.vmin - v, v - o.vmax));
  }
  if (peste > 0) rau.push(`banda: un punct iese cu ${peste.toFixed(6)} mm`);
  // Aria.
  let a = 0;
  for (const fs of poli) for (const p of fs) a += Math.abs(arie(p));
  if (Math.abs(a - o.arieBanda) > 1e-3 * o.arieBanda) rau.push(`aria: ${a.toFixed(4)} față de ${o.arieBanda.toFixed(4)} pe hârtie`);
  // Acoperirea, pe rețea.
  let k: { minX: number; minY: number; maxX: number; maxY: number } = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const fs of poli) for (const p of fs) for (const q of p) k = { minX: Math.min(k.minX, q.x), minY: Math.min(k.minY, q.y), maxX: Math.max(k.maxX, q.x), maxY: Math.max(k.maxY, q.y) };
  const cutii = poli.map((fs) => fs.map((p) => {
    let c = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    for (const q of p) c = { minX: Math.min(c.minX, q.x), minY: Math.min(c.minY, q.y), maxX: Math.max(c.maxX, q.x), maxY: Math.max(c.maxY, q.y) };
    return c;
  }));
  let goluri = 0, dubluri = 0;
  for (let y = k.minY + o.pas / 2; y < k.maxY; y += o.pas) {
    for (let x = k.minX + o.pas / 2; x < k.maxX; x += o.pas) {
      const q = { x, y };
      const v = o.semn * distantaCuSemn(q, o.contur);
      if (v < o.vmin + o.marja || v > o.vmax - o.marja) continue;
      const c = o.contur;
      if (o.colturiGoale && c.fel === 'dreptunghi' && (x < c.x || x > c.x + c.w) && (y < c.y || y > c.y + c.h)) continue;
      let lang = false, n = 0;
      for (let a = 0; a < poli.length; a++) for (let j = 0; j < (poli[a] as P[][]).length; j++) {
        const c = (cutii[a] as { minX: number; minY: number; maxX: number; maxY: number }[])[j] as { minX: number; minY: number; maxX: number; maxY: number };
        if (x < c.minX - o.marja || x > c.maxX + o.marja || y < c.minY - o.marja || y > c.maxY + o.marja) continue;
        const p = (poli[a] as P[][])[j] as P[];
        for (let i = 0; i < p.length && !lang; i++) if (distSegment(q, p[i] as P, p[(i + 1) % p.length] as P) < o.marja) lang = true;
        if (inPoligon(q, p)) n++;
      }
      if (lang) continue;
      if (n === 0) goluri++;
      if (n > 1) dubluri++;
    }
  }
  if (goluri > 0) rau.push(`acoperirea: ${goluri} puncte ale benzii în niciun motiv`);
  if (dubluri > 0) rau.push(`acoperirea: ${dubluri} puncte în mai multe motive`);
  return rau;
}
