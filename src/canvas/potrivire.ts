import { SCARA_MAXIMA, SCARA_MINIMA, type Vedere } from './protocol.ts';

type Dreptunghi = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
type FoaiePotrivita = { latime: number; inaltime: number; x?: number; y?: number };

/** Marginea din jurul foii potrivite; riglele (20 px, deasupra și în stânga, ADR 0060) stau în ea. */
const MARGINE = 24;
/** Sub atât (px), o zonă rămasă după ocolirea unui grup nu mai e un loc bun pentru foaie: potrivirea îl ignoră. */
const ZONA_MINIMA = 100;

function scaraIn(foaie: FoaiePotrivita, z: Dreptunghi): number {
  return Math.min(SCARA_MAXIMA, Math.max(SCARA_MINIMA,
    Math.min((z.w - 2 * MARGINE) / foaie.latime, (z.h - 2 * MARGINE) / foaie.inaltime)));
}

/**
 * Cele două feluri de a ocoli grupul `o` în zona `z` (felia 28.1↑f): pe verticală (zona începe sub el sau se termină
 * deasupra lui, după jumătatea în care stă) și pe orizontală (la dreapta sau la stânga lui). Un grup care nu atinge zona
 * nu cere nimic.
 */
function ocoliri(z: Dreptunghi, o: Dreptunghi): readonly Dreptunghi[] {
  if (!(o.x < z.x + z.w && z.x < o.x + o.w && o.y < z.y + z.h && z.y < o.y + o.h)) return [z];
  const sus = o.y + o.h / 2 < z.y + z.h / 2, stanga = o.x + o.w / 2 < z.x + z.w / 2;
  const vertical = sus ? { x: z.x, y: o.y + o.h, w: z.w, h: z.y + z.h - (o.y + o.h) } : { x: z.x, y: z.y, w: z.w, h: o.y - z.y };
  const orizontal = stanga ? { x: o.x + o.w, y: z.y, w: z.x + z.w - (o.x + o.w), h: z.h } : { x: z.x, y: z.y, w: o.x - z.x, h: z.h };
  return [vertical, orizontal];
}

/**
 * Vederea care așază foaia întreagă în pânză (sau în zona `z` a ei, în pixeli din colțul pânzei), cu o margine. O cutie cu
 * `x`, `y` (toate foile, ADR 0210 §1) se încadrează la fel, de la colțul ei.
 *
 * `ocolite` (felia 28.1↑f): grupurile ținute deasupra pânzei (butoanele de pe planșă ale Atelierului), în aceiași pixeli.
 * Foaia, cu riglele ei, nu stă sub ele: fiecare grup se ocolește pe verticală sau pe orizontală, iar dintre toate
 * alegerile câștigă cea cu foaia mai mare. O alegere care lasă sub 100 px pe o latură nu se ia; fără nicio alegere bună,
 * potrivirea de până acum.
 */
export function vedereaPotrivita(
  lat: number, ina: number, foaie: FoaiePotrivita, z: Dreptunghi = { x: 0, y: 0, w: lat, h: ina },
  ocolite: readonly Dreptunghi[] = [],
): Vedere {
  let zone: readonly Dreptunghi[] = [z];
  for (const o of ocolite) zone = zone.flatMap((zz) => ocoliri(zz, o));
  let aleasa = z, scara = -1;
  for (const zz of zone) {
    if (zz === z || zz.w < ZONA_MINIMA || zz.h < ZONA_MINIMA) continue;
    const s = scaraIn(foaie, zz);
    if (s > scara) { scara = s; aleasa = zz; }
  }
  if (scara < 0) scara = scaraIn(foaie, z);
  const x = foaie.x ?? 0, y = foaie.y ?? 0;
  return {
    scara,
    tx: aleasa.x + (aleasa.w - foaie.latime * scara) / 2 - x * scara,
    ty: aleasa.y + aleasa.h - (aleasa.h - foaie.inaltime * scara) / 2 + y * scara,
  };
}
