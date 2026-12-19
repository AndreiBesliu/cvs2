/**
 * Oracolul offsetului căilor deschise din desen (ADR 0186, felia 10.7↑b), scris separat de aplicație: citește formele cu
 * cititorul oracolului tăierii (fără nimic din `src/`), își măsoară distanțele până la cale (exact la linie și arc) și judecă
 * rezultatul după ce trebuie să fie adevărat, nu după cum e făcut:
 * - **banda:** pe o rețea peste cale, fiecare punct mai aproape de cale decât distanța e în bandă (par-impar, pe conturul
 *   eșantionat), iar fiecare punct mai departe e afară, în afara vecinătății colțurilor (unde colțurile prelungite, tăiate sau
 *   racordate pot ieși dincolo de distanță); punctele la o margine de distanță se sar;
 * - **calea paralelă:** fiecare punct al ei stă la distanță de cale (cel puțin distanța peste tot, cel mult ea în afara
 *   colțurilor) și pe partea cerută (stânga sau dreapta mersului, după tangenta celui mai apropiat punct al căii).
 */
import { distantaLaForme, esantioane, type FormaOracol } from './taiere.ts';

type P = { readonly x: number; readonly y: number };

/** Par-impar pe poligonul eșantioanelor formei (o formă închisă). */
export function inauntru(q: P, f: FormaOracol, n = 64): boolean {
  const p = esantioane(f, n);
  let in_ = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i] as P, b = p[j] as P;
    if ((a.y > q.y) !== (b.y > q.y) && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) in_ = !in_;
  }
  return in_;
}

const departe = (q: P, colturi: readonly P[], raza: number): boolean => colturi.every((c) => Math.hypot(q.x - c.x, q.y - c.y) > raza);

/** Banda din jurul căii: punctele la mai puțin de `d` înăuntru, cele la mai mult afară (în afara colțurilor). */
export function judecaBanda(o: {
  readonly cale: FormaOracol; readonly banda: FormaOracol; readonly d: number;
  readonly colturi: readonly P[]; readonly raza: number; readonly pe: number; readonly margine: number;
}): string[] {
  const probleme: string[] = [];
  if (!o.banda.inchis) return ['banda nu e închisă'];
  const pts = esantioane(o.cale, 16);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const ext = o.d * 1.5;
  const x0 = Math.min(...xs) - ext, x1 = Math.max(...xs) + ext, y0 = Math.min(...ys) - ext, y1 = Math.max(...ys) + ext;
  // Un decalaj irațional: rețeaua nu cade pe simetriile căii.
  const fx = Math.SQRT2 / 3, fy = Math.PI / 7;
  for (let i = 0; i < o.pe; i++) {
    for (let j = 0; j < o.pe; j++) {
      const q = { x: x0 + ((i + fx) / o.pe) * (x1 - x0), y: y0 + ((j + fy) / o.pe) * (y1 - y0) };
      const dq = distantaLaForme(q, [o.cale]);
      if (Math.abs(dq - o.d) < o.margine) continue;
      const in_ = inauntru(q, o.banda);
      if (dq < o.d && !in_) probleme.push(`(${q.x.toFixed(3)}, ${q.y.toFixed(3)}) la ${dq.toFixed(4)} < ${o.d} de cale, în afara benzii`);
      else if (dq > o.d && in_ && departe(q, o.colturi, o.raza)) probleme.push(`(${q.x.toFixed(3)}, ${q.y.toFixed(3)}) la ${dq.toFixed(4)} > ${o.d} de cale, în bandă`);
      if (probleme.length > 5) return probleme;
    }
  }
  return probleme;
}

/** Calea paralelă: la `d` de cale (cel puțin peste tot, cel mult departe de colțuri), pe partea `parte` (+1 stânga, −1 dreapta). */
export function judecaParalela(o: {
  readonly cale: FormaOracol; readonly paralele: readonly FormaOracol[]; readonly d: number; readonly parte: 1 | -1;
  readonly colturi: readonly P[]; readonly raza: number; readonly tol: number;
}): string[] {
  const probleme: string[] = [];
  if (o.paralele.length === 0) return ['nicio cale paralelă'];
  // Calea, deasă, cu tangentele ei (diferențe finite pe fiecare segment).
  const dens: Array<{ readonly p: P; readonly t: P }> = [];
  for (const s of o.cale.seg) {
    const e = esantioane({ inchis: false, seg: [s] }, 256);
    for (let k = 0; k < e.length - 1; k++) {
      const a = e[k] as P, b = e[k + 1] as P, l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l > 0) dens.push({ p: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, t: { x: (b.x - a.x) / l, y: (b.y - a.y) / l } });
    }
  }
  const capete = [esantioane(o.cale, 1)[0] as P, esantioane(o.cale, 1).at(-1) as P];
  for (const f of o.paralele) {
    if (f.inchis) { probleme.push('calea paralelă e închisă'); continue; }
    for (const q of esantioane(f, 32)) {
      const dq = distantaLaForme(q, [o.cale]);
      if (dq < o.d - o.tol) probleme.push(`(${q.x.toFixed(3)}, ${q.y.toFixed(3)}) la ${dq.toFixed(5)} < ${o.d} de cale`);
      else if (dq > o.d + o.tol && departe(q, o.colturi, o.raza)) probleme.push(`(${q.x.toFixed(3)}, ${q.y.toFixed(3)}) la ${dq.toFixed(5)} > ${o.d} de cale`);
      if (departe(q, o.colturi, o.raza) && departe(q, capete, 2 * o.d)) {
        let best = dens[0]!, bd = Infinity;
        for (const x of dens) {
          const v = Math.hypot(q.x - x.p.x, q.y - x.p.y);
          if (v < bd) { bd = v; best = x; }
        }
        const cr = best.t.x * (q.y - best.p.y) - best.t.y * (q.x - best.p.x);
        if (Math.sign(cr) !== o.parte) probleme.push(`(${q.x.toFixed(3)}, ${q.y.toFixed(3)}) pe partea greșită`);
      }
      if (probleme.length > 5) return probleme;
    }
  }
  return probleme;
}
