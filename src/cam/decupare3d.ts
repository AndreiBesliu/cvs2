/**
 * Decuparea 3D (ADR 0352; ADR 0350 §7, răspunsul 7a; documentul v48): un profil pe dinafară pe un model 3D sau pe un relief.
 * Conturul lui e silueta elementului văzută de sus (`silueta3d.ts`), socotită din nou la fiecare calcul, din grila lui (aceeași
 * cu a finisării, `reliefElement`), deci urmează modelul mutat, rotit, scalat sau reașezat. Pur.
 *
 * - **Celulele pline:** la un model (și la un relief cu stratul conservativ), cele cu rețea; la un relief, cele în care modelul
 *   exact (prin centrele celulelor) urcă peste baza lui: câmpul conservativ (`campConservativ`, maximul pe cele 9 puncte ale
 *   celulei) peste cea mai joasă valoare. Așa freza al cărei disc nu atinge nicio celulă plină nu atinge piesa nicăieri.
 * - **Ce se refuză:** silueta goală, mai multe bucăți, o felie (ADR 0394: felia își are conturul din „Taie în felii…”), o grilă
 *   care lipsește din browser (motivul lui `reliefElement`).
 */
import type { Contur } from '../geom/conturBaza.ts';
import type { FormaModel, FormaRelief, Matrice } from '../model/document.ts';
import type { ResurseRelief } from '../relief/resurse.ts';
import { reliefElement } from './reliefElement.ts';
import { campConservativ } from './reliefFinisare.ts';
import { conturSilueta } from './silueta3d.ts';

/** Elementul decupat, în lume (ca în `Taietura` și în `FinisareFoaie['reliefuri']`). */
export type ElementDecupat = { readonly nod: string; readonly idLume: string; readonly forma: FormaRelief | FormaModel; readonly matrice: Matrice };

export type ConturDecupare =
  | { readonly ok: true; readonly contur: Contur; readonly goluri: number; readonly varfuri: number }
  | { readonly ok: false; readonly motiv: string };

/** Conturul decupării elementului `e`, din resursele CAM-ului (dalele reliefului, câmpul modelului). */
export function conturDecupare(e: ElementDecupat, resurse: ResurseRelief | undefined): ConturDecupare {
  if (e.forma.felie !== undefined) {
    return { ok: false, motiv: 'decuparea 3D nu se face încă pe o felie: felia se decupează pe conturul ei, din „Taie în felii…”' };
  }
  const g = reliefElement(e, undefined, resurse);
  if (!g.ok) return g;
  const { nx, ny, celula, m } = g.r, n = nx * ny, plin = new Uint8Array(n);
  if (g.r.conservativ === true) {
    for (let k = 0; k < n; k++) plin[k] = g.gol[k] ? 0 : 1;
  } else {
    let min = Infinity;
    for (let k = 0; k < n; k++) if (g.r.z[k]! < min) min = g.r.z[k]!;
    const F = campConservativ(g.r.z, nx, ny);
    for (let k = 0; k < n; k++) plin[k] = F[k]! > min ? 1 : 0;
  }
  const c = conturSilueta({ nx, ny, celula, m, plin });
  if (c.ok) return { ok: true, contur: c.contur, goluri: c.goluri, varfuri: c.varfuri };
  if (c.motiv === 'goala') return { ok: false, motiv: `${e.idLume}: silueta e goală (nicio celulă nu urcă peste baza lui): n-are ce decupa` };
  return {
    ok: false,
    motiv: `${e.idLume}: silueta are ${c.bucati} bucăți separate; decuparea 3D cere una singură (fiecare bucată, ca piesă a ei)`,
  };
}
