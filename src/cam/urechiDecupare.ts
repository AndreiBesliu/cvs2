import { cerculArcului, numarSegmente, segment, type Contur } from '../geom/contur.ts';
import type { Sens } from '../model/document.ts';
import { alegeIndici, centreBune, FUND_LEGAT, FUND_TAIAT, mostreBune, type FundLemn, type UrechiLemnBucla } from './urechiLemn.ts';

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

/** Un număr mai mare decât orice distanță la pătrat a grilei (în celule). */
const DEPARTE = 1e20;

/**
 * Distanța la pătrat (în celule) de la centrul fiecărei celule la centrul celei mai apropiate celule cu `tinta[k] === 1`, exactă
 * (Felzenszwalb și Huttenlocher: anvelopa inferioară a parabolelor, întâi pe coloane, apoi pe rânduri). Fără nicio țintă,
 * `DEPARTE` peste tot. Doar + − × ÷.
 */
function distante2(tinta: Uint8Array, nx: number, ny: number): Float64Array {
  const d = new Float64Array(nx * ny), n = Math.max(nx, ny);
  const f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), o = new Float64Array(n);
  const unu = (len: number): void => {
    let k = 0;
    v[0] = 0; z[0] = -DEPARTE; z[1] = DEPARTE;
    for (let q = 1; q < len; q++) {
      let sq = 0;
      for (;;) {
        const p = v[k] as number;
        sq = (((f[q] as number) + q * q) - ((f[p] as number) + p * p)) / (2 * q - 2 * p);
        if (sq <= (z[k] as number) && k > 0) k--; else break;
      }
      if (sq <= (z[k] as number)) { v[0] = q; z[0] = -DEPARTE; z[1] = DEPARTE; k = 0; continue; }
      k++; v[k] = q; z[k] = sq; z[k + 1] = DEPARTE;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while ((z[k + 1] as number) < q) k++;
      const p = v[k] as number;
      o[q] = (q - p) * (q - p) + (f[p] as number);
    }
  };
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) f[j] = tinta[j * nx + i] === 1 ? 0 : DEPARTE;
    unu(ny);
    for (let j = 0; j < ny; j++) d[j * nx + i] = o[j] as number;
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) f[i] = d[j * nx + i] as number;
    unu(nx);
    for (let i = 0; i < nx; i++) d[j * nx + i] = Math.min(o[i] as number, DEPARTE);
  }
  return d;
}

const fundDecupareMemorat = new WeakMap<Uint8Array, Map<number, FundLemn>>();

/**
 * Fundul foii pentru urechile decupării 3D (ADR 0352 §3, felia 20.2↑a-4): lemnul legat de marginea foii doar prin lemn gros cel
 * puțin cât freza D. Lemnul (ce nu e tăiat prin foaie) se erodează cu D / 2 (celulele la cel puțin D / 2 de o celulă tăiată;
 * în afara foii, lemn), se umple din marginea grilei prin ce rămâne, apoi se dilată înapoi cu D / 2, doar pe lemnul legat de
 * dinainte. O fâșie mai îngustă decât D (gura unui inel cu 0,5 mm între cele două treceri, o margine de 0,5 mm până la
 * marginea foii) nu mai leagă nimic: insula din spatele ei nu ține o ureche (recenzia lui 20.2↑a-3). Pe 2D, „unde ține”
 * rămâne pe fundul de azi (ADR 0211, limita știută). Memorat pe fund și pe D.
 */
export function fundDecupare(fund: FundLemn, D: number): FundLemn {
  const m = fundDecupareMemorat.get(fund.s)?.get(D);
  if (m) return m;
  const { s, nx, ny, celula } = fund, N = nx * ny, r2 = (D / 2 / celula) ** 2;
  const taiat = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (s[k] === FUND_TAIAT) taiat[k] = 1;
  const d1 = distante2(taiat, nx, ny);
  // Miezul: lemnul cu discul de rază D / 2 tot în lemn; umplut din marginea grilei, prin miez (vecinii pe laturi).
  const atins = new Uint8Array(N), coada = new Int32Array(N);
  let cap = 0, capat = 0;
  const pune = (k: number): void => { if (atins[k] === 0 && s[k] === FUND_LEGAT && (d1[k] as number) >= r2 - 1e-9) { atins[k] = 1; coada[capat++] = k; } };
  for (let i = 0; i < nx; i++) { pune(i); pune((ny - 1) * nx + i); }
  for (let j = 0; j < ny; j++) { pune(j * nx); pune(j * nx + nx - 1); }
  while (cap < capat) {
    const k = coada[cap++] as number, i = k % nx;
    if (i > 0) pune(k - 1);
    if (i < nx - 1) pune(k + 1);
    if (k >= nx) pune(k - nx);
    if (k < (ny - 1) * nx) pune(k + nx);
  }
  const d2 = distante2(atins, nx, ny);
  const out = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    const v = s[k] as number;
    out[k] = v === FUND_LEGAT ? ((d2[k] as number) <= r2 + 1e-9 ? FUND_LEGAT : 0) : v;
  }
  const rez: FundLemn = { s: out, nx, ny, celula };
  const h = fundDecupareMemorat.get(s) ?? new Map<number, FundLemn>();
  h.set(D, rez);
  fundDecupareMemorat.set(s, h);
  return rez;
}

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

/**
 * Partea buclei (1 la stânga sensului ei, −1 la dreapta) de care e punctul (px, py), față de segmentul i: prin piciorul
 * perpendicularei pe segment; cu piciorul la un capăt (punctul e în evantaiul unui vârf), față de bisectoarea tangentelor celor
 * două segmente ale vârfului (recenzia lui 20.2↑a-3: cu tangenta segmentului, o celulă din spatele întoarcerii unei fante se
 * număra drept peretele celălalt).
 */
function parte(b: Bucla, i: number, px: number, py: number): 1 | -1 {
  const j = (i + 1) % b.m, ax = b.x[i] as number, ay = b.y[i] as number, dx = (b.x[j] as number) - ax, dy = (b.y[j] as number) - ay;
  const L2 = dx * dx + dy * dy;
  let t = L2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  let tx = dx, ty = dy;
  if (t === 0 || t === 1) {
    // Vârful i (cu segmentul i − 1) sau i + 1 (cu segmentul i + 1): suma tangentelor unitare.
    const o = t === 0 ? (i - 1 + b.m) % b.m : j, oj = (o + 1) % b.m;
    const ex = (b.x[oj] as number) - (b.x[o] as number), ey = (b.y[oj] as number) - (b.y[o] as number);
    const l1 = Math.sqrt(L2), l2 = Math.sqrt(ex * ex + ey * ey);
    if (l1 > 0 && l2 > 0) {
      const sx = dx / l1 + ex / l2, sy = dy / l1 + ey / l2;
      // O întoarcere de 180° (o fantă cât freza): tangentele se anulează; rămâne segmentul.
      if (sx * sx + sy * sy > 1e-12) { tx = sx; ty = sy; }
    }
  }
  return tx * (py - (ay + dy * t)) - ty * (px - (ax + dx * t)) >= 0 ? 1 : -1;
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
      let dP = Infinity, sP = 0;
      for (const [i, ta, tb] of palierE) {
        const d = dist2(b, i, ta, tb, px, py);
        if (d < dP) { dP = d; sP = i; }
      }
      if (dP > R2) continue;
      punte[k] = 1;
      nr++;
      if (dP >= prag2) perete[k] = parte(b, sP, px, py);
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

/** Câte locuri cu lemn legat au căzut la judecata punții (puntea tăiată, subțire sau unită cu a altei urechi). */
type Respinse = { n: number };

/** Judecata urechii (`urecheBuna`), cu locul căzut numărat în `r` (motivul avertismentului). */
function judecata(b: Bucla, c: readonly number[], e: number, W: number, ariaMin: number, r: Respinse): boolean {
  const bun = urecheBuna(b, c, e, W, ariaMin);
  if (!bun) r.n++;
  return bun;
}

/** Urechile din `ordine` (lungimi pe buclă), judecate pe rând: cele care trec. */
function judecaPeRand(b: Bucla, ordine: readonly number[], W: number, ariaMin: number, r: Respinse): number[] {
  let bune: number[] = [];
  for (const s of ordine) {
    const u = cuUna(bune, s);
    if (judecata(b, u.c, u.e, W, ariaMin, r)) bune = u.c;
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
function departeInPlan(b: Bucla, centre: Uint8Array, n: number, gol: number, W: number, ariaMin: number, r: Respinse): number[] {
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
    if (!judecata(b, u.c, u.e, W, ariaMin, r)) continue;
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
 * Urechile decupării pe o buclă: ca la 2D, plus câte locuri cu lemn legat au căzut la judecata punții și câte încap pe buclă
 * cu golul dintre ele (motivul avertismentului, felia 20.2↑a-4).
 */
export type UrechiDecupare = UrechiLemnBucla & { readonly respinse: number; readonly incap: number };

/**
 * Urechile decupării pe bucla c (exterioară, deci de foaie): câte au încăput, centrele lor (lungimi de la vârful 0), dacă
 * sunt cele de la distanțe egale, câte locuri cu lemn legat au căzut la judecata punții și câte urechi încap pe buclă, cu golul
 * dintre ele (fără lemn). `departe`: cât se duce palierul spre lemn (freza, D); R: raza frezei; W: palierul.
 */
export function urechiDecupareBucla(
  c: Contur, sens: Sens, fund: FundLemn, departe: number, R: number, W: number, n: number, pasMaxim: number, cuEgale: boolean,
): UrechiDecupare {
  const { P, bune } = mostreBune(c, sens, 'exterior', fund, departe, pasMaxim);
  const m = bune.length;
  if (m === 0 || n < 1 || !(R > 0)) return { cate: 0, centre: [], egale: false, respinse: 0, incap: n };
  const pas = P / m;
  const centre = centreBune(bune, Math.floor(W / 2 / pas + 1e-9));
  const b = bucla(c, m, R), ariaMin = (2 * R * W - Math.PI * R * R) / 2;
  if (cuEgale && W * (1 + REZERVA) <= 0.9 * (P / n)) {
    const egale = Array.from({ length: n }, (_, k) => ((k + 0.5) * P) / n);
    const r: Respinse = { n: 0 };
    if (egale.every((s) => centre[Math.round(s / pas) % m] === 1) && judecaPeRand(b, egale, W, ariaMin, r).length === n) {
      return { cate: n, centre: egale, egale: true, respinse: 0, incap: n };
    }
  }
  let gol = Math.max(1, Math.ceil(W / 0.9 / pas));
  while (0.9 * gol * pas < W * (1 + REZERVA)) gol++;
  // Câte încap pe buclă, cu golul dintre ele (oricare ar fi lemnul): sub numărul cerut, motivul e locul, nu lemnul.
  const incap = Math.floor(m / gol);
  const r: Respinse = { n: 0 };
  const pe = alegeIndici(centre, n, gol).map((i) => i * pas);
  const peBune = judecaPeRand(b, pe, W, ariaMin, r);
  if (peBune.length === n) return { cate: n, centre: peBune, egale: false, respinse: 0, incap };
  const plan = departeInPlan(b, centre, n, gol, W, ariaMin, r);
  const ales = plan.length >= peBune.length ? plan : peBune;
  return { cate: ales.length, centre: ales, egale: false, respinse: r.n, incap };
}
