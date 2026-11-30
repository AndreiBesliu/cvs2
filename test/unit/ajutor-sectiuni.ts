/**
 * Plasele de probă ale secțiunilor (ADR 0342, feliile 3.Cs și 3.Ct): cutii, trunchiuri de piramidă și o plasă Float32 din
 * bucăți, cu valorile scrise pe hârtie în probele care le folosesc.
 */
import assert from 'node:assert/strict';

export type P = [number, number, number];

/** Triunghiurile unui patrulater a, b, c, d (în sens trigonometric privit din afară). */
export const patrulater = (a: P, b: P, c: P, d: P): number[] => [...a, ...b, ...c, ...a, ...c, ...d];

/** Cutia [x0, x1] × [y0, y1] × [z0, z1], cu normalele în afară. */
export function cutie(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const p = (x: number, y: number, z: number): P => [x, y, z];
  return [
    ...patrulater(p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), p(x1, y0, z0)), // jos (normala −z)
    ...patrulater(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)), // sus
    ...patrulater(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)), // y0 (normala −y)
    ...patrulater(p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)), // x1
    ...patrulater(p(x1, y1, z0), p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1)), // y1
    ...patrulater(p(x0, y1, z0), p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1)), // x0
  ];
}

/** Trunchiul de piramidă cu baza pătrată: latura `jos` la z0, latura `sus` la z1, centrat în (0, 0). `sus` = 0: vârf. */
export function trunchi(jos: number, sus: number, z0: number, z1: number): number[] {
  const a = jos / 2, b = sus / 2;
  const J: P[] = [[-a, -a, z0], [a, -a, z0], [a, a, z0], [-a, a, z0]];
  const S: P[] = [[-b, -b, z1], [b, -b, z1], [b, b, z1], [-b, b, z1]];
  const t: number[] = [...patrulater(J[0]!, J[3]!, J[2]!, J[1]!)];
  if (sus > 0) t.push(...patrulater(S[0]!, S[1]!, S[2]!, S[3]!));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    if (sus > 0) t.push(...patrulater(J[i]!, J[j]!, S[j]!, S[i]!));
    else t.push(...J[i]!, ...J[j]!, 0, 0, z1);
  }
  return t;
}

export const plasa = (...bucati: number[][]): Float32Array => new Float32Array(bucati.flat());

/** Volumul cu semn (teorema divergenței): pozitiv doar cu normalele în afară; păzește plasele probei. */
export function volum(T: Float32Array): number {
  let v = 0;
  for (let k = 0; k < T.length; k += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = Array.from(T.subarray(k, k + 9));
    v += (ax! * (by! * cz! - bz! * cy!) - ay! * (bx! * cz! - bz! * cx!) + az! * (bx! * cy! - by! * cx!)) / 6;
  }
  return v;
}

export const aproape = (a: number, b: number, eps = 1e-6): void => assert.ok(Math.abs(a - b) <= eps, `${a} față de ${b}`);
