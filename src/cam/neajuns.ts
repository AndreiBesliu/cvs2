/**
 * „Prea îngust pentru freză” (ADR 0393 §1, §3, felia 21.B↑b): unde freza finisării, coborâtă **peste tot** (fără pas lateral, deci
 * fără creastă), lasă suprafața peste model. Acolo freza aleasă nu ajunge, oricât de mulți pași ar face: o vale mai îngustă decât
 * ea, colțul dintre un perete și fund cu o bilă, un perete mai abrupt decât lasă un V.
 *
 * - **Câmpul**: valorile în centrele celulelor grilei de lucru, golul (NaN) la baza modelului (0), ca în CAM (`reliefDinModel`).
 * - **Silueta**: deplasările (di, dj) ale celulelor cu |d| ≤ R față de centrul frezei și urcarea ei acolo (`urcare`).
 * - **Coborârea**: CL(q) = max [z(q + d) − h(|d|)], peste celulele grilei din silueta lui q; q poate sta și în afara grilei (în
 *   afara ei nu e nimic, deci marginea nu se colorează).
 * - **Suprafața lăsată**: C(p) = min [CL(p − d) + h(|d|)]; restul e C(p) − z(p), niciodată negativ.
 *
 * Pe benzi de rânduri: o bandă cere câmpul întreg (cel mult ~1 M celule, `CELULE_LUCRU`) și dă doar rândurile ei. Doar + − × ÷,
 * comparații și `urcare` (cu rădăcina pătrată și cotangenta V-ului), deci aceeași valoare pe orice motor, la ultimul bit al
 * cotangentei.
 */
import { urcare, type FrezaFinisare } from './reliefFinisare.ts';

/** Sub cât rest (mm, pe foaie) nu se colorează nimic (ADR 0393 §1). */
export const PRAG_NEAJUNS = 0.05;
/** Raza frezei, în celule ale grilei de lucru, cel mult atât (celula de lucru e cel puțin R / 12). */
export const CELULE_PE_RAZA = 12;
/** Celulele grilei de lucru, cel mult atât. */
export const CELULE_LUCRU = 1_000_000;

/**
 * Factorul întreg q al grilei de lucru (celula ei e q · c): cel puțin cât R / `CELULE_PE_RAZA` / c, iar grila (⌈nx / q⌉ ×
 * ⌈ny / q⌉) are cel mult `CELULE_LUCRU` celule.
 */
export function factorLucru(nx: number, ny: number, c: number, R: number): number {
  let q = Math.max(1, Math.ceil(R / CELULE_PE_RAZA / c - 1e-9), Math.ceil(Math.sqrt((nx * ny) / CELULE_LUCRU) - 1e-9));
  while (Math.ceil(nx / q) * Math.ceil(ny / q) > CELULE_LUCRU) q++;
  return q;
}

/** Câmpul redus cu maximul fiecărui bloc q × q (cele de pe margine, parțiale), cu golul (NaN) la baza modelului (0). */
export function reduceMaxim(v: ArrayLike<number>, nx: number, ny: number, q: number): { readonly nx: number; readonly ny: number; readonly z: Float64Array } {
  const mx = Math.ceil(nx / q), my = Math.ceil(ny / q), z = new Float64Array(mx * my).fill(-Infinity);
  for (let j = 0; j < ny; j++) {
    const rand = Math.floor(j / q) * mx;
    for (let i = 0; i < nx; i++) {
      const x = v[j * nx + i]!, t = rand + Math.floor(i / q), y = x === x ? x : 0;
      if (y > z[t]!) z[t] = y;
    }
  }
  return { nx: mx, ny: my, z };
}

/** Silueta frezei pe grila de celulă c: cea mai mare deplasare pe o axă (`r`, în celule) și fiecare deplasare cu urcarea ei. */
export type Silueta = { readonly r: number; readonly di: Int32Array; readonly dj: Int32Array; readonly h: Float64Array };

export function silueta(f: FrezaFinisare, c: number): Silueta {
  const R = f.raza, r = Math.floor(R / c) + 1, di: number[] = [], dj: number[] = [], h: number[] = [];
  let rMax = 0;
  for (let b = -r; b <= r; b++) {
    for (let a = -r; a <= r; a++) {
      const d = Math.hypot(a * c, b * c);
      if (d > R) continue;
      di.push(a); dj.push(b); h.push(urcare(f, d));
      rMax = Math.max(rMax, Math.abs(a), Math.abs(b));
    }
  }
  return { r: rMax, di: Int32Array.from(di), dj: Int32Array.from(dj), h: Float64Array.from(h) };
}

/** Restul pe rândurile [j0, j1) ale câmpului `z` (nx × ny, golul la 0), cu silueta `s`: `v[(j − j0) · nx + i]`, în mm. */
export function restBanda(z: ArrayLike<number>, nx: number, ny: number, s: Silueta, j0: number, j1: number): Float32Array<ArrayBuffer> {
  const r = s.r, n = s.di.length, W = nx + 2 * r;
  const val = (i: number, j: number): number => { const x = z[j * nx + i]!; return x === x ? x : 0; };
  // CL pe rândurile [j0 − r, j1 + r) și pe coloanele [−r, nx + r): toate pozițiile care ajung la rândurile benzii.
  const qa = j0 - r, qb = j1 + r, CL = new Float64Array(W * (qb - qa)).fill(-Infinity);
  for (let qj = qa; qj < qb; qj++) {
    for (let qi = -r; qi < nx + r; qi++) {
      let cl = -Infinity;
      for (let k = 0; k < n; k++) {
        const i = qi + s.di[k]!, j = qj + s.dj[k]!;
        if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
        const t = val(i, j) - s.h[k]!;
        if (t > cl) cl = t;
      }
      CL[(qj - qa) * W + qi + r] = cl;
    }
  }
  const v = new Float32Array(nx * (j1 - j0));
  for (let j = j0; j < j1; j++) {
    for (let i = 0; i < nx; i++) {
      let C = Infinity;
      for (let k = 0; k < n; k++) {
        const t = CL[(j - s.dj[k]! - qa) * W + i - s.di[k]! + r]! + s.h[k]!;
        if (t < C) C = t;
      }
      v[(j - j0) * nx + i] = C - val(i, j);
    }
  }
  return v;
}

/** Restul întreg (grile mici și probe; cele mari se cer pe benzi, în workerul CAM). */
export function rest(z: ArrayLike<number>, nx: number, ny: number, c: number, f: FrezaFinisare): Float32Array<ArrayBuffer> {
  return restBanda(z, nx, ny, silueta(f, c), 0, ny);
}

/**
 * Restul cel mai mic al frezelor date (o celulă ajunsă de una e ajunsă), pe rândurile [j0, j1): cererea `neajuns` a workerului
 * CAM. Fără freze, nimic de judecat: zero peste tot.
 */
export function restMinim(c: {
  readonly z: ArrayLike<number>; readonly nx: number; readonly ny: number; readonly celula: number;
  readonly freze: readonly FrezaFinisare[]; readonly j0: number; readonly j1: number;
}): Float32Array<ArrayBuffer> {
  let v: Float32Array<ArrayBuffer> | null = null;
  for (const f of c.freze) {
    const r = restBanda(c.z, c.nx, c.ny, silueta(f, c.celula), c.j0, c.j1);
    if (v === null) v = r;
    else for (let k = 0; k < v.length; k++) if (r[k]! < v[k]!) v[k] = r[k]!;
  }
  return v ?? new Float32Array(c.nx * (c.j1 - c.j0));
}
