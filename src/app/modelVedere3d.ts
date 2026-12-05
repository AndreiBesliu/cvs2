/**
 * Modelul 3D în vederea 3D (ADR 0350 §8, felia 20.1↑d-3), partea pură: textura de înălțimi din câmpul conservativ al
 * modelului, ca relieful pe care îl taie CAM-ul (`reliefDinModel`, `src/cam/modelCam.ts`): o celulă fără rețea (NaN) stă la
 * baza modelului (0), înălțimile se scalează cu scara elementului (s = √|det|). O grilă prea mare pentru placa video se reduce
 * cu factorul relieful (`factorModel`), dar cu **maximul** blocului, nu cu media: câmpul e o margine de sus, iar desenul
 * redus nu coboară sub ea; fiecare valoare scalată se rotunjește în sus la Float32 (`susFloat32`), ca în câmp.
 */
import { susFloat32 } from '../model3d/camp.ts';
import { factorModel } from './modelRelief.ts';

/** Câmpul unui model, rând cu rând (j în sus), NaN fără rețea. */
export type CampVedere = { readonly nx: number; readonly ny: number; readonly v: ArrayLike<number> };

/** Textura: factorul k, mărimea ei, înălțimile (z în sus de la baza modelului, scalate), vârful și cea mai joasă valoare. */
export type TexturaModel3D = {
  readonly k: number; readonly w: number; readonly h: number; readonly z: Float32Array; readonly varf: number; readonly jos: number;
};

/** Textura câmpului `c`, cu scara `s` a elementului, cu latura cel mult `maxim` (placa video). */
export function texturaCampModel(c: CampVedere, s: number, maxim: number): TexturaModel3D {
  const k = factorModel(c.nx, c.ny, maxim), w = Math.ceil(c.nx / k), h = Math.ceil(c.ny / k);
  const z = new Float32Array(w * h).fill(-Infinity);
  for (let j = 0; j < c.ny; j++) {
    const rand = Math.floor(j / k) * w;
    for (let i = 0; i < c.nx; i++) {
      const v = c.v[j * c.nx + i]!, x = susFloat32((v === v ? v : 0) * s), t = rand + Math.floor(i / k);
      if (x > z[t]!) z[t] = x;
    }
  }
  let varf = -Infinity, jos = Infinity;
  for (const x of z) { if (x > varf) varf = x; if (x < jos) jos = x; }
  return { k, w, h, z, varf: Number.isFinite(varf) ? varf : 0, jos: Number.isFinite(jos) ? jos : 0 };
}
