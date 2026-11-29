/**
 * ORACOLUL MODELELOR 3D (ADR 0350 §9, ADR 0351; felia 20.1↑a). ZERO importuri din `src/`. Scris înaintea nucleului
 * (`src/model3d/`), din ADR 0351 și din sonda s5, ca martor: aplicația trebuie să dea ce spune el, nu invers.
 *
 * - **Cititorul STL** al oracolului (binar și ASCII) și **rețeaua canonică** (ADR 0351 §1): triunghiurile în ordinea din
 *   fișier, în Float32, fără cele degenerate sau nefinite, cu octeții „CVM1” și amprenta SHA-256.
 * - **Așezarea** (ADR 0351 §2): unitatea, fața de sus cu sferturile de tură (24 de așezări drepte, matrice întregi),
 *   unghiurile libere, oglindirea, scara, apoi colțul de jos al cutiei dus în (0, 0, 0).
 * - **Câmpul conservativ exact** (ADR 0351 §3, §4): maximul rețelei pe pătratul închis al fiecărei celule, prin tăierea
 *   triunghiului cu pătratul; `judecaCampulO` judecă un câmp al aplicației (nici sub maxim, nici umflat, golurile la fel).
 * - **Generatoarele plăcii** (treptele, semisfera, cutia, peretele subțire) și **CL-ul pe hârtie** pe trepte.
 *
 * Drop-cutter-ul exact pe triunghiuri, simulatorul de material și judecata traseului sunt cele din oracolul reliefului
 * (`relief3d.ts`: `IndexO`, `clExact`, `judecaTraseul`), care lucrează pe orice listă de triunghiuri.
 */
import { createHash } from 'node:crypto';

/** Triunghiurile unei rețele: 9 numere pe triunghi (x, y, z de trei ori). */
export type ReteaO = Float32Array;

const UNITATI = { mm: 1, inch: 25.4, cm: 10, m: 1000 } as const;
export type UnitateO = keyof typeof UNITATI;
export type FataO = 'sus' | 'jos' | 'fata' | 'spate' | 'stanga' | 'dreapta';
export type AsezareO = {
  readonly unitate?: UnitateO;
  /** Fața modelului care ajunge în sus (implicit `sus`: modelul rămâne cum e în fișier). */
  readonly fata?: FataO;
  /** Sferturi de tură în jurul lui Z, după față, în sens trigonometric văzut de sus: 0–3. */
  readonly tura?: 0 | 1 | 2 | 3;
  /** Unghiurile libere, în grade, în jurul lui X, apoi Y, apoi Z. */
  readonly unghiuri?: readonly [number, number, number];
  readonly oglX?: boolean;
  readonly oglY?: boolean;
  readonly scara?: readonly [number, number, number];
};

/** Rețeaua canonică dintr-o listă brută de numere (ADR 0351 §1), cu numărul triunghiurilor scoase. */
export function canonicO(brut: ArrayLike<number>): { readonly T: ReteaO; readonly scoase: number } {
  const n = Math.floor(brut.length / 9), out = new Float32Array(9 * n);
  let m = 0;
  for (let k = 0; k < n; k++) {
    const v: number[] = [];
    for (let q = 0; q < 9; q++) v.push(Math.fround(brut[9 * k + q] ?? NaN) + 0);
    if (v.some((x) => !Number.isFinite(x))) continue;
    const ux = v[3]! - v[0]!, uy = v[4]! - v[1]!, uz = v[5]! - v[2]!, wx = v[6]! - v[0]!, wy = v[7]! - v[1]!, wz = v[8]! - v[2]!;
    if (uy * wz - uz * wy === 0 && uz * wx - ux * wz === 0 && ux * wy - uy * wx === 0) continue;
    out.set(v, 9 * m++);
  }
  return { T: out.slice(0, 9 * m), scoase: n - m };
}

/** Octeții rețelei canonice: „CVM1”, numărul triunghiurilor (Uint32, little-endian), apoi numerele (Float32, little-endian). */
export function octetiReteaO(T: ReteaO): Uint8Array {
  const o = new Uint8Array(8 + 4 * T.length), d = new DataView(o.buffer);
  o.set([0x43, 0x56, 0x4d, 0x31]);
  d.setUint32(4, T.length / 9, true);
  for (let k = 0; k < T.length; k++) d.setFloat32(8 + 4 * k, T[k]!, true);
  return o;
}

export function amprentaReteaO(T: ReteaO): string {
  return createHash('sha256').update(octetiReteaO(T)).digest('hex');
}

/**
 * Cititorul STL al oracolului. Binar dacă mărimea e exact 84 + 50 · n, cu n din antet (un fișier binar poate începe cu
 * „solid”); altfel ASCII: fiecare trei rânduri `vertex x y z` sunt un triunghi. Întoarce `null` dacă nu e nici una, nici alta.
 */
export function citesteStlO(octeti: Uint8Array): { readonly T: ReteaO; readonly scoase: number; readonly fel: 'binar' | 'ascii' } | null {
  if (octeti.length >= 84) {
    const d = new DataView(octeti.buffer, octeti.byteOffset, octeti.byteLength), n = d.getUint32(80, true);
    if (84 + 50 * n === octeti.length) {
      const brut = new Float64Array(9 * n);
      for (let k = 0; k < n; k++) for (let q = 0; q < 9; q++) brut[9 * k + q] = d.getFloat32(84 + 50 * k + 12 + 4 * q, true);
      return { ...canonicO(brut), fel: 'binar' };
    }
  }
  const text = new TextDecoder('utf-8').decode(octeti);
  if (!/^\s*solid\b/.test(text)) return null;
  const brut: number[] = [];
  for (const m of text.matchAll(/^\s*vertex\s+(\S+)\s+(\S+)\s+(\S+)\s*$/gm)) brut.push(Number(m[1]), Number(m[2]), Number(m[3]));
  if (brut.length === 0 || brut.length % 9 !== 0) return null;
  return { ...canonicO(brut), fel: 'ascii' };
}

/** Un STL binar din triunghiuri (normalele 0, atributul 0), pentru fixturi. */
export function scrieStlBinarO(T: ArrayLike<number>, antet = 'cncvs2 oracol'): Uint8Array {
  const n = T.length / 9, o = new Uint8Array(84 + 50 * n), d = new DataView(o.buffer);
  o.set(new TextEncoder().encode(antet).subarray(0, 80));
  d.setUint32(80, n, true);
  for (let k = 0; k < n; k++) for (let q = 0; q < 9; q++) d.setFloat32(84 + 50 * k + 12 + 4 * q, T[9 * k + q]!, true);
  return o;
}

/** Un STL ASCII din triunghiuri, cu numerele scrise cât să se citească înapoi exact. */
export function scrieStlAsciiO(T: ArrayLike<number>, nume = 'oracol'): Uint8Array {
  const r = [`solid ${nume}`];
  for (let k = 0; k < T.length / 9; k++) {
    r.push(' facet normal 0 0 0', '  outer loop');
    for (let q = 0; q < 3; q++) r.push(`   vertex ${T[9 * k + 3 * q]} ${T[9 * k + 3 * q + 1]} ${T[9 * k + 3 * q + 2]}`);
    r.push('  endloop', ' endfacet');
  }
  r.push(`endsolid ${nume}`, '');
  return new TextEncoder().encode(r.join('\n'));
}

type M3 = readonly [number, number, number, number, number, number, number, number, number];
const ori = (m: M3, p: readonly [number, number, number]): [number, number, number] => [
  m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2],
];

/** Matricea feței (ADR 0351 §2.2): direcția numită a modelului ajunge în +Z. Rotații proprii, cu intrări 0 și ±1. */
export const FETE_O: Readonly<Record<FataO, M3>> = {
  sus: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  jos: [1, 0, 0, 0, -1, 0, 0, 0, -1],
  fata: [1, 0, 0, 0, 0, 1, 0, -1, 0],
  spate: [1, 0, 0, 0, 0, -1, 0, 1, 0],
  dreapta: [0, 0, -1, 0, 1, 0, 1, 0, 0],
  stanga: [0, 0, 1, 0, 1, 0, -1, 0, 0],
};

/** Rețeaua așezată (ADR 0351 §2), în mm, cu colțul de jos al cutiei în (0, 0, 0), și mărimea cutiei. */
export function asazaO(T: ArrayLike<number>, a: AsezareO = {}): { readonly T: Float64Array; readonly marime: readonly [number, number, number] } {
  const u = UNITATI[a.unitate ?? 'mm'], F = FETE_O[a.fata ?? 'sus'], tura = a.tura ?? 0;
  const [rx, ry, rz] = (a.unghiuri ?? [0, 0, 0]).map((g) => (g * Math.PI) / 180) as [number, number, number];
  const s = a.scara ?? [1, 1, 1];
  const out = new Float64Array(T.length), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < T.length; k += 3) {
    let p = ori(F, [T[k]! * u, T[k + 1]! * u, T[k + 2]! * u]);
    for (let q = 0; q < tura; q++) p = [-p[1], p[0], p[2]];
    if (rx !== 0) p = [p[0], p[1] * Math.cos(rx) - p[2] * Math.sin(rx), p[1] * Math.sin(rx) + p[2] * Math.cos(rx)];
    if (ry !== 0) p = [p[0] * Math.cos(ry) + p[2] * Math.sin(ry), p[1], -p[0] * Math.sin(ry) + p[2] * Math.cos(ry)];
    if (rz !== 0) p = [p[0] * Math.cos(rz) - p[1] * Math.sin(rz), p[0] * Math.sin(rz) + p[1] * Math.cos(rz), p[2]];
    if (a.oglX) p[0] = -p[0];
    if (a.oglY) p[1] = -p[1];
    for (let q = 0; q < 3; q++) { const v = p[q]! * s[q]!; out[k + q] = v; min[q] = Math.min(min[q]!, v); max[q] = Math.max(max[q]!, v); }
  }
  for (let k = 0; k < out.length; k++) out[k] = out[k]! - min[k % 3]! + 0;
  return { T: out, marime: [max[0]! - min[0]!, max[1]! - min[1]!, max[2]! - min[2]!] };
}

/**
 * Maximul unui triunghi pe pătratul închis [x0, x1] × [y0, y1] (ADR 0351 §4): triunghiul tăiat cu cele patru semiplane
 * (Sutherland–Hodgman, cu z interpolat pe muchii); maximul bucății e într-un vârf al ei. `NaN`: nu ating pătratul.
 */
export function maximTriunghiO(T: ArrayLike<number>, o: number, x0: number, y0: number, x1: number, y1: number): number {
  let P: Array<[number, number, number]> = [[T[o]!, T[o + 1]!, T[o + 2]!], [T[o + 3]!, T[o + 4]!, T[o + 5]!], [T[o + 6]!, T[o + 7]!, T[o + 8]!]];
  const taie = (ax: 0 | 1, lim: number, semn: 1 | -1): void => {
    const Q: Array<[number, number, number]> = [], inauntru = (p: readonly number[]): boolean => semn * (p[ax]! - lim) >= 0;
    for (let k = 0; k < P.length; k++) {
      const a = P[k]!, b = P[(k + 1) % P.length]!, ia = inauntru(a), ib = inauntru(b);
      if (ia) Q.push(a);
      if (ia !== ib) {
        const t = (lim - a[ax]) / (b[ax] - a[ax]);
        const c: [number, number, number] = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
        c[ax] = lim;
        Q.push(c);
      }
    }
    P = Q;
  };
  taie(0, x0, 1); taie(0, x1, -1); taie(1, y0, 1); taie(1, y1, -1);
  let z = NaN;
  for (const p of P) if (!(z >= p[2])) z = p[2];
  return z;
}

/** Maximul rețelei pe un pătrat închis (forță brută peste toate triunghiurile); `NaN` dacă niciunul nu-l atinge. */
export function maximPePatratO(T: ArrayLike<number>, x0: number, y0: number, x1: number, y1: number): number {
  let z = NaN;
  for (let o = 0; o < T.length; o += 9) {
    if (Math.max(T[o]!, T[o + 3]!, T[o + 6]!) < x0 || Math.min(T[o]!, T[o + 3]!, T[o + 6]!) > x1) continue;
    if (Math.max(T[o + 1]!, T[o + 4]!, T[o + 7]!) < y0 || Math.min(T[o + 1]!, T[o + 4]!, T[o + 7]!) > y1) continue;
    const m = maximTriunghiO(T, o, x0, y0, x1, y1);
    if (!(z >= m)) z = Number.isNaN(m) ? z : m;
  }
  return z;
}

/** Grila unei rețele așezate, la celula c (ADR 0351 §3): ⌈L / c⌉ celule pe fiecare latură, cel puțin una. */
export function grilaO(marime: readonly [number, number, number], c: number): { readonly nx: number; readonly ny: number } {
  return { nx: Math.max(1, Math.ceil(marime[0] / c)), ny: Math.max(1, Math.ceil(marime[1] / c)) };
}

/** Cel mai mic Float32 care nu e sub v. */
export function susFloat32O(v: number): number {
  const f = Math.fround(v);
  if (!(f < v)) return f;
  const b = new Float32Array([f]), i = new Uint32Array(b.buffer);
  i[0] = f > 0 ? i[0]! + 1 : f < 0 ? i[0]! - 1 : 1;
  return b[0]!;
}

/** Câmpul conservativ exact al unei rețele așezate (rândul j în sus, `v[j · nx + i]`), rotunjit în sus la Float32; golul e NaN. */
export function campExactO(T: ArrayLike<number>, c: number, nx: number, ny: number, marja = 0): Float32Array {
  const v = new Float32Array(nx * ny).fill(NaN);
  const pune = (g: number, z: number): void => { if (!(v[g]! >= z)) v[g] = susFloat32O(z); };
  for (let o = 0; o < T.length; o += 9) {
    const i0 = Math.max(0, Math.floor((Math.min(T[o]!, T[o + 3]!, T[o + 6]!) - marja) / c) - 1), i1 = Math.min(nx - 1, Math.floor((Math.max(T[o]!, T[o + 3]!, T[o + 6]!) + marja) / c) + 1);
    const j0 = Math.max(0, Math.floor((Math.min(T[o + 1]!, T[o + 4]!, T[o + 7]!) - marja) / c) - 1), j1 = Math.min(ny - 1, Math.floor((Math.max(T[o + 1]!, T[o + 4]!, T[o + 7]!) + marja) / c) + 1);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const z = maximTriunghiO(T, o, i * c - marja, j * c - marja, (i + 1) * c + marja, (j + 1) * c + marja);
        if (!Number.isNaN(z)) pune(j * nx + i, z);
      }
    }
  }
  return v;
}

export type ProblemaCampO = { readonly fel: 'marime' | 'sub' | 'peste' | 'gol' | 'plin'; readonly i: number; readonly j: number; readonly cu: number };

/**
 * Judecă un câmp al aplicației față de rețeaua așezată (ADR 0351 §4). Cu ε = 1e-9 mm, pe fiecare celulă:
 * - pătratul strâns cu ε atinge rețeaua: câmpul are o valoare (`gol` altfel), cel puțin maximul de acolo minus ε (`sub`);
 * - pătratul lărgit cu ε nu atinge rețeaua: câmpul e gol (`plin` altfel);
 * - câmpul nu trece de maximul pe pătratul lărgit, rotunjit în sus la Float32, plus `tolSus` (`peste`: un câmp umflat).
 */
export function judecaCampulO(
  T: ArrayLike<number>, c: number, nx: number, ny: number, camp: ArrayLike<number>, tolSus = 1e-6,
): ProblemaCampO[] {
  const p: ProblemaCampO[] = [], eps = 1e-9;
  if (camp.length !== nx * ny) return [{ fel: 'marime', i: nx, j: ny, cu: camp.length }];
  const strans = campExactO(T, c, nx, ny, -eps), larg = campExactO(T, c, nx, ny, eps);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const g = j * nx + i, v = camp[g]!, s = strans[g]!, l = larg[g]!;
      if (Number.isNaN(l)) { if (!Number.isNaN(v)) p.push({ fel: 'plin', i, j, cu: v }); continue; }
      if (Number.isNaN(v)) { if (!Number.isNaN(s)) p.push({ fel: 'gol', i, j, cu: s }); continue; }
      // `strans` e deja rotunjit în sus la Float32: comparația de jos se face cu maximul în dublă precizie.
      const jos = maximPePatratO(T, i * c + eps, j * c + eps, (i + 1) * c - eps, (j + 1) * c - eps);
      if (!Number.isNaN(jos) && v < jos - eps) p.push({ fel: 'sub', i, j, cu: jos - v });
      if (v > l + tolSus) p.push({ fel: 'peste', i, j, cu: v - l });
    }
  }
  return p;
}

/** Eșantionarea în nod (centrul celulei), respinsă de ADR 0012: doar pentru controlul negativ. */
export function campInNodO(T: ArrayLike<number>, c: number, nx: number, ny: number): Float32Array {
  const v = new Float32Array(nx * ny).fill(NaN);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = susFloat32O(maximPePatratO(T, (i + 0.5) * c, (j + 0.5) * c, (i + 0.5) * c, (j + 0.5) * c));
  return v;
}

/** O cutie închisă, din 12 triunghiuri. */
export function cutieO(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const P = (k: number): [number, number, number] => [k & 1 ? x1 : x0, k & 2 ? y1 : y0, k & 4 ? z1 : z0];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  return fete.flatMap(([a, b, c, d]) => [...P(a!), ...P(b!), ...P(c!), ...P(a!), ...P(c!), ...P(d!)]);
}

/**
 * Treptele plăcii: n terase pătrate, concentrice, pe o bază de latură L; terasa k (1 … n) urcă la k · h și are latura
 * L − 2 · (k − 1) · w. Fiecare e o cutie de la 0 la k · h (cutiile se suprapun; pentru câmp și CL nu contează).
 */
export function trepteO(n: number, L: number, w: number, h: number): number[] {
  const r: number[] = [];
  for (let k = 1; k <= n; k++) r.push(...cutieO((k - 1) * w, (k - 1) * w, 0, L - (k - 1) * w, L - (k - 1) * w, k * h));
  return r;
}

/** Cota de pe hârtie a treptelor în (x, y): cea mai înaltă terasă care cuprinde punctul; 0 în afară. */
export function cotaTrepteO(n: number, L: number, w: number, h: number, x: number, y: number): number {
  const d = Math.min(x, y, L - x, L - y);
  return d < 0 ? 0 : Math.min(n, Math.floor(d / w) + 1) * h;
}

/**
 * CL-ul pe hârtie pe trepte, cu freza plată de rază R (peste podeaua 0): cea mai înaltă terasă al cărei pătrat e la cel mult
 * R de (x, y).
 */
export function clPlatTrepteO(n: number, L: number, w: number, h: number, R: number, x: number, y: number): number {
  let z = 0;
  for (let k = 1; k <= n; k++) {
    const a = (k - 1) * w, b = L - a, dx = Math.max(a - x, 0, x - b), dy = Math.max(a - y, 0, y - b);
    if (dx * dx + dy * dy <= R * R) z = k * h;
  }
  return z;
}

/**
 * CL-ul pe hârtie al bilei de rază R lângă o muchie dreaptă de înălțime h (peretele vertical al unei trepte, departe de
 * colțuri), la distanța d în afara muchiei (d ≤ 0: deasupra terasei), peste podeaua 0.
 */
export function clBilaLangaTreaptaO(R: number, h: number, d: number): number {
  if (d <= 0) return h;
  return d >= R ? 0 : Math.max(0, h - R + Math.sqrt(R * R - d * d));
}

/**
 * Semisfera plăcii: vârfurile pe sfera de rază Rs cu centrul (cx, cy, 0), pe `lat` paralele și `lon` meridiane (fără bază:
 * de sus nu se vede).
 */
export function semisferaO(Rs: number, cx: number, cy: number, lat: number, lon: number): number[] {
  const P = (a: number, b: number): [number, number, number] => {
    const fi = (Math.PI / 2) * (a / lat), te = 2 * Math.PI * (b / lon);
    return [cx + Rs * Math.cos(fi) * Math.cos(te), cy + Rs * Math.cos(fi) * Math.sin(te), Rs * Math.sin(fi)];
  };
  const r: number[] = [];
  for (let a = 0; a < lat; a++) {
    for (let b = 0; b < lon; b++) {
      r.push(...P(a, b), ...P(a, b + 1), ...P(a + 1, b + 1));
      if (a + 1 < lat) r.push(...P(a, b), ...P(a + 1, b + 1), ...P(a + 1, b));
    }
  }
  return r;
}
