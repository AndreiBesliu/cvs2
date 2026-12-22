/**
 * Locul barei selecției pe pânză (ADR 0254, „Implementarea (28.2↑-42)”), o regulă, nu un prag: bara se așază sub formă
 * sau deasupra ei, în primul loc care stă tot în zona liberă, fără să atingă vreun mâner al Transformării (cele de scalare,
 * cel de rotire, eticheta gestului de deasupra lui); altfel rămâne în formă, sub mânerele de sus, nu peste ele. Totul în
 * pixeli din colțul pânzei; bara e centrată pe `left` (`translate: -50%`).
 */
export type Drept = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number };

/** Ca în `editareCalcul.ts`: tija mânerului de rotire și eticheta gestului de deasupra ei (nu se importă: pornirea). */
const ROTIRE_PX = 26;
const ETICHETA_PX = 34;
/** Jumătatea pătratului unui mâner, cu o margine de un pixel; eticheta gestului, cât de lată poate fi, pe jumătate. */
const MANER = 7;
const ETICHETA_JUMATATE = 240;
const DISTANTA = 12;

/**
 * Dreptunghiurile mânerelor Transformării pe cutia `c`, sau niciunul fără ele: cele de scalare, cel de rotire și eticheta
 * gestului, în ambele ei locuri (deasupra mânerului de rotire și, când acolo ar intra sub bare, sub cutie, ca în
 * `susEticheta` din `editareCalcul.ts`).
 */
export function manereBara(c: Drept, cuRotire: boolean): readonly Drept[] {
  if (!cuRotire) return [];
  const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2;
  const patrat = (x: number, y: number): Drept => ({ x0: x - MANER, y0: y - MANER, x1: x + MANER, y1: y + MANER });
  const scalare = [c.x0, cx, c.x1].flatMap((x) => [c.y0, cy, c.y1].map((y) => [x, y] as const)).filter(([x, y]) => x !== cx || y !== cy);
  const rotire = c.y0 - ROTIRE_PX;
  return [
    ...scalare.map(([x, y]) => patrat(x, y)),
    patrat(cx, rotire),
    { x0: cx - ETICHETA_JUMATATE, y0: rotire - ETICHETA_PX, x1: cx + ETICHETA_JUMATATE, y1: rotire },
    { x0: cx - ETICHETA_JUMATATE, y0: c.y1 + 16, x1: cx + ETICHETA_JUMATATE, y1: c.y1 + 16 + ETICHETA_PX },
  ];
}

/**
 * Pură: `top` al barei (lată `latime`, înaltă `inaltime`, centrată pe `left`) pentru cutia `cutie` a selecției, în `zona`.
 * Locurile, în ordine: sub cutie (sub mânerele de jos și, cu Transformarea, sub locul etichetei de sub cutie), deasupra ei (peste mânerul de rotire și eticheta gestului, cu
 * Transformarea), în ea (sub mânerele de sus). Primele două sunt alese doar dacă stau toate în zonă; prin construcție nu
 * ating niciun mâner din `manereBara` (proba o cere pe sute de cutii). Altfel bara stă în formă, ținută în zonă, iar cu
 * Transformarea sub locul etichetei de lângă barele de sus.
 */
export function susBara(o: {
  readonly cutie: Drept; readonly zona: Drept; readonly left: number; readonly latime: number; readonly inaltime: number;
  readonly cuRotire: boolean;
}): number {
  const { cutie: c, zona: z, inaltime: h, cuRotire } = o;
  const deasupra = cuRotire ? c.y0 - ROTIRE_PX - ETICHETA_PX - 4 : c.y0 - 10;
  // Cu Transformarea, sub locul etichetei de sub cutie: `Manere` îi lasă banda până la 8 px deasupra barei (felia 28.2↑-43),
  // măsurată de browser în trepte de 1/64 px, tăiate: cu 8 px fix, o cutie fracționară scotea eticheta (28.2↑-44). Încă 2 px.
  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 10 : c.y1 + DISTANTA;
  const loc = [sub, deasupra - h].find((top) => top >= z.y0 + 8 && top + h <= z.y1 - 8);
  // Nicăieri afară: în formă, sub mânerele de sus; doar cât trebuie ca să rămână în zonă (atunci mânerele de sus îi ies din ea).
  // Cu Transformarea, eticheta gestului stă atunci chiar sub barele de sus (`susEticheta`): bara, sub ea.
  const susZona = cuRotire ? z.y0 + 8 + ETICHETA_PX + 4 : z.y0 + 8;
  return loc ?? Math.min(Math.max(c.y0 + DISTANTA, susZona), z.y1 - 8 - h);
}

/**
 * `susBara` pe vederea pânzei: cutia selecției (mm ai foii) pe ecran și zona liberă (pixeli din colțul pânzei); fără zonă,
 * marginile de dinainte (72 px sus, 66 px jos). Stă aici, nu în pânză, ca pornirea să n-o poarte.
 */
export function susBaraPeVedere(
  v: { readonly tx: number; readonly ty: number; readonly scara: number },
  c: { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number },
  z: { readonly x: number; readonly y: number; readonly w: number; readonly h: number } | undefined,
  marime: { readonly latime: number; readonly inaltime: number },
  left: number, latime: number, inaltime: number, cuRotire: boolean,
): number {
  return susBara({
    cutie: { x0: v.tx + c.minX * v.scara, y0: v.ty - c.maxY * v.scara, x1: v.tx + c.maxX * v.scara, y1: v.ty - c.minY * v.scara },
    zona: z ? { x0: z.x, y0: z.y, x1: z.x + z.w, y1: z.y + z.h } : { x0: 0, y0: 64, x1: marime.latime, y1: marime.inaltime - 58 },
    left, latime, inaltime, cuRotire,
  });
}
