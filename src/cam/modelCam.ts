/**
 * Cusătura câmpului unui model 3D în CAM-ul reliefului (ADR 0350 §4, felia 20.1↑d-1). Câmpul conservativ al rețelei așezate
 * (`src/model3d/camp.ts`: maximul rețelei peste fiecare celulă, rotunjit în sus, NaN unde rețeaua lipsește) devine un
 * `ReliefCam` cu `conservativ`: finisarea și degroșarea îl iau ca atare, la celula lui. Pur.
 */
import type { ReliefCam } from './reliefFinisare.ts';

/** Câmpul unui model, ca în răspunsul workerului modelului: grila și valorile, rând cu rând (j în sus), NaN fără rețea. */
export type CampModelCam = { readonly nx: number; readonly ny: number; readonly v: ArrayLike<number> };

/**
 * Relieful CAM-ului dintr-un câmp de model, la celula `celula` (mm, a documentului) și în matricea compusă `m` a elementului
 * (o similitudine, cu scara s = √|det|): celula și înălțimile se scalează cu s (modelul e scalat ca un întreg), iar Z-ul se
 * mută ca la relief: cu `planZero` (mm), fața modelului (baza lui) la −planZero, adică z − planZero; fără el, vârful la fața
 * plăcii. O celulă fără rețea stă la baza modelului (z = 0 înaintea mutării): pe acolo, de sus, se vede fundul.
 */
export function reliefDinModel(
  c: CampModelCam, celula: number, m: ReliefCam['m'], planZero?: number,
): ReliefCam & { readonly conservativ: true; readonly z: Float64Array; readonly dz: number } {
  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), n = c.nx * c.ny;
  let max = -Infinity;
  for (let k = 0; k < n; k++) { const v = c.v[k]!; if (v > max) max = v; }
  const top = (Number.isFinite(max) ? max : 0) * s;
  const dz = planZero !== undefined ? -planZero : -top, z = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const v = c.v[k]!;
    z[k] = (v === v ? v * s : 0) + dz;
  }
  return {
    nx: c.nx, ny: c.ny, celula: celula * s, z, conservativ: true, dz,
    m: { a: m.a / s, b: m.b / s, c: m.c / s, d: m.d / s, e: m.e, f: m.f },
  };
}
