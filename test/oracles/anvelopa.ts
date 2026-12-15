/**
 * Oracolul anvelopei (ADR 0184, felia 10.6↑a), scris separat de aplicație: citește formele cu cititorul oracolului tăierii
 * (`./taiere.ts`, fără nimic din `src/`), își eșantionează ghidurile des (4 096 de puncte pe fiecare segment curb), le
 * parcurge după lungime sau după X cu tabelul lui, și judecă rezultatul după definiția din ADR, nu după cum e calculat:
 * - **cutia:** dreptunghiul tuturor eșantioanelor formelor vechi; **jos** e ghidul cu media y pe lungime mai mică, iar pe lungime ghidul
 *   pornește din capătul cu x mai mic;
 * - **harta:** P(u, v) = (1 − v) · J(u) + v · S(u), cu u și v în cutie; **pe normală** (ADR 0185 §2), P = J(u) + v · h(u) · n(u),
 *   cu n normala din stânga a poliliniei dese a ghidului de jos și h distanța pe ea până la prima trecere prin polilinia
 *   ghidului de sus;
 * - **acoperirea:** fiecare punct al formelor vechi, trecut prin hartă, stă la cel mult toleranța (cu o marjă a tabelului) de
 *   formele noi;
 * - **nimic inventat:** fiecare punct al formelor noi stă la cel mult toleranța de imaginea densă a formelor vechi (cu un vârf
 *   în plus unde forma veche trece peste o îmbinare a unui ghid: acolo harta are colț, iar coarda l-ar tăia);
 * - **aceleași forme:** tot atâtea, cu aceeași închidere, în aceeași ordine.
 */
import { distantaLaForme, esantioane, type FormaOracol } from './taiere.ts';

type P = { readonly x: number; readonly y: number };
export type GhidareOracol = 'lungime' | 'x' | 'normala';

/** Un ghid ca polilinie deasă, cu lungimea parcursă și indicii îmbinărilor dintre segmentele lui. */
type Tabel = { readonly p: readonly P[]; readonly s: readonly number[]; readonly imbinari: readonly number[] };

function tabel(f: FormaOracol): Tabel {
  const n = 4096;
  let p = esantioane(f, n);
  // esantioane pune n + 1 puncte pe segment: îmbinarea segmentelor k − 1 și k e la indicele k · (n + 1).
  let imbinari = Array.from({ length: f.seg.length - 1 }, (_, k) => (k + 1) * (n + 1));
  const a = p[0] as P, z = p[p.length - 1] as P;
  if (z.x < a.x - 1e-9 || (Math.abs(z.x - a.x) <= 1e-9 && z.y < a.y)) {
    p = [...p].reverse();
    imbinari = imbinari.map((i) => p.length - i);
  }
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push((s[i - 1] as number) + Math.hypot((p[i] as P).x - (p[i - 1] as P).x, (p[i] as P).y - (p[i - 1] as P).y));
  return { p, s, imbinari };
}

function laLungime(T: Tabel, u: number): P {
  const L = T.s[T.s.length - 1] as number, s = Math.max(0, Math.min(L, u * L));
  let lo = 0, hi = T.s.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if ((T.s[m] as number) <= s) lo = m; else hi = m; }
  const s0 = T.s[lo] as number, s1 = T.s[hi] as number, a = T.p[lo] as P, b = T.p[hi] as P, k = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/**
 * Punctul și normala din stânga (unitară) a poliliniei dese, la fracțiunea u din lungime. Tangenta unui vârf e coarda dintre
 * vecinii lui, interpolată liniar de-a lungul laturii (coarda laturii singură ar greși unghiul cu jumătate din cotitura ei,
 * iar pe o înălțime de sute de mm asta face zecimi de micron până la sutimi).
 */
function laLungimeNormala(T: Tabel, u: number): { readonly p: P; readonly n: P } {
  const L = T.s[T.s.length - 1] as number, s = Math.max(0, Math.min(L, u * L));
  let lo = 0, hi = T.s.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if ((T.s[m] as number) <= s) lo = m; else hi = m; }
  const dir = (i: number, j: number): P => {
    const a = T.p[i] as P, b = T.p[j] as P, l = Math.hypot(b.x - a.x, b.y - a.y);
    return l > 0 ? { x: (b.x - a.x) / l, y: (b.y - a.y) / l } : { x: 1, y: 0 };
  };
  const z = T.p.length - 1;
  // La capete, coarda e bisectoarea tangentelor de la capetele ei (exact pe un cerc): t₀ = 2 · coarda − t₁.
  const tan = (i: number): P => {
    if (i > 0 && i < z) return dir(i - 1, i + 1);
    const c = i === 0 ? dir(0, 1) : dir(z - 1, z), v = i === 0 ? dir(0, 2) : dir(z - 2, z);
    const t = { x: 2 * c.x - v.x, y: 2 * c.y - v.y }, l = Math.hypot(t.x, t.y);
    return l > 0 ? { x: t.x / l, y: t.y / l } : c;
  };
  const s0 = T.s[lo] as number, s1 = T.s[hi] as number, k = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
  const ta = tan(lo), tb = tan(hi), t = { x: ta.x + (tb.x - ta.x) * k, y: ta.y + (tb.y - ta.y) * k }, l = Math.hypot(t.x, t.y);
  return { p: laLungime(T, u), n: l > 0 ? { x: -t.y / l, y: t.x / l } : { x: 0, y: 1 } };
}

/** Prima trecere a razei j + s · n (s > 0) prin polilinia p: distanța s, sau null. */
export function razaOracol(p: readonly P[], j: P, n: P): number | null {
  let best: number | null = null;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1] as P, b = p[i] as P;
    const fa = n.x * (a.y - j.y) - n.y * (a.x - j.x), fb = n.x * (b.y - j.y) - n.y * (b.x - j.x);
    if (fa !== 0 && fb !== 0 && (fa < 0) === (fb < 0)) continue;
    const t = fa === fb ? 0 : fa / (fa - fb);
    const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    const h = (q.x - j.x) * n.x + (q.y - j.y) * n.y;
    if (h > 1e-9 && (best === null || h < best)) best = h;
  }
  return best;
}

function laX(p: readonly P[], x: number): P {
  let lo = 0, hi = p.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if ((p[m] as P).x <= x) lo = m; else hi = m; }
  const a = p[lo] as P, b = p[hi] as P, k = b.x > a.x ? (x - a.x) / (b.x - a.x) : 0;
  return { x, y: a.y + (b.y - a.y) * k };
}

/** Media lui y pe lungimea ghidului (ADR 0184, 10.6↑a-2): fiecare coardă a poliliniei dese cântărește cât lungimea ei. */
function medieY(T: Tabel): number {
  const L = T.s[T.s.length - 1] as number;
  if (!(L > 0)) return T.p.reduce((s, q) => s + q.y, 0) / T.p.length;
  let m = 0;
  for (let i = 1; i < T.p.length; i++) m += ((T.p[i] as P).y + (T.p[i - 1] as P).y) / 2 * ((T.s[i] as number) - (T.s[i - 1] as number));
  return m / L;
}

/** Media lui y pe lungimea unui ghid, cum o vede oracolul (pentru probele pe hârtie). */
export const medieYOracol = (f: FormaOracol): number => medieY(tabel(f));

/**
 * Harta anvelopei, pe hârtie: din ghiduri, cutia formelor vechi și felul ghidării; cu x-urile foii la care harta are colț
 * (îmbinările ghidurilor), ca imaginea deasă a formelor vechi să-și pună un vârf acolo.
 */
export function hartaOracol(o: { readonly ghiduri: readonly [FormaOracol, FormaOracol]; readonly forme: readonly FormaOracol[]; readonly ghidare: GhidareOracol }): { readonly h: (q: P) => P; readonly colturiX: readonly number[] } {
  const t1 = tabel(o.ghiduri[0]), t2 = tabel(o.ghiduri[1]);
  const [J, S] = medieY(t1) <= medieY(t2) ? [t1, t2] : [t2, t1];
  const jx = [...J.p].sort((a, b) => a.x - b.x), sx = [...S.p].sort((a, b) => a.x - b.x);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const f of o.forme) for (const q of esantioane(f, 1024)) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
  const colturiX = (o.ghidare === 'normala' ? [J] : [J, S]).flatMap((T) => T.imbinari.map((i) => (o.ghidare === 'x'
    ? (T.p[i] as P).x
    : x0 + ((T.s[i] as number) / (T.s[T.s.length - 1] as number)) * (x1 - x0))));
  const h = (q: P): P => {
    const u = (q.x - x0) / (x1 - x0), v = (q.y - y0) / (y1 - y0);
    if (o.ghidare === 'normala') {
      const c = laLungimeNormala(J, u), d = razaOracol(S.p, c.p, c.n);
      if (d === null) throw new Error(`oracolul: normala de la u = ${String(u)} nu întâlnește ghidul de sus`);
      return { x: c.p.x + v * d * c.n.x, y: c.p.y + v * d * c.n.y };
    }
    const j = o.ghidare === 'x' ? laX(jx, q.x) : laLungime(J, u);
    const s = o.ghidare === 'x' ? laX(sx, q.x) : laLungime(S, u);
    return { x: (1 - v) * j.x + v * s.x, y: (1 - v) * j.y + v * s.y };
  };
  return { h, colturiX };
}

/** Eșantioanele formei, cu un punct în plus unde trece peste una din verticalele x = xk (interpolat între vecini). */
function cuColturi(q: readonly P[], xs: readonly number[]): P[] {
  const rez: P[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i] as P, b = q[i + 1];
    rez.push(a);
    if (!b) continue;
    const tot: Array<{ readonly t: number; readonly p: P }> = [];
    for (const x of xs) {
      if ((a.x - x) * (b.x - x) < 0) {
        const t = (x - a.x) / (b.x - a.x);
        tot.push({ t, p: { x, y: a.y + (b.y - a.y) * t } });
      }
    }
    rez.push(...tot.sort((u, v) => u.t - v.t).map((z) => z.p));
  }
  return rez;
}

/** Cea mai mare distanță găsită și abaterile peste limită, ca text. */
export function judecaAnvelopa(o: {
  readonly inainte: readonly FormaOracol[];
  readonly dupa: readonly FormaOracol[];
  readonly ghiduri: readonly [FormaOracol, FormaOracol];
  readonly ghidare: GhidareOracol;
  readonly toleranta: number;
  /** Marja tabelului (lungimea citită din polilinii dese), în mm; implicit 1e-3 din toleranță plus 1e-6. */
  readonly marja?: number;
}): { readonly rau: string[]; readonly maxim: number } {
  const rau: string[] = [];
  if (o.inainte.length !== o.dupa.length) rau.push(`formele: ${String(o.inainte.length)} înainte, ${String(o.dupa.length)} după`);
  o.inainte.forEach((f, i) => { if (o.dupa[i] && o.dupa[i].inchis !== f.inchis) rau.push(`forma ${String(i)}: închiderea s-a schimbat`); });
  const { h: H, colturiX } = hartaOracol({ ghiduri: o.ghiduri, forme: o.inainte, ghidare: o.ghidare });
  const lim = o.toleranta + (o.marja ?? 1e-3 * o.toleranta + 1e-6);
  let maxim = 0;
  // Acoperirea: imaginea fiecărui punct vechi, pe formele noi.
  for (const f of o.inainte) {
    for (const q of esantioane(f, 48)) {
      const d = distantaLaForme(H(q), o.dupa);
      maxim = Math.max(maxim, d);
      if (d > lim && rau.length < 12) rau.push(`acoperirea: (${q.x.toFixed(3)}, ${q.y.toFixed(3)}) la ${d.toFixed(5)} mm de formele noi`);
    }
  }
  // Nimic inventat: punctele noi, pe imaginea deasă a formelor vechi (polilinii, cu marja coardelor lor).
  const imagine: FormaOracol[] = o.inainte.map((f) => {
    const q = cuColturi(esantioane(f, 512), colturiX).map(H);
    return { inchis: false, seg: q.slice(1).map((b, k) => ({ fel: 'L' as const, a: q[k] as P, b })) };
  });
  for (const f of o.dupa) {
    for (const q of esantioane(f, 48)) {
      const d = distantaLaForme(q, imagine);
      maxim = Math.max(maxim, d);
      if (d > lim && rau.length < 24) rau.push(`inventat: (${q.x.toFixed(3)}, ${q.y.toFixed(3)}) la ${d.toFixed(5)} mm de imaginea veche`);
    }
  }
  return { rau, maxim };
}
