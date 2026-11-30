/**
 * Așezarea unei rețele (ADR 0351 §2), aplicată fiecărui vârf în dublă precizie, în ordine: unitatea, fața de sus,
 * sferturile de tură în jurul lui Z, unghiurile libere (X, apoi Y, apoi Z), oglindirea, scara; apoi colțul de jos al
 * cutiei ajunge în (0, 0, 0). Sinusul și cosinusul sunt cele proprii (`src/sim/unghi.ts`): același rezultat pe orice motor.
 * Locul pe Z e al operației (`planZero`), nu al rețelei.
 */
import { sinCosD } from '../sim/unghi.ts';

export const UNITATI = { mm: 1, inch: 25.4, cm: 10, m: 1000 } as const;
export type Unitate = keyof typeof UNITATI;
export const FETE = ['sus', 'jos', 'fata', 'spate', 'stanga', 'dreapta'] as const;
export type Fata = (typeof FETE)[number];

export type Asezare3D = {
  readonly unitate?: Unitate;
  /** Direcția modelului care ajunge în +Z. */
  readonly fata?: Fata;
  /** Sferturile de tură în jurul lui Z, trigonometric văzut de sus. */
  readonly tura?: 0 | 1 | 2 | 3;
  /** Unghiurile libere, în grade, în jurul lui X, apoi Y, apoi Z. */
  readonly unghiuri?: readonly [number, number, number];
  readonly oglX?: boolean;
  readonly oglY?: boolean;
  readonly scara?: readonly [number, number, number];
};

/** Cel mai mare unghi liber scris (grade): mult peste o tură, mult sub marginea trigonometriei proprii. */
export const UNGHI_MAXIM = 36_000;

/** Ce valoare a așezării iese din contract (`null`: niciuna). */
export function motivAsezare(a: Asezare3D): 'unitate' | 'fata' | 'tura' | 'unghiuri' | 'scara' | null {
  if (a.unitate !== undefined && !Object.hasOwn(UNITATI, a.unitate)) return 'unitate';
  if (a.fata !== undefined && !FETE.includes(a.fata)) return 'fata';
  if (a.tura !== undefined && ![0, 1, 2, 3].includes(a.tura)) return 'tura';
  if (a.unghiuri !== undefined && (a.unghiuri.length !== 3 || a.unghiuri.some((g) => !Number.isFinite(g) || Math.abs(g) > UNGHI_MAXIM))) return 'unghiuri';
  if (a.scara !== undefined && (a.scara.length !== 3 || a.scara.some((s) => !Number.isFinite(s) || !(s > 0)))) return 'scara';
  return null;
}

/** Așezarea pregătită o dată pentru toate vârfurile: sinusurile și cosinusurile, semnele, scara. */
export type AsezarePregatita = {
  readonly u: number; readonly fata: Fata; readonly tura: number;
  /** (sin, cos) pe fiecare axă; `null` la unghiul 0 (nicio înmulțire). */
  readonly rx: readonly [number, number] | null; readonly ry: readonly [number, number] | null; readonly rz: readonly [number, number] | null;
  readonly oglX: boolean; readonly oglY: boolean;
  readonly sx: number; readonly sy: number; readonly sz: number;
};

const PI = 3.141592653589793;
const rot = (g: number): readonly [number, number] | null => (g === 0 ? null : sinCosD((g * PI) / 180));

export function pregateste(a: Asezare3D = {}): AsezarePregatita {
  const g = a.unghiuri ?? [0, 0, 0], s = a.scara ?? [1, 1, 1];
  return {
    u: UNITATI[a.unitate ?? 'mm'], fata: a.fata ?? 'sus', tura: a.tura ?? 0, rx: rot(g[0]), ry: rot(g[1]), rz: rot(g[2]),
    oglX: a.oglX === true, oglY: a.oglY === true, sx: s[0], sy: s[1], sz: s[2],
  };
}

/** Vârful (x, y, z) al rețelei, după pașii 1–5 ai așezării (fără mutare), scris în `out[o…o + 2]`. */
export function punctAsezat(p: AsezarePregatita, x0: number, y0: number, z0: number, out: Float64Array | number[], o: number): void {
  const ux = x0 * p.u, uy = y0 * p.u, uz = z0 * p.u;
  let x: number, y: number, z: number;
  switch (p.fata) {
    case 'sus': x = ux; y = uy; z = uz; break;
    case 'jos': x = ux; y = -uy; z = -uz; break;
    case 'fata': x = ux; y = uz; z = -uy; break;
    case 'spate': x = ux; y = -uz; z = uy; break;
    case 'dreapta': x = -uz; y = uy; z = ux; break;
    default: x = uz; y = uy; z = -ux; break;
  }
  for (let q = 0; q < p.tura; q++) { const t = x; x = -y; y = t; }
  if (p.rx !== null) { const s = p.rx[0], c = p.rx[1], t = y * c - z * s; z = y * s + z * c; y = t; }
  if (p.ry !== null) { const s = p.ry[0], c = p.ry[1], t = x * c + z * s; z = -x * s + z * c; x = t; }
  if (p.rz !== null) { const s = p.rz[0], c = p.rz[1], t = x * c - y * s; y = x * s + y * c; x = t; }
  if (p.oglX) x = -x;
  if (p.oglY) y = -y;
  out[o] = x * p.sx; out[o + 1] = y * p.sy; out[o + 2] = z * p.sz;
}

export type CutieAsezata = {
  readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number];
  /** Mărimea cutiei (Lx, Ly, Lz), în mm. */
  readonly marime: readonly [number, number, number];
};

/** Cutia rețelei după pașii 1–5: `min` e mutarea de la pasul 6. */
export function cutieAsezata(T: Float32Array | Float64Array, p: AsezarePregatita): CutieAsezata {
  const v = [0, 0, 0], min: [number, number, number] = [Infinity, Infinity, Infinity], max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < T.length; k += 3) {
    punctAsezat(p, T[k]!, T[k + 1]!, T[k + 2]!, v, 0);
    for (let q = 0; q < 3; q++) {
      if (v[q]! < min[q]!) min[q] = v[q]!;
      if (v[q]! > max[q]!) max[q] = v[q]!;
    }
  }
  return { min, max, marime: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] };
}

/** Rețeaua așezată întreagă, în mm, în [0, L] pe fiecare axă (pentru rețele mici: 72 de octeți pe triunghi). */
export function asaza(T: Float32Array | Float64Array, a: Asezare3D = {}): { readonly T: Float64Array; readonly marime: readonly [number, number, number] } {
  const p = pregateste(a), c = cutieAsezata(T, p), out = new Float64Array(T.length);
  for (let k = 0; k < T.length; k += 3) {
    punctAsezat(p, T[k]!, T[k + 1]!, T[k + 2]!, out, k);
    for (let q = 0; q < 3; q++) out[k + q] = out[k + q]! - c.min[q]! + 0;
  }
  return { T: out, marime: c.marime };
}
