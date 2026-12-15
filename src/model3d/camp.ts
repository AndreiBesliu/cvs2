/**
 * Câmpul conservativ al unei rețele așezate (ADR 0012, ADR 0351 §3–§4): pe fiecare celulă, maximul cotei z peste toate
 * punctele rețelei de deasupra pătratului închis al celulei, rotunjit în sus la Float32; o celulă neatinsă e NaN. Triunghiul
 * se taie cu fâșia rândului, apoi cu fiecare coloană (Sutherland–Hodgman, cu z interpolat pe muchii): maximul bucății e
 * într-un vârf al ei. Se calculează pe benzi de rânduri, fără stare: o bandă cere doar rețeaua, așezarea și rândurile ei.
 * Doar + − × ÷ și comparații (și trigonometria proprie a așezării), deci același câmp în Node și în browser.
 */
import { cutieAsezata, pregateste, punctAsezat, type Asezare3D, type AsezarePregatita } from './asezare.ts';

export const CELULA_MINIMA = 0.001;
export const CELULA_MAXIMA = 100;
export const LATURA_MAXIMA = 8192;

/** Grila unei rețele așezate la celula c: ⌈L / c⌉ celule pe fiecare latură, cel puțin una. */
export function grilaModel(marime: readonly [number, number, number], c: number): { readonly nx: number; readonly ny: number } {
  return { nx: Math.max(1, Math.ceil(marime[0] / c)), ny: Math.max(1, Math.ceil(marime[1] / c)) };
}

/** Ce iese din marginile grilei: celula (în afara [0,001; 100] mm) sau latura (peste 8192 de celule). */
export function motivGrilaModel(marime: readonly [number, number, number], c: number): 'celula' | 'latura' | null {
  if (!(c >= CELULA_MINIMA && c <= CELULA_MAXIMA)) return 'celula';
  const g = grilaModel(marime, c);
  return g.nx > LATURA_MAXIMA || g.ny > LATURA_MAXIMA || !Number.isFinite(g.nx + g.ny) ? 'latura' : null;
}

const F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer);

/** Cel mai mic Float32 care nu e sub v. */
export function susFloat32(v: number): number {
  F32[0] = v;
  const f = F32[0]!;
  if (!(f < v)) return f;
  U32[0] = f > 0 ? U32[0]! + 1 : f < 0 ? U32[0]! - 1 : 1;
  return F32[0]!;
}

/** Prima celulă al cărei pătrat închis atinge coordonata v (cea mai mică j cu (j + 1) · c ≥ v). */
function prima(v: number, c: number): number {
  let j = Math.floor(v / c);
  if (j * c >= v) j--;
  if ((j + 1) * c < v) j++;
  return j;
}

/** Ultima celulă al cărei pătrat închis atinge coordonata v (cea mai mare j cu j · c ≤ v). */
function ultima(v: number, c: number): number {
  let j = Math.floor(v / c);
  if ((j + 1) * c <= v) j++;
  if (j * c > v) j--;
  return j;
}

// Tampoanele tăierii (un triunghi tăiat cu patru semiplane are cel mult 7 vârfuri): fără alocări pe triunghi.
const A = new Float64Array(9), B = new Float64Array(30), C = new Float64Array(30), D = new Float64Array(30), E = new Float64Array(30);

/** Taie poligonul `P` (n vârfuri) cu semiplanul semn · (p[ax] − lim) ≥ 0, în `Q`; întoarce numărul vârfurilor rămase. */
function taie(P: Float64Array, n: number, Q: Float64Array, ax: 0 | 1, lim: number, semn: 1 | -1): number {
  let m = 0;
  for (let k = 0; k < n; k++) {
    const a = 3 * k, b = 3 * ((k + 1) % n), va = P[a + ax]!, vb = P[b + ax]!;
    const ia = semn * (va - lim) >= 0, ib = semn * (vb - lim) >= 0;
    if (ia) { Q[3 * m] = P[a]!; Q[3 * m + 1] = P[a + 1]!; Q[3 * m + 2] = P[a + 2]!; m++; }
    if (ia !== ib) {
      const t = (lim - va) / (vb - va);
      Q[3 * m] = P[a]! + t * (P[b]! - P[a]!); Q[3 * m + 1] = P[a + 1]! + t * (P[b + 1]! - P[a + 1]!); Q[3 * m + 2] = P[a + 2]! + t * (P[b + 2]! - P[a + 2]!);
      m++;
    }
  }
  return m;
}

/**
 * Rândurile [j0, j1) ale câmpului (`v[(j − j0) · nx + i]`, j în sus). `origine` e colțul de jos al cutiei așezate
 * (`cutieAsezata(…).min`): se scade din fiecare vârf, ca la pasul 6 al așezării.
 */
export function campBanda(
  T: Float32Array, p: AsezarePregatita, origine: readonly [number, number, number], c: number, nx: number, j0: number, j1: number,
): Float32Array<ArrayBuffer> {
  const v = new Float32Array(nx * (j1 - j0)).fill(NaN), ox = origine[0], oy = origine[1], oz = origine[2];
  for (let o = 0; o < T.length; o += 9) {
    for (let q = 0; q < 3; q++) {
      punctAsezat(p, T[o + 3 * q]!, T[o + 3 * q + 1]!, T[o + 3 * q + 2]!, A, 3 * q);
      A[3 * q] = A[3 * q]! - ox + 0; A[3 * q + 1] = A[3 * q + 1]! - oy + 0; A[3 * q + 2] = A[3 * q + 2]! - oz + 0;
    }
    const ymin = Math.min(A[1]!, A[4]!, A[7]!), ymax = Math.max(A[1]!, A[4]!, A[7]!);
    const ja = Math.max(j0, prima(ymin, c)), jb = Math.min(j1 - 1, ultima(ymax, c));
    if (ja > jb) continue;
    const xmin = Math.min(A[0]!, A[3]!, A[6]!), xmax = Math.max(A[0]!, A[3]!, A[6]!);
    const ia = Math.max(0, prima(xmin, c)), ib = Math.min(nx - 1, ultima(xmax, c));
    if (ia > ib) continue;
    for (let j = ja; j <= jb; j++) {
      // Fâșia rândului, apoi fiecare coloană atinsă de bucata din fâșie.
      let n = taie(A, 3, B, 1, j * c, 1);
      if (n === 0) continue;
      n = taie(B, n, C, 1, (j + 1) * c, -1);
      if (n === 0) continue;
      let sx = Infinity, dx = -Infinity;
      for (let k = 0; k < n; k++) { const x = C[3 * k]!; if (x < sx) sx = x; if (x > dx) dx = x; }
      const i0 = Math.max(ia, prima(sx, c)), i1 = Math.min(ib, ultima(dx, c)), rand = (j - j0) * nx;
      for (let i = i0; i <= i1; i++) {
        let m = taie(C, n, D, 0, i * c, 1);
        if (m === 0) continue;
        m = taie(D, m, E, 0, (i + 1) * c, -1);
        if (m === 0) continue;
        let z = E[2]!;
        for (let k = 1; k < m; k++) if (E[3 * k + 2]! > z) z = E[3 * k + 2]!;
        if (!(v[rand + i]! >= z)) v[rand + i] = susFloat32(z);
      }
    }
  }
  return v;
}

/**
 * Rețeaua împărțită pe benzile de câte `banda` rânduri ale câmpului (felia 20.1↑j): banda b primește doar triunghiurile
 * care pot atinge rândurile ei, cu exact judecata lui `campBanda` (rândurile închise atinse de cutia triunghiului așezat,
 * peste grilă), deci câmpul ei, făcut din ele, e același, bit cu bit. Triunghiurile rămân cum erau (neașezate); un
 * triunghi care trece peste mai multe benzi intră în fiecare. Așa, fiecare bandă nu mai trece prin toată rețeaua și nu
 * mai primește o copie a ei întreagă.
 */
export function imparteBenzi(
  T: Float32Array, p: AsezarePregatita, origine: readonly [number, number, number], c: number, nx: number, ny: number, banda: number,
): Float32Array<ArrayBuffer>[] {
  const nb = Math.ceil(ny / banda), n = T.length / 9, ba = new Int32Array(n).fill(-1), bb = new Int32Array(n), cate = new Uint32Array(nb);
  const ox = origine[0], oy = origine[1], oz = origine[2];
  for (let t = 0, o = 0; t < n; t++, o += 9) {
    for (let q = 0; q < 3; q++) {
      punctAsezat(p, T[o + 3 * q]!, T[o + 3 * q + 1]!, T[o + 3 * q + 2]!, A, 3 * q);
      A[3 * q] = A[3 * q]! - ox + 0; A[3 * q + 1] = A[3 * q + 1]! - oy + 0; A[3 * q + 2] = A[3 * q + 2]! - oz + 0;
    }
    const ymin = Math.min(A[1]!, A[4]!, A[7]!), ymax = Math.max(A[1]!, A[4]!, A[7]!);
    const ja = Math.max(0, prima(ymin, c)), jb = Math.min(ny - 1, ultima(ymax, c));
    if (ja > jb) continue;
    const xmin = Math.min(A[0]!, A[3]!, A[6]!), xmax = Math.max(A[0]!, A[3]!, A[6]!);
    if (Math.max(0, prima(xmin, c)) > Math.min(nx - 1, ultima(xmax, c))) continue;
    const b0 = Math.floor(ja / banda), b1 = Math.floor(jb / banda);
    ba[t] = b0; bb[t] = b1;
    for (let b = b0; b <= b1; b++) cate[b]!++;
  }
  const benzi = Array.from(cate, (k) => new Float32Array(9 * k)), loc = new Uint32Array(nb);
  for (let t = 0, o = 0; t < n; t++, o += 9) {
    const b0 = ba[t]!;
    if (b0 < 0) continue;
    for (let b = b0; b <= bb[t]!; b++) { benzi[b]!.set(T.subarray(o, o + 9), loc[b]!); loc[b] = loc[b]! + 9; }
  }
  return benzi;
}

export type CampModel = {
  readonly nx: number; readonly ny: number;
  readonly marime: readonly [number, number, number];
  readonly v: Float32Array<ArrayBuffer>;
};

/** Câmpul întreg al unei rețele (rețele mici și probe; cele mari se cer pe benzi, în workerul modelului). */
export function campConservativ(T: Float32Array, a: Asezare3D, c: number): CampModel {
  const p = pregateste(a), cutie = cutieAsezata(T, p), g = grilaModel(cutie.marime, c);
  return { ...g, marime: cutie.marime, v: campBanda(T, p, cutie.min, c, g.nx, 0, g.ny) };
}

/** Treptele șirului celulei automate, pe o decadă (ADR 0350 §4). */
const TREPTE_CELULA = [1, 2, 2.5, 5] as const;
/** Celula cea mai mică aleasă singură (mm). */
export const CELULA_AUTOMATA_MINIMA = 0.05;

/**
 * Celula („Precizia”) aleasă singură la import (ADR 0350 §4): latura mare a cutiei în plan / 4000, cel puțin 0,05 mm,
 * rotunjită în sus la o valoare din șirul 1 / 2 / 2,5 / 5 × 10ᵏ (deci 0,05, 0,1, 0,2, 0,25, 0,5, 1…). Valorile se scriu
 * zecimal (nu ca produs), ca să iasă exact cele din șir.
 */
export function celulaAutomata(marime: readonly [number, number, number]): number {
  const x = Math.max(marime[0], marime[1]) / 4000;
  if (!(x > CELULA_AUTOMATA_MINIMA) || !Number.isFinite(x)) return CELULA_AUTOMATA_MINIMA;
  for (let k = -2; ; k++) {
    for (const t of TREPTE_CELULA) {
      const v = Number(`${t}e${k}`);
      if (v >= x) return v;
    }
  }
}
