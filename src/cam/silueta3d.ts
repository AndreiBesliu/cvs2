/**
 * Conturul decupării 3D (ADR 0352 §2; ADR 0350 §7): din silueta unui model 3D sau a unui relief văzută de sus, pe grila lui,
 * un singur contur închis care o cuprinde pe toată, niciodată înăuntru, și stă lângă ea. Pur, fără stare.
 *
 * - **Celulele pline** le dă apelantul (`decupare3d.ts`): la un model, celulele cu rețea; la un relief, cele în care modelul
 *   exact urcă peste baza lui (câmpul conservativ peste cea mai joasă valoare). Coada frezei e un cilindru, deci o freză al
 *   cărei disc nu atinge nicio celulă plină nu atinge piesa la nicio adâncime.
 * - **Colțurile lipite** (două celule pline care se ating doar într-un colț) se leagă cu o celulă în plus: conturul rămâne un
 *   inel simplu, iar o celulă în plus doar mută peretele în afară.
 * - **Inelele** sunt marginile celulelor pline (`inelePeCelule`): cele exterioare trigonometric, golurile orar. Decuparea ia
 *   inelul exterior; golurile rămân (nu se decupează), iar mai multe bucăți se refuză, cu numărul lor.
 * - **Simplificarea spre afară**: colțurile convexe ale treptelor se mută în afară cu o jumătate de celulă, iar coardele dintre
 *   ele lasă vârfurile treptelor în stânga (spre piesă), la cel mult 1,5 celule: coarda stă afară, lângă trepte. Conturul ales se verifică întreg (simplu, cu fiecare vârf și
 *   fiecare latură a treptelor înăuntru sau pe el) și trebuie să treacă de ușa offsetului (`curataIntrare`: o țepușă de lățime
 *   zero nu se taie propriu-zis, dar se atinge singură); dacă nu trece, rămân treptele (mereu bune).
 * - **În lume**: grila are originea în colțul stânga-jos al elementului, celula în mm de lume, și matricea rigidă a lui (cu
 *   oglindire, eventual); conturul iese trigonometric.
 */
import { LINIE, type Contur } from '../geom/conturBaza.ts';
import { curataIntrare } from '../geom/offset.ts';
import { inelePeCelule } from './zonaRelief.ts';

/** Grila siluetei: celulele (rândul j în sus), celula în mm de lume și matricea rigidă a elementului (x' = a·x + c·y + e). */
export type GrilaSilueta = {
  readonly nx: number; readonly ny: number; readonly celula: number;
  readonly m: { readonly a: number; readonly b: number; readonly c: number; readonly d: number; readonly e: number; readonly f: number };
  /** 1 = celulă plină (piesa trece prin ea), indexul j · nx + i. */
  readonly plin: Uint8Array;
};

export type ConturSilueta =
  | {
    readonly ok: true; readonly contur: Contur;
    /** Vârfurile treptelor și ale conturului ales; golurile siluetei, lăsate (nu se decupează). */
    readonly trepte: number; readonly varfuri: number; readonly goluri: number;
  }
  | { readonly ok: false; readonly motiv: 'goala' } | { readonly ok: false; readonly motiv: 'bucati'; readonly bucati: number };

/** Cel mai lung șir de vârfuri sărite de o coardă (ține simplificarea liniară pe inele uriașe). */
const COARDA_MAXIMA = 512;
/** Câte coarde proaste la rând opresc căutarea uneia mai lungi. */
const RATARI_SIRAG = 8;

/** Leagă colțurile lipite: unde două celule pline se ating doar într-un colț, umple una dintre celelalte două (pe loc). */
export function legaColturile(plin: Uint8Array, nx: number, ny: number): void {
  for (let schimbat = true; schimbat;) {
    schimbat = false;
    for (let j = 0; j + 1 < ny; j++) {
      for (let i = 0; i + 1 < nx; i++) {
        const a = plin[j * nx + i], b = plin[j * nx + i + 1], c = plin[(j + 1) * nx + i], d = plin[(j + 1) * nx + i + 1];
        if (a && d && !b && !c) { plin[j * nx + i + 1] = 1; schimbat = true; } else if (b && c && !a && !d) { plin[j * nx + i] = 1; schimbat = true; }
      }
    }
  }
}

/** Aria cu semn a inelului (x0, y0, x1, y1, …). */
function arie(xy: ArrayLike<number>): number {
  let s = 0;
  const n = xy.length / 2;
  for (let k = 0; k < n; k++) {
    const q = (k + 1) % n;
    s += xy[2 * k]! * xy[2 * q + 1]! - xy[2 * q]! * xy[2 * k + 1]!;
  }
  return s / 2;
}

/** Cât se mută în afară un colț convex al unei trepte, cât poate sta un vârf sărit înăuntrul coardei, în celule. */
export const MUTARE_COLT = 0.5;
export const ADANC_SARIT = 1.5;

/**
 * Inelul exterior (trigonometric), cu coardele spre afară, pe grila de celulă `celula`. Un colț convex al unei trepte (cu o
 * latură de cel mult 1,5 celule) se mută în afară cu `MUTARE_COLT` celule, pe bisectoarea lui; celelalte vârfuri rămân (un
 * dreptunghi rămâne exact). Din colțul cel mai din stânga-jos (convex, deci păstrat), fiecare coardă merge cât mai departe cu
 * vârfurile treptelor sărite în stânga ei (spre piesă) sau pe ea, și la cel mult `ADANC_SARIT` celule de ea: coarda stă afară
 * și la cel mult 1,5 celule de trepte.
 */
export function simplificaSpreAfara(xy: ArrayLike<number>, celula: number): Float64Array {
  const n = xy.length / 2, mutare = MUTARE_COLT * celula, sarit = ADANC_SARIT * celula, treapta = 1.5 * celula;
  let s = 0;
  for (let k = 1; k < n; k++) if (xy[2 * k]! < xy[2 * s]! || (xy[2 * k]! === xy[2 * s]! && xy[2 * k + 1]! < xy[2 * s + 1]!)) s = k;
  const vx = (k: number): number => xy[2 * ((s + k) % n)]!, vy = (k: number): number => xy[2 * ((s + k) % n) + 1]!;
  // Punctele coardelor: colțul convex al unei trepte (întoarcere la stânga, o latură scurtă) mutat pe bisectoarea normalelor
  // exterioare (dreapta mersului) ale laturilor lui; restul, vârful însuși.
  const qx = new Float64Array(n + 1), qy = new Float64Array(n + 1);
  for (let k = 0; k <= n; k++) {
    const ax = vx(k + n - 1), ay = vy(k + n - 1), bx = vx(k), by = vy(k), cx = vx(k + 1), cy = vy(k + 1);
    const ux = bx - ax, uy = by - ay, wx = cx - bx, wy = cy - by, lu = Math.hypot(ux, uy), lw = Math.hypot(wx, wy);
    qx[k] = bx; qy[k] = by;
    if (!(ux * wy - uy * wx > 0) || lu === 0 || lw === 0 || Math.min(lu, lw) > treapta) continue;
    const nx = uy / lu + wy / lw, ny = -ux / lu - wx / lw, ln = Math.hypot(nx, ny);
    if (ln > 0) { qx[k] = bx + (mutare * nx) / ln; qy[k] = by + (mutare * ny) / ln; }
  }
  const buna = (i: number, j: number): boolean => {
    const ax = qx[i]!, ay = qy[i]!, dx = qx[j]! - ax, dy = qy[j]! - ay, L = Math.hypot(dx, dy);
    if (L === 0) return false;
    for (let k = i + 1; k < j; k++) {
      const d = (dx * (vy(k) - ay) - dy * (vx(k) - ax)) / L;
      if (d < -1e-9 || d > sarit) return false;
    }
    return true;
  };
  // Coarda cea mai lungă: validitatea nu crește monoton (spre un colț concav coarda taie treapta, spre colțul convex de după
  // trece iar), deci se caută mai departe, până la RATARI_SIRAG încercări proaste la rând.
  const out: number[] = [qx[0]!, qy[0]!];
  for (let i = 0; i < n;) {
    let j = i + 1;
    for (let k = i + 2, ratari = 0; k <= n && k - i <= COARDA_MAXIMA && ratari < RATARI_SIRAG; k++) {
      if (buna(i, k)) { j = k; ratari = 0; } else ratari++;
    }
    if (j < n) out.push(qx[j]!, qy[j]!);
    i = j;
  }
  return Float64Array.from(out);
}

/** Segmentele ab și cd se taie propriu-zis (în câte un punct din interiorul amândurora). */
function seTaie(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): boolean {
  const o = (px: number, py: number, qx: number, qy: number, rx: number, ry: number): number => (qx - px) * (ry - py) - (qy - py) * (rx - px);
  const d1 = o(cx, cy, dx, dy, ax, ay), d2 = o(cx, cy, dx, dy, bx, by), d3 = o(ax, ay, bx, by, cx, cy), d4 = o(ax, ay, bx, by, dx, dy);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** Distanța de la p la segmentul ab. */
function distSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** Laturile poligonului P pe găleți (latura h), după cutia lor. */
function galeti(P: ArrayLike<number>, h: number): Map<string, number[]> {
  const g = new Map<string, number[]>(), m = P.length / 2;
  for (let k = 0; k < m; k++) {
    const q = (k + 1) % m, x0 = Math.min(P[2 * k]!, P[2 * q]!), x1 = Math.max(P[2 * k]!, P[2 * q]!);
    const y0 = Math.min(P[2 * k + 1]!, P[2 * q + 1]!), y1 = Math.max(P[2 * k + 1]!, P[2 * q + 1]!);
    for (let gi = Math.floor(x0 / h); gi <= Math.floor(x1 / h); gi++) {
      for (let gj = Math.floor(y0 / h); gj <= Math.floor(y1 / h); gj++) {
        const c = `${gi},${gj}`, l = g.get(c);
        if (l) l.push(k); else g.set(c, [k]);
      }
    }
  }
  return g;
}

/**
 * Conturul ales `P` cuprinde treptele `S`: P e un inel simplu (laturile neînvecinate nu se taie), fiecare vârf al lui S e
 * înăuntrul lui P sau pe el, iar nicio latură a lui S nu taie propriu-zis o latură a lui P.
 */
export function cuprindeTreptele(P: ArrayLike<number>, S: ArrayLike<number>, celula: number): boolean {
  const m = P.length / 2, n = S.length / 2;
  if (m < 3 || arie(P) <= 0) return false;
  const h = Math.max(celula * 8, 1e-9), g = galeti(P, h), pe = celula * 1e-9;
  const px = (k: number): number => P[2 * (k % m)]!, py = (k: number): number => P[2 * (k % m) + 1]!;
  // Simplu: laturile din aceleași găleți, neînvecinate, nu se taie.
  for (const l of g.values()) {
    for (let u = 0; u < l.length; u++) {
      for (let v = u + 1; v < l.length; v++) {
        const a = l[u]!, b = l[v]!;
        if (Math.abs(a - b) === 1 || Math.abs(a - b) === m - 1) continue;
        if (seTaie(px(a), py(a), px(a + 1), py(a + 1), px(b), py(b), px(b + 1), py(b + 1))) return false;
      }
    }
  }
  // Vârfurile treptelor, înăuntru sau pe: numărul de treceri ale razei spre +x, pe laturile din rândul de găleți al punctului.
  const randuri = new Map<number, number[]>();
  for (let k = 0; k < m; k++) {
    const y0 = Math.min(py(k), py(k + 1)), y1 = Math.max(py(k), py(k + 1));
    for (let gj = Math.floor(y0 / h); gj <= Math.floor(y1 / h); gj++) {
      const l = randuri.get(gj);
      if (l) l.push(k); else randuri.set(gj, [k]);
    }
  }
  for (let q = 0; q < n; q++) {
    const x = S[2 * q]!, y = S[2 * q + 1]!;
    let in_ = false, pePoligon = false;
    for (const k of randuri.get(Math.floor(y / h)) ?? []) {
      const ax = px(k), ay = py(k), bx = px(k + 1), by = py(k + 1);
      if (distSeg(x, y, ax, ay, bx, by) <= pe) { pePoligon = true; break; }
      if ((ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) in_ = !in_;
    }
    if (!in_ && !pePoligon) return false;
  }
  // Laturile treptelor nu taie laturile lui P.
  for (let q = 0; q < n; q++) {
    const r = (q + 1) % n, ax = S[2 * q]!, ay = S[2 * q + 1]!, bx = S[2 * r]!, by = S[2 * r + 1]!;
    const vazute = new Set<number>();
    for (let gi = Math.floor(Math.min(ax, bx) / h); gi <= Math.floor(Math.max(ax, bx) / h); gi++) {
      for (let gj = Math.floor(Math.min(ay, by) / h); gj <= Math.floor(Math.max(ay, by) / h); gj++) {
        for (const k of g.get(`${gi},${gj}`) ?? []) {
          if (vazute.has(k)) continue;
          vazute.add(k);
          if (seTaie(ax, ay, bx, by, px(k), py(k), px(k + 1), py(k + 1))) return false;
        }
      }
    }
  }
  return true;
}

/**
 * Conturul decupării din silueta grilei `g`: un contur închis, în lume,
 * trigonometric, care cuprinde toate celulele pline; sau refuzul (silueta goală, mai multe bucăți). Schimbă `g.plin` (leagă
 * colțurile).
 */
export function conturSilueta(g: GrilaSilueta): ConturSilueta {
  legaColturile(g.plin, g.nx, g.ny);
  const inele = inelePeCelule((i, j) => g.plin[j * g.nx + i] === 1, g.nx, g.ny, g.celula);
  const exterioare = inele.filter((x) => arie(x) > 0);
  if (exterioare.length === 0) return { ok: false, motiv: 'goala' };
  if (exterioare.length > 1) return { ok: false, motiv: 'bucati', bucati: exterioare.length };
  const S = exterioare[0]!, P0 = simplificaSpreAfara(S, g.celula);
  const { a, b, c, d, e, f } = g.m, oglindit = a * d - b * c < 0;
  const inLume = (P: ArrayLike<number>): Contur => {
    const m = P.length / 2;
    const varfuri = Array.from({ length: m }, (_, k) => {
      const q = oglindit ? m - 1 - k : k, x = P[2 * q]!, y = P[2 * q + 1]!;
      return { p: { x: a * x + c * y + e, y: b * x + d * y + f }, s: LINIE };
    });
    return { inchis: true, varfuri };
  };
  const ales = alegeConturul(P0, S, g.celula, inLume);
  return { ok: true, contur: ales, trepte: S.length / 2, varfuri: ales.varfuri.length, goluri: inele.length - 1 };
}

/**
 * Conturul ales dintre cel simplificat `P0` și treptele `S` (amândouă trigonometrice, în sistemul grilei; `inLume` le duce în
 * lume): `P0` doar dacă cuprinde treptele și trece de ușa offsetului (recenzia lui 20.2↑a: o coardă care se întoarce pe ea
 * însăși face o țepușă de lățime zero, fără tăieri propriu-zise, pe care offsetul o refuză ca autointersecție). Altfel,
 * treptele, mereu un inel simplu.
 */
export function alegeConturul(P0: ArrayLike<number>, S: ArrayLike<number>, celula: number, inLume: (P: ArrayLike<number>) => Contur): Contur {
  const C0 = cuprindeTreptele(P0, S, celula) ? inLume(P0) : null;
  return C0 !== null && curataIntrare(C0).ok ? C0 : inLume(S);
}
