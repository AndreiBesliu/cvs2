/**
 * Fereastra unei felii (ADR 0394 §1), pură și fără dependențe: z′ = clamp(z, jos, sus) − jos pe fiecare celulă (fără model,
 * NaN: 0). O folosesc lucrarea (`src/cam/felii.ts`, `src/cam/reliefElement.ts`) și vederile (felia 21.C↑c-3: workerul
 * reliefului și al modelului, vederea 3D), deci stă aici: un worker care o cere nu aduce și conturul feliei.
 */

export type FereastraFelie = { readonly jos: number; readonly sus: number };

/**
 * Cât trebuie să treacă modelul de fundul feliei ca celula să fie în urma ei (mm): conturul feliei e {z ≥ jos + ε}
 * (`src/cam/felii.ts`), iar măsura feliei (felia 21.C↑c-5) numără aceleași celule.
 */
export const EPS_FELIE = 1e-6;

/** z′ al unei valori (NaN: 0). */
export function zFelie(v: number, f: FereastraFelie): number {
  return v === v ? Math.min(Math.max(v, f.jos), f.sus) - f.jos : 0;
}

/** Ce rămâne de tăiat în felie, celulă cu celulă, de la fundul ei (0 fără model). */
export function fereastraFelie(z: ArrayLike<number>, f: FereastraFelie): Float64Array {
  const r = new Float64Array(z.length);
  for (let c = 0; c < z.length; c++) r[c] = zFelie(z[c]!, f);
  return r;
}

/** Fereastra pe loc, în primele `n` valori ale lui `z` (compusul unei dale, un câmp de vedere). */
export function aplicaFelie(z: Float32Array, f: FereastraFelie, n = z.length): void {
  for (let c = 0; c < n; c++) z[c] = zFelie(z[c]!, f);
}

/**
 * Cheia a ceva socotit pe câmpul unei forme (masca zonelor inaccesibile, restul frezelor, ascunsul), cu fereastra feliei în
 * ea (felia 21.C↑c-4): fără felie, cheia dată, neschimbată; cu felie, alta pe fiecare fereastră.
 */
export function cheieCuFelie(cheie: string, f: { readonly felie?: FereastraFelie }): string {
  return f.felie ? `${cheie}|felie:${JSON.stringify([f.felie.jos, f.felie.sus])}` : cheie;
}
