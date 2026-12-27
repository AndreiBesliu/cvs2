import { cerculArcului, numarSegmente, segment, type Contur } from '../geom/contur.ts';
import type { Sens } from '../model/document.ts';
import { alegeIndici, centreBune, mostreBune, type FundLemn, type UrechiLemnBucla } from './urechiLemn.ts';

/**
 * Urechile decupării 3D (ADR 0352 §3, felia 20.2↑a-3): „unde ține” (ADR 0211, b), pe fundul foii tăiate fără urechi, ca la
 * profilul 2D (`urechiLemn.ts`: palierul dus cât freza spre deșeu cade pe lemn legat de marginea foii). Silueta nu e un contur
 * desenat: drumul frezei coboară în fante, ocolește colțuri concave și trece pe lângă el însuși, deci un loc cu lemn legat
 * poate avea puntea mâncată de alt perete, iar două urechi vecine în plan, dar departe pe buclă, își pot uni lemnul. De aceea,
 * fiecare ureche aleasă se judecă și pe drumul adevărat al frezei, cu palierele și flancurile tuturor urechilor alese:
 *
 * - **străpuns** e un punct la cel mult R de axă într-o poziție în afara zonelor urechilor (palierul [c − W/2; c + W/2] și
 *   flancurile ℓ = min(W/2; 0,45·(gol − W)), ca `geometrieUrechi` la locuri alese, ADR 0028, ADR 0211); restul benzii (la cel
 *   mult R de o zonă) rămâne cu lemn până la fund, mai subțire pe flancuri;
 * - **puntea la grosimea plină** a urechii: punctele la cel mult R de palierul ei și la mai mult de R de orice poziție în afara
 *   palierelor (flancurile coboară sub vârf); o bucată legată (4-vecini, pe grila g) atinge ambii pereți ai tăieturii (la
 *   R − 1,5·g de axă, de o parte și de alta) și are cel puțin jumătate din aria pe o latură dreaptă, (2RW − πR²) / 2;
 * - **nicio unire**: niciun punct nestrăpuns la cel mult R de zona ei nu e la cel mult R + g de zona altei urechi (pe o latură
 *   dreaptă, drumul de jos dintre două zone vecine le desparte mereu; în fante și la colțuri concave, nu).
 *
 * Alegerea: întâi locurile la distanțe egale (toate bune și judecate: modul „egale”, ca la 2D), apoi `alegeIndici` (cât mai
 * multe, cât mai departe pe buclă), judecate pe rând; dacă vreuna cade, cele mai depărtate în plan dintre locurile bune (prima,
 * cea mai depărtată de mijlocul buclei; apoi, pe rând, cea mai depărtată de cele alese), cu golul pe buclă de cel puțin W / 0,9
 * (refuzul lucrării la locuri alese) și cu fiecare ureche judecată când se adaugă. Rămâne setul cu mai multe urechi. Adăugarea
 * unei urechi doar scurtează flancurile celorlalte, deci nu le strică judecata. Pur, doar + − × ÷ √, pe grila g.
 */

/** Pasul grilei punții (mm). */
const G = 0.25;
/** Rezerva relativă a golului dintre două urechi, peste W / 0,9 (ca `urechiLemn.ts`). */
const REZERVA = 1e-9;

type Bucla = {
  readonly m: number;
  readonly P: number;
  readonly pas: number;
  readonly x: Float64Array;
  readonly y: Float64Array;
  /** Segmentele i → i + 1 (mod m), pe găleți de latură R. */
  readonly galeti: Map<number, number[]>;
  readonly R: number;
};

/** Punctele axei la pașii mostrelor (s = i·P / m), ca `mostreBune` (arcul ca r·|θ|). */
function puncteBucla(c: Contur, m: number): { readonly P: number; readonly x: Float64Array; readonly y: Float64Array } {
  type Bucata = { readonly s0: number; readonly L: number; readonly ax: number; readonly ay: number; readonly bx: number; readonly by: number; readonly arc: ReturnType<typeof cerculArcului> | null };
  const bucati: Bucata[] = [];
  let P = 0;
  for (let i = 0; i < numarSegmente(c); i++) {
    const { a, b, s } = segment(c, i);
    const arc = s.tip === 'A' ? cerculArcului(a, b, s.bulge) : null;
    const L = arc ? arc.raza * Math.abs(arc.baleiaj) : Math.hypot(b.x - a.x, b.y - a.y);
    bucati.push({ s0: P, L, ax: a.x, ay: a.y, bx: b.x, by: b.y, arc });
    P += L;
  }
  const x = new Float64Array(m), y = new Float64Array(m);
  let k = 0;
  for (let i = 0; i < m; i++) {
    const s = (i * P) / m;
    while (k < bucati.length - 1 && s >= (bucati[k] as Bucata).s0 + (bucati[k] as Bucata).L) k++;
    const u = bucati[k] as Bucata;
    const f = u.L > 0 ? Math.min(1, Math.max(0, (s - u.s0) / u.L)) : 0;
    if (u.arc) {
      const w = u.arc.start + u.arc.baleiaj * f;
      x[i] = u.arc.centru.x + u.arc.raza * Math.cos(w);
      y[i] = u.arc.centru.y + u.arc.raza * Math.sin(w);
    } else {
      x[i] = u.ax + (u.bx - u.ax) * f;
      y[i] = u.ay + (u.by - u.ay) * f;
    }
  }
  return { P, x, y };
}

const cheie = (i: number, j: number): number => i * 1_000_003 + j;

function bucla(c: Contur, m: number, R: number): Bucla {
  const { P, x, y } = puncteBucla(c, m);
  const galeti = new Map<number, number[]>();
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m;
    const x0 = Math.floor(Math.min(x[i] as number, x[j] as number) / R), x1 = Math.floor(Math.max(x[i] as number, x[j] as number) / R);
    const y0 = Math.floor(Math.min(y[i] as number, y[j] as number) / R), y1 = Math.floor(Math.max(y[i] as number, y[j] as number) / R);
    for (let a = x0; a <= x1; a++) {
      for (let b = y0; b <= y1; b++) {
        const k = cheie(a, b), l = galeti.get(k);
        if (l) l.push(i); else galeti.set(k, [i]);
      }
    }
  }
  return { m, P, pas: P / m, x, y, galeti, R };
}

/** Distanța la pătrat de la (px, py) la porțiunea [ta; tb] (în [0; 1]) a segmentului i → i + 1 al buclei. */
function dist2(b: Bucla, i: number, ta: number, tb: number, px: number, py: number): number {
  const j = (i + 1) % b.m;
  const x0 = b.x[i] as number, y0 = b.y[i] as number, dx = (b.x[j] as number) - x0, dy = (b.y[j] as number) - y0;
  const ax = x0 + dx * ta, ay = y0 + dy * ta, ex = dx * (tb - ta), ey = dy * (tb - ta);
  const L2 = ex * ex + ey * ey;
  let t = L2 > 0 ? ((px - ax) * ex + (py - ay) * ey) / L2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + ex * t - px, qy = ay + ey * t - py;
  return qx * qx + qy * qy;
}

/** O bucată a unei urechi pe segmentul i: urechea `e` (indicele ei) ține [ta; tb] din segment. */
type Bucata = { readonly e: number; readonly ta: number; readonly tb: number };

/** Intervalele urechilor pe segmente: pentru zonele (palier + flancuri) și, separat, pentru paliere. */
type Harti = { readonly zona: Map<number, Bucata[]>; readonly palier: Map<number, Bucata[]> };

/** Pune intervalul [s0; s1] (lungimi pe buclă, s1 − s0 < P) al urechii e pe segmentele lui. */
function pune(b: Bucla, h: Map<number, Bucata[]>, e: number, s0: number, s1: number): void {
  const { m, pas, P } = b;
  const a = s0 - Math.floor(s0 / P) * P;
  let i = Math.min(m - 1, Math.floor(a / pas)), t0 = Math.max(0, a / pas - i), rest = (s1 - s0) / pas;
  // Pe segmente, de la i: cel mult m + 1 bucăți (un interval mai scurt decât bucla).
  for (let k = 0; k <= m && rest > 1e-12; k++) {
    const la = Math.min(1, t0 + rest), l = h.get(i), x: Bucata = { e, ta: t0, tb: la };
    if (l) l.push(x); else h.set(i, [x]);
    rest -= la - t0;
    i = (i + 1) % m;
    t0 = 0;
  }
}

/** Zonele și palierele urechilor cu centrele `c` (lungimi pe buclă, crescătoare): flancurile din golul spre vecine. */
function harti(b: Bucla, c: readonly number[], W: number): Harti {
  const zona = new Map<number, Bucata[]>(), palier = new Map<number, Bucata[]>(), n = c.length, h = W / 2;
  for (let k = 0; k < n; k++) {
    const ck = c[k] as number;
    let gol = b.P;
    if (n > 1) {
      const urm = k === n - 1 ? (c[0] as number) + b.P : (c[k + 1] as number), ant = k === 0 ? (c[n - 1] as number) - b.P : (c[k - 1] as number);
      gol = Math.min(urm - ck, ck - ant);
    }
    const l = Math.max(0, Math.min(h, 0.45 * (gol - W)));
    pune(b, zona, k, ck - h - l, ck + h + l);
    pune(b, palier, k, ck - h, ck + h);
  }
  return { zona, palier };
}

/** Tot segmentul, [0; 1]: porțiunea din afara intervalelor unui segment fără niciunul (cele mai multe). */
const TOT: ReadonlyArray<readonly [number, number]> = [[0, 1]];

/** Porțiunile segmentului i din afara intervalelor lui (cel mult două, pe [0; 1]). */
function afara(l: readonly Bucata[] | undefined): ReadonlyArray<readonly [number, number]> {
  if (!l || l.length === 0) return TOT;
  const s = [...l].sort((p, q) => p.ta - q.ta), rez: Array<readonly [number, number]> = [];
  let t = 0;
  for (const x of s) {
    if (x.ta > t + 1e-12) rez.push([t, x.ta]);
    t = Math.max(t, x.tb);
  }
  if (t < 1 - 1e-12) rez.push([t, 1]);
  return rez;
}

/** O bucată legată (4-vecini) a celulelor `pe` din `start`: coada, cât a cuprins; `opreste` la prima celulă care îl satisface. */
function inunda(pe: Uint8Array, nx: number, ny: number, start: number, vazut: Uint8Array, coada: Int32Array, opreste: (k: number) => boolean): { readonly n: number; readonly oprit: boolean } {
  let cap = 0, nc = 0;
  coada[nc++] = start;
  vazut[start] = 1;
  while (cap < nc) {
    const k = coada[cap++] as number;
    if (opreste(k)) return { n: nc, oprit: true };
    const ii = k % nx, jj = (k - ii) / nx;
    if (ii > 0 && pe[k - 1] === 1 && vazut[k - 1] === 0) { vazut[k - 1] = 1; coada[nc++] = k - 1; }
    if (ii < nx - 1 && pe[k + 1] === 1 && vazut[k + 1] === 0) { vazut[k + 1] = 1; coada[nc++] = k + 1; }
    if (jj > 0 && pe[k - nx] === 1 && vazut[k - nx] === 0) { vazut[k - nx] = 1; coada[nc++] = k - nx; }
    if (jj < ny - 1 && pe[k + nx] === 1 && vazut[k + nx] === 0) { vazut[k + nx] = 1; coada[nc++] = k + nx; }
  }
  return { n: nc, oprit: false };
}

/**
 * Urechea `e` a setului cu centrele `c` (cu ea înăuntru) ține piesa de lemn și nu se unește cu alta? Pe grila g, în jurul
 * zonei ei (cu R + g în plus: lemnul ei se poate lega de al alteia doar printr-o celulă vecină cu banda ei): lemnul nestrăpuns
 * al benzii ei nu ajunge, din vecin în vecin prin lemn nestrăpuns, în banda altei urechi; puntea la grosimea plină are o bucată
 * legată cu aria cerută, care atinge ambii pereți.
 */
function urecheBuna(b: Bucla, c: readonly number[], e: number, W: number, ariaMin: number): boolean {
  const { R } = b, hh = harti(b, c, W), R2 = R * R, prag2 = (R - 1.5 * G) * (R - 1.5 * G);
  // Porțiunile din afara zonelor și a palierelor, pe segmentele cu intervale (celelalte: tot segmentul), o dată pe judecată.
  const afaraZ = new Map<number, ReadonlyArray<readonly [number, number]>>(), afaraP = new Map<number, ReadonlyArray<readonly [number, number]>>();
  for (const [i, l] of hh.zona) afaraZ.set(i, afara(l));
  for (const [i, l] of hh.palier) afaraP.set(i, afara(l));
  const zonaE: Array<readonly [number, number, number]> = [], palierE: Array<readonly [number, number, number]> = [];
  for (const [i, l] of hh.zona) for (const x of l) if (x.e === e) zonaE.push([i, x.ta, x.tb]);
  for (const [i, l] of hh.palier) for (const x of l) if (x.e === e) palierE.push([i, x.ta, x.tb]);
  if (palierE.length === 0) return false;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [i] of zonaE) {
    const j = (i + 1) % b.m;
    x0 = Math.min(x0, b.x[i] as number, b.x[j] as number); x1 = Math.max(x1, b.x[i] as number, b.x[j] as number);
    y0 = Math.min(y0, b.y[i] as number, b.y[j] as number); y1 = Math.max(y1, b.y[i] as number, b.y[j] as number);
  }
  const M = R + 2 * G;
  const i0 = Math.floor((x0 - M) / G), i1 = Math.ceil((x1 + M) / G), j0 = Math.floor((y0 - M) / G), j1 = Math.ceil((y1 + M) / G);
  const nx = i1 - i0 + 1, ny = j1 - j0 + 1, N = nx * ny;
  // lemn: nestrăpuns, în banda unei urechi; aE / aAlta: în banda ei / a alteia; punte: la grosimea plină, sub palierul ei.
  const lemn = new Uint8Array(N), aE = new Uint8Array(N), aAlta = new Uint8Array(N), punte = new Uint8Array(N), perete = new Int8Array(N);
  let nr = 0;
  for (let jj = 0; jj < ny; jj++) {
    const py = (j0 + jj + 0.5) * G;
    for (let ii = 0; ii < nx; ii++) {
      const px = (i0 + ii + 0.5) * G;
      let strapuns = false, inE = false, inAlta = false, subVarf = false;
      const ga = Math.floor(px / R), gb = Math.floor(py / R);
      for (let a = ga - 1; a <= ga + 1 && !strapuns; a++) {
        for (let bb = gb - 1; bb <= gb + 1 && !strapuns; bb++) {
          const l = b.galeti.get(cheie(a, bb));
          if (!l) continue;
          for (const i of l) {
            const z = hh.zona.get(i);
            for (const [ta, tb] of afaraZ.get(i) ?? TOT) if (dist2(b, i, ta, tb, px, py) <= R2) { strapuns = true; break; }
            if (strapuns) break;
            if (z) {
              for (const x of z) {
                if (x.e === e ? inE : inAlta) continue;
                if (dist2(b, i, x.ta, x.tb, px, py) <= R2) { if (x.e === e) inE = true; else inAlta = true; }
              }
            }
            if (!subVarf) for (const [ta, tb] of afaraP.get(i) ?? TOT) if (dist2(b, i, ta, tb, px, py) <= R2) { subVarf = true; break; }
          }
        }
      }
      if (strapuns || !(inE || inAlta)) continue;
      const k = jj * nx + ii;
      lemn[k] = 1;
      if (inE) aE[k] = 1;
      if (inAlta) aAlta[k] = 1;
      if (!inE || subVarf) continue;
      let dP = Infinity, sP = 0, tP = 0;
      for (const [i, ta, tb] of palierE) {
        const d = dist2(b, i, ta, tb, px, py);
        if (d < dP) { dP = d; sP = i; tP = (ta + tb) / 2; }
      }
      if (dP > R2) continue;
      punte[k] = 1;
      nr++;
      if (dP >= prag2) {
        const j = (sP + 1) % b.m, ax = b.x[sP] as number, ay = b.y[sP] as number, dx = (b.x[j] as number) - ax, dy = (b.y[j] as number) - ay;
        perete[k] = dx * (py - (ay + dy * tP)) - dy * (px - (ax + dx * tP)) >= 0 ? 1 : -1;
      }
    }
  }
  if (nr * G * G < ariaMin) return false;
  const vazut = new Uint8Array(N), coada = new Int32Array(N);
  // Nicio unire: din lemnul benzii ei, prin lemn nestrăpuns, nicio celulă din banda alteia.
  for (let k0 = 0; k0 < N; k0++) {
    if (aE[k0] !== 1 || vazut[k0] === 1) continue;
    if (inunda(lemn, nx, ny, k0, vazut, coada, (k) => aAlta[k] === 1).oprit) return false;
  }
  // Puntea: o bucată legată cu aria cerută, care atinge ambii pereți.
  vazut.fill(0);
  for (let k0 = 0; k0 < N; k0++) {
    if (punte[k0] !== 1 || vazut[k0] === 1) continue;
    let st = false, dr = false;
    const r = inunda(punte, nx, ny, k0, vazut, coada, (k) => {
      if (perete[k] === 1) dr = true; else if (perete[k] === -1) st = true;
      return false;
    });
    if (st && dr && r.n * G * G >= ariaMin) return true;
  }
  return false;
}

/** Setul cu o ureche nouă la `s`, crescător, și indicele ei. */
function cuUna(c: readonly number[], s: number): { readonly c: number[]; readonly e: number } {
  const n = [...c, s].sort((p, q) => p - q);
  return { c: n, e: n.indexOf(s) };
}

/** Urechile din `ordine` (lungimi pe buclă), judecate pe rând: cele care trec. */
function judecaPeRand(b: Bucla, ordine: readonly number[], W: number, ariaMin: number): number[] {
  let bune: number[] = [];
  for (const s of ordine) {
    const u = cuUna(bune, s);
    if (urecheBuna(b, u.c, u.e, W, ariaMin)) bune = u.c;
  }
  return bune;
}

/** Golul pe buclă dintre două mostre (în pași), cel mai scurt. */
const golBucla = (m: number, a: number, c: number): number => {
  const d = Math.abs(a - c);
  return Math.min(d, m - d);
};

/**
 * Cele mai depărtate în plan (ADR 0352 §3): prima, locul bun cel mai depărtat de mijlocul buclei; apoi, pe rând, locul bun cu
 * cea mai mare distanță până la cel mai apropiat ales, cu golul pe buclă de cel puțin `gol` pași, dacă urechea lui trece.
 */
function departeInPlan(b: Bucla, centre: Uint8Array, n: number, gol: number, W: number, ariaMin: number): number[] {
  const { m, x, y, pas } = b;
  let cx = 0, cy = 0;
  for (let i = 0; i < m; i++) { cx += x[i] as number; cy += y[i] as number; }
  cx /= m; cy /= m;
  const dMin = new Float64Array(m);
  for (let i = 0; i < m; i++) dMin[i] = centre[i] === 1 ? ((x[i] as number) - cx) ** 2 + ((y[i] as number) - cy) ** 2 : -1;
  let alese: number[] = [];
  const ix: number[] = [];
  while (alese.length < n) {
    let best = -1;
    for (let i = 0; i < m; i++) if ((dMin[i] as number) >= 0 && (best < 0 || (dMin[i] as number) > (dMin[best] as number))) best = i;
    if (best < 0) break;
    const u = cuUna(alese, best * pas);
    dMin[best] = -1;
    if (!urecheBuna(b, u.c, u.e, W, ariaMin)) continue;
    alese = u.c;
    ix.push(best);
    const bx = x[best] as number, by = y[best] as number;
    for (let i = 0; i < m; i++) {
      if ((dMin[i] as number) < 0) continue;
      if (golBucla(m, i, best) < gol) { dMin[i] = -1; continue; }
      const d = ((x[i] as number) - bx) ** 2 + ((y[i] as number) - by) ** 2;
      if (ix.length === 1 || d < (dMin[i] as number)) dMin[i] = d;
    }
  }
  return alese;
}

/**
 * Urechile decupării pe bucla c (exterioară, deci de foaie): câte au încăput, centrele lor (lungimi de la vârful 0) și dacă
 * sunt cele de la distanțe egale. `departe`: cât se duce palierul spre lemn (freza, D); R: raza frezei; W: palierul.
 */
export function urechiDecupareBucla(
  c: Contur, sens: Sens, fund: FundLemn, departe: number, R: number, W: number, n: number, pasMaxim: number, cuEgale: boolean,
): UrechiLemnBucla {
  const { P, bune } = mostreBune(c, sens, 'exterior', fund, departe, pasMaxim);
  const m = bune.length;
  if (m === 0 || n < 1 || !(R > 0)) return { cate: 0, centre: [], egale: false };
  const pas = P / m;
  const centre = centreBune(bune, Math.floor(W / 2 / pas + 1e-9));
  const b = bucla(c, m, R), ariaMin = (2 * R * W - Math.PI * R * R) / 2;
  if (cuEgale && W * (1 + REZERVA) <= 0.9 * (P / n)) {
    const egale = Array.from({ length: n }, (_, k) => ((k + 0.5) * P) / n);
    if (egale.every((s) => centre[Math.round(s / pas) % m] === 1) && judecaPeRand(b, egale, W, ariaMin).length === n) {
      return { cate: n, centre: egale, egale: true };
    }
  }
  let gol = Math.max(1, Math.ceil(W / 0.9 / pas));
  while (0.9 * gol * pas < W * (1 + REZERVA)) gol++;
  const pe = alegeIndici(centre, n, gol).map((i) => i * pas);
  const peBune = judecaPeRand(b, pe, W, ariaMin);
  if (peBune.length === n) return { cate: n, centre: peBune, egale: false };
  const plan = departeInPlan(b, centre, n, gol, W, ariaMin);
  const ales = plan.length >= peBune.length ? plan : peBune;
  return { cate: ales.length, centre: ales, egale: false };
}
