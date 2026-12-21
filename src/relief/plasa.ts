/**
 * Plasa reliefului, pentru STL și OBJ (ADR 0296, felia 24.1↑a): compusul (rândul 0 jos) ca suprafață de triunghiuri, cu
 * vârfurile în centrele celulelor (X = (i + ½) · c, Y = (j + ½) · c, Z = compusul), simplificată cât fiecare punct al grilei
 * rămâne la cel mult toleranța (pe verticală) de suprafață; închisă cu pereți și o bază plană, ori doar suprafața.
 *
 * Simplificarea e o rețea de triunghiuri dreptunghice (RTIN, Evans, Kirkpatrick și Townsend, 2001), pe dale de 256 × 256 de
 * celule (257 de puncte pe latură, marginea comună cu dala vecină). Triunghiurile care se pot împărți (catetele mai lungi de
 * o celulă) au mijlocul ipotenuzei pe grilă; vârful acela ține cea mai mare dintre:
 *
 * - **eroarea adevărată** a celor două triunghiuri a căror ipotenuză o înjumătățește: abaterea cea mai mare a punctelor grilei
 *   din triunghi față de planul lui (nu eroarea ierarhică, care se poate aduna peste toleranță);
 * - valorile vârfurilor copiilor lor (deci un triunghi se împarte când se împarte un copil: fără joncțiuni în T);
 * - ∞ pe triunghiurile care trec peste marginea grilei (se despart până la celulă; cele din afară se lasă).
 *
 * Un triunghi se împarte cât valoarea mijlocului ipotenuzei trece de toleranță. Ce rămâne e deci la cel mult toleranța de
 * fiecare punct al grilei din el. Valorile peste toleranță nu se socotesc până la capăt (doar comparația contează).
 *
 * Marginile comune ale dalelor nu se păstrează întregi: semnul „se împarte” al unui punct de pe o margine comună e pus dacă
 * e pus în oricare dintre cele două dale, apoi urcă din nou în arborele fiecărei dale, până nu se mai schimbă nimic. Pe o
 * margine comună rămân deci exact punctele cerute de una dintre dale, aceleași de ambele părți, iar dalele se lipesc fără
 * găuri și fără joncțiuni în T.
 *
 * Cheile vârfurilor: k = j · nx + i (suprafața), N + k (baza, sub punctul k), 2N (centrul bazei), cu N = nx · ny.
 */
import { LATURA_DALA } from './grila.ts';

/** Cel mai mare număr de triunghiuri al unei plase (~500 MB de STL). */
export const PLAFON_TRIUNGHIURI = 10_000_000;

export type OptiuniPlasa = {
  /** Abaterea cea mai mare pe verticală, în mm (≥ 0; 0 păstrează toate punctele care nu sunt pe un plan). */
  readonly toleranta: number;
  /** Grosimea bazei, în mm, sub cel mai jos punct dintre planul zero și relief; null: doar suprafața. */
  readonly baza: number | null;
  readonly plafon?: number;
};

export type PlasaRelief = {
  readonly nx: number; readonly ny: number; readonly celula: number;
  /** Compusul, rândul 0 jos: Z-ul vârfurilor suprafeței. */
  readonly z: ArrayLike<number>;
  /** Z-ul bazei; null: deschisă. */
  readonly zBaza: number | null;
  /** Fețele, câte trei chei, în sens trigonometric privite din afară: întâi cele `sus` ale suprafeței, apoi pereții și baza. */
  readonly fete: Uint32Array;
  readonly sus: number;
};

export type RezultatPlasa =
  | { readonly ok: true; readonly plasa: PlasaRelief }
  | { readonly ok: false; readonly cod: 'mica' | 'toleranta' | 'baza' }
  | { readonly ok: false; readonly cod: 'prea-mare'; readonly triunghiuri: number };

/** Triunghiurile unei dale care se pot împărți, din cele două rădăcini, nivel cu nivel (cele mai mari întâi). */
type Arbore = {
  readonly ax: Uint16Array; readonly ay: Uint16Array; readonly bx: Uint16Array;
  readonly by: Uint16Array; readonly cx: Uint16Array; readonly cy: Uint16Array;
};

let arboreTinut: Arbore | null = null;

function arbore(): Arbore {
  if (arboreTinut) return arboreTinut;
  const n = LATURA_DALA, total = 2 * n * n - 2;
  const t: Arbore = {
    ax: new Uint16Array(total), ay: new Uint16Array(total), bx: new Uint16Array(total),
    by: new Uint16Array(total), cx: new Uint16Array(total), cy: new Uint16Array(total),
  };
  let pus = 0;
  const pune = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void => {
    t.ax[pus] = ax; t.ay[pus] = ay; t.bx[pus] = bx; t.by[pus] = by; t.cx[pus] = cx; t.cy[pus] = cy; pus++;
  };
  // Ipotenuza e a–b, unghiul drept în c (ca la Evans et al.).
  pune(0, 0, n, n, n, 0);
  pune(n, n, 0, 0, 0, n);
  for (let k = 0; k < pus; k++) {
    const ax = t.ax[k]!, ay = t.ay[k]!, bx = t.bx[k]!, by = t.by[k]!, cx = t.cx[k]!, cy = t.cy[k]!;
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
    // Copiii, (c, a, m) și (b, c, m), au catetele cât |c − m|: se pun doar dacă se pot împărți și ei.
    if (Math.abs(cx - mx) + Math.abs(cy - my) > 1) { pune(cx, cy, ax, ay, mx, my); pune(bx, by, cx, cy, mx, my); }
  }
  if (pus !== total) throw new Error(`arborele dalei: ${pus} triunghiuri, așteptat ${total}`);
  arboreTinut = t;
  return t;
}

/** Fețele, într-un tablou care crește; peste plafon se numără, dar nu se mai țin. */
class Fete {
  private date = new Uint32Array(3 * 4096);
  private readonly plafon: number;
  numar = 0;
  constructor(plafon: number) { this.plafon = plafon; }
  pune(a: number, b: number, c: number): void {
    if (this.numar < this.plafon) {
      const o = 3 * this.numar;
      if (o + 3 > this.date.length) {
        const nou = new Uint32Array(Math.min(3 * this.plafon, 2 * this.date.length));
        nou.set(this.date);
        this.date = nou;
      }
      this.date[o] = a; this.date[o + 1] = b; this.date[o + 2] = c;
    }
    this.numar++;
  }
  tablou(): Uint32Array { return this.date.slice(0, 3 * this.numar); }
}

/**
 * Abaterea cea mai mare a punctelor grilei din triunghi față de planul lui (`h`, dala cu S puncte pe rând); peste `tol`, se
 * oprește și dă ∞. Triunghiul e întreg în grilă (cel care trece peste margine primește ∞ fără să fie socotit).
 */
function eroareAdevarata(h: Float64Array, S: number, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, tol: number): number {
  const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay), s = d > 0 ? 1 : -1, ad = d * s;
  const ha = h[ay * S + ax]!, db = h[by * S + bx]! - ha, dc = h[cy * S + cx]! - ha;
  const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), y0 = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy);
  let maxim = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nb = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) * s, nc = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) * s;
      if (nb < 0 || nc < 0 || nb + nc > ad) continue;
      const ab = Math.abs(ha + (nb / ad) * db + (nc / ad) * dc - h[y * S + x]!);
      if (ab > maxim) {
        if (ab > tol) return Number.POSITIVE_INFINITY;
        maxim = ab;
      }
    }
  }
  return maxim;
}

/** Un număr ca Float32, rotunjit în sus (o margine de sus rămâne margine de sus). */
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function susF32(x: number): number {
  f32[0] = x;
  if (f32[0] >= x || !Number.isFinite(x)) return f32[0];
  u32[0] = x > 0 ? u32[0]! + 1 : u32[0]! - 1;
  return f32[0];
}

/** O dală a grilei: colțul ei (x0, y0) și semnul „se împarte” al fiecărui punct (1: valoarea trece de toleranță). */
type Dala = { readonly x0: number; readonly y0: number; readonly semn: Uint8Array };

/** Plasa compusului `z` (nx × ny, rândul 0 jos), la celula `celula` (mm). */
export function plasaRelief(z: ArrayLike<number>, nx: number, ny: number, celula: number, o: OptiuniPlasa): RezultatPlasa {
  if (!Number.isInteger(nx) || !Number.isInteger(ny) || nx < 2 || ny < 2) return { ok: false, cod: 'mica' };
  if (!(o.toleranta >= 0) || !Number.isFinite(o.toleranta)) return { ok: false, cod: 'toleranta' };
  if (o.baza !== null && !(o.baza > 0 && Number.isFinite(o.baza))) return { ok: false, cod: 'baza' };
  const plafon = o.plafon ?? PLAFON_TRIUNGHIURI, tol = o.toleranta;
  const n = LATURA_DALA, S = n + 1, X = nx - 1, Y = ny - 1, t = arbore(), total = t.ax.length;
  const TX = Math.ceil(X / n), TY = Math.ceil(Y / n);
  const h = new Float64Array(S * S), val = new Float32Array(S * S), dale: Dala[] = [];
  // Clasa unui triunghi al dalei (x0, y0): 0 în afară (toată cutia dincolo de margine: un triunghi mare poate acoperi colțul
  // grilei cu toate vârfurile afară), 1 peste margine, 2 înăuntru.
  const clasa = (x0: number, y0: number, k: number): 0 | 1 | 2 => {
    const ax = x0 + t.ax[k]!, ay = y0 + t.ay[k]!, bx = x0 + t.bx[k]!, by = y0 + t.by[k]!, cx = x0 + t.cx[k]!, cy = y0 + t.cy[k]!;
    if (Math.min(ax, bx, cx) >= X || Math.min(ay, by, cy) >= Y) return 0;
    return ax <= X && bx <= X && cx <= X && ay <= Y && by <= Y && cy <= Y ? 2 : 1;
  };
  // 1. Fiecare dală, singură: valoarea fiecărui punct (o margine de sus a erorii triunghiurilor lui), apoi semnul.
  for (let ty = 0; ty < TY; ty++) {
    for (let tx = 0; tx < TX; tx++) {
      const x0 = tx * n, y0 = ty * n;
      for (let v = 0; v <= n; v++) {
        const gj = Math.min(y0 + v, Y);
        for (let u = 0; u <= n; u++) h[v * S + u] = z[gj * nx + Math.min(x0 + u, X)]!;
      }
      val.fill(0);
      // De la cele mai mici la cele mai mari: un vârf e gata când îl citește părintele.
      for (let k = total - 1; k >= 0; k--) {
        const cl = clasa(x0, y0, k);
        if (cl === 0) continue;
        const ax = t.ax[k]!, ay = t.ay[k]!, bx = t.bx[k]!, by = t.by[k]!, cx = t.cx[k]!, cy = t.cy[k]!;
        const mx = (ax + bx) >> 1, my = (ay + by) >> 1, m = my * S + mx;
        if (cl === 1 || val[m]! > tol) { val[m] = Number.POSITIVE_INFINITY; continue; }
        // Copiii (catetele mai lungi de o celulă): valorile lor; un copil-frunză are doar cele trei vârfuri, deci eroarea 0.
        const copii = Math.abs(cx - mx) + Math.abs(cy - my) > 1
          ? Math.max(val[((cy + ay) >> 1) * S + ((cx + ax) >> 1)]!, val[((by + cy) >> 1) * S + ((bx + cx) >> 1)]!) : 0;
        if (copii > tol) { val[m] = Number.POSITIVE_INFINITY; continue; }
        // Planul triunghiului se abate de planele copiilor cu cel mult abaterea mijlocului ipotenuzei: margine de sus ieftină.
        const sus = Math.abs((h[ay * S + ax]! + h[by * S + bx]!) / 2 - h[m]!) + copii;
        const e = sus <= tol ? sus : eroareAdevarata(h, S, ax, ay, bx, by, cx, cy, tol);
        val[m] = Math.max(val[m]!, susF32(e));
      }
      const semn = new Uint8Array(S * S);
      for (let q = 0; q < semn.length; q++) if (val[q]! > tol) semn[q] = 1;
      dale.push({ x0, y0, semn });
    }
  }
  // 2. Marginile comune: semnul unui punct e al ambelor dale; apoi urcă din nou în arbore, până nu se mai schimbă nimic.
  const urca = (d: Dala): void => {
    const s = d.semn;
    for (let k = total - 1; k >= 0; k--) {
      if (clasa(d.x0, d.y0, k) === 0) continue;
      const ax = t.ax[k]!, ay = t.ay[k]!, bx = t.bx[k]!, by = t.by[k]!, cx = t.cx[k]!, cy = t.cy[k]!;
      const mx = (ax + bx) >> 1, my = (ay + by) >> 1, m = my * S + mx;
      if (s[m] || Math.abs(cx - mx) + Math.abs(cy - my) <= 1) continue;
      if (s[((cy + ay) >> 1) * S + ((cx + ax) >> 1)] || s[((by + cy) >> 1) * S + ((bx + cx) >> 1)]) s[m] = 1;
    }
  };
  const uneste = (a: Uint8Array, ia: number, b: Uint8Array, ib: number): boolean => {
    if (a[ia] === b[ib]) return false;
    a[ia] = 1; b[ib] = 1;
    return true;
  };
  for (let schimbat = true; schimbat;) {
    schimbat = false;
    const murdare = new Set<Dala>();
    for (let ty = 0; ty < TY; ty++) {
      for (let tx = 0; tx < TX; tx++) {
        const d = dale[ty * TX + tx]!;
        if (tx + 1 < TX) {
          const e = dale[ty * TX + tx + 1]!;
          for (let v = 0; v <= n && d.y0 + v <= Y; v++) if (uneste(d.semn, v * S + n, e.semn, v * S)) { murdare.add(d); murdare.add(e); }
        }
        if (ty + 1 < TY) {
          const e = dale[(ty + 1) * TX + tx]!;
          for (let u = 0; u <= n && d.x0 + u <= X; u++) if (uneste(d.semn, n * S + u, e.semn, u)) { murdare.add(d); murdare.add(e); }
        }
      }
    }
    for (const d of murdare) { urca(d); schimbat = true; }
  }
  // 3. Triunghiurile: se împarte cât semnul mijlocului ipotenuzei e pus; rămân cele întregi în grilă.
  const fete = new Fete(plafon);
  const jos = new Uint8Array(nx), susM = new Uint8Array(nx), stanga = new Uint8Array(ny), dreapta = new Uint8Array(ny);
  const cheie = (gi: number, gj: number): number => {
    if (gj === 0) jos[gi] = 1;
    if (gj === Y) susM[gi] = 1;
    if (gi === 0) stanga[gj] = 1;
    if (gi === X) dreapta[gj] = 1;
    return gj * nx + gi;
  };
  for (const d of dale) {
    const { x0, y0, semn } = d;
    const emite = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void => {
      const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
      if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && semn[my * S + mx]) {
        emite(cx, cy, ax, ay, mx, my);
        emite(bx, by, cx, cy, mx, my);
        return;
      }
      if (x0 + Math.max(ax, bx, cx) > X || y0 + Math.max(ay, by, cy) > Y) return;
      const a = cheie(x0 + ax, y0 + ay), b = cheie(x0 + bx, y0 + by), c = cheie(x0 + cx, y0 + cy);
      if ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay) > 0) fete.pune(a, b, c); else fete.pune(a, c, b);
    };
    emite(0, 0, n, n, n, 0);
    emite(n, n, 0, 0, 0, n);
  }
  const sus = fete.numar;
  let zBaza: number | null = null;
  if (o.baza !== null) {
    let zMin = 0;
    for (let k = 0; k < nx * ny; k++) if (z[k]! < zMin) zMin = z[k]!;
    zBaza = zMin - o.baza;
    // Perimetrul, în sens trigonometric, din vârfurile folosite ale suprafeței.
    const p: number[] = [];
    for (let i = 0; i <= X; i++) if (jos[i]) p.push(i);
    for (let j = 1; j <= Y; j++) if (dreapta[j]) p.push(j * nx + X);
    for (let i = X - 1; i >= 0; i--) if (susM[i]) p.push(Y * nx + i);
    for (let j = Y - 1; j >= 1; j--) if (stanga[j]) p.push(j * nx);
    const N = nx * ny, centru = 2 * N;
    for (let k = 0; k < p.length; k++) {
      const a = p[k]!, b = p[(k + 1) % p.length]!;
      fete.pune(a, N + b, b);
      fete.pune(a, N + a, N + b);
    }
    for (let k = 0; k < p.length; k++) fete.pune(centru, N + p[(k + 1) % p.length]!, N + p[k]!);
  }
  if (fete.numar > plafon) return { ok: false, cod: 'prea-mare', triunghiuri: fete.numar };
  return { ok: true, plasa: { nx, ny, celula, z, zBaza, fete: fete.tablou(), sus } };
}

/** Poziția vârfului `cheie` (mm), în `out`. */
export function varfPlasa(p: PlasaRelief, cheie: number, out: Float64Array): void {
  const N = p.nx * p.ny;
  if (cheie === 2 * N) {
    out[0] = ((p.nx - 1) / 2 + 0.5) * p.celula; out[1] = ((p.ny - 1) / 2 + 0.5) * p.celula; out[2] = p.zBaza ?? 0;
    return;
  }
  const k = cheie < N ? cheie : cheie - N, i = k % p.nx, j = (k - i) / p.nx;
  out[0] = (i + 0.5) * p.celula;
  out[1] = (j + 0.5) * p.celula;
  out[2] = cheie < N ? p.z[k]! : p.zBaza ?? 0;
}
