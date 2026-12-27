/**
 * Decuparea 3D (ADR 0352; ADR 0350 §7, răspunsul 7a; documentul v48): un profil pe dinafară pe un model 3D sau pe un relief.
 * Conturul lui e silueta elementului văzută de sus (`silueta3d.ts`), socotită din nou la fiecare calcul, din grila lui (aceeași
 * cu a finisării, `reliefElement`), deci urmează modelul mutat, rotit, scalat sau reașezat. Pur.
 *
 * - **Celulele pline:** la un model (și la un relief cu stratul conservativ), cele cu rețea; la un relief, cele în care modelul
 *   exact (prin centrele celulelor) urcă peste baza lui: câmpul conservativ (`campConservativ`, maximul pe cele 9 puncte ale
 *   celulei) peste cea mai joasă valoare, socotit ca o dilatare pe întregi (`celulePlineRelief`). Așa freza al cărei disc nu
 *   atinge nicio celulă plină nu atinge piesa nicăieri. Un relief cu zgomot pe bază are toate celulele pline: se decupează pe
 *   tot dreptunghiul lui (baza se curăță întâi, cu „Zero și Zero Rest”).
 * - **Ce se refuză:** silueta goală, mai multe bucăți, o felie (ADR 0394: felia își are conturul din „Taie în felii…”), o grilă
 *   care lipsește din browser (motivul lui `reliefElement`).
 */
import type { Contur } from '../geom/conturBaza.ts';
import type { FormaModel, FormaRelief, Matrice } from '../model/document.ts';
import type { ResurseRelief } from '../relief/resurse.ts';
import { reliefElement } from './reliefElement.ts';
import { conturSilueta } from './silueta3d.ts';

/** Elementul decupat, în lume (ca în `Taietura` și în `FinisareFoaie['reliefuri']`). */
export type ElementDecupat = { readonly nod: string; readonly idLume: string; readonly forma: FormaRelief | FormaModel; readonly matrice: Matrice };

export type ConturDecupare =
  | { readonly ok: true; readonly contur: Contur; readonly goluri: number; readonly varfuri: number }
  | { readonly ok: false; readonly motiv: string };

/**
 * Celulele pline ale unui relief (indexul j · nx + i): unde modelul exact urcă peste baza lui. Câmpul conservativ al celulei
 * (`campConservativ`) e maximul pe cele 9 puncte ale ei, fiecare o valoare sau media a două (centrul și un vecin; un colț, cele
 * două capete ale diagonalei fixe, (i + 1, j − 1)–(i, j) și (i, j)–(i − 1, j + 1) prin colțurile lor). O medie e peste minim
 * exact când una din valori e, deci celula e plină exact când una din {centrul, cei 4 vecini, (i + 1, j − 1), (i − 1, j + 1)}
 * e peste minim: o dilatare pe întregi, în O(n), fără medii (recenzia lui 20.2↑a: la 4000², câmpul ținea ~14 s). Unde o medie
 * cu baza s-ar rotunji la bază, dilatarea ia celula: cel puțin la fel de prudentă (proba, `decupare3d.plin.test.ts`). Pe
 * margini, vecinii lipsă sunt celula însăși sau un vecin deja luat (ca citirea cu marginea prelungită a câmpului).
 */
export function celulePlineRelief(z: ArrayLike<number>, nx: number, ny: number): Uint8Array {
  const n = nx * ny, sus = new Uint8Array(n), plin = new Uint8Array(n);
  let min = Infinity;
  for (let k = 0; k < n; k++) if (z[k]! < min) min = z[k]!;
  for (let k = 0; k < n; k++) sus[k] = z[k]! > min ? 1 : 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      plin[k] = sus[k]! | (i > 0 ? sus[k - 1]! : 0) | (i + 1 < nx ? sus[k + 1]! : 0) | (j > 0 ? sus[k - nx]! : 0) | (j + 1 < ny ? sus[k + nx]! : 0)
        | (i + 1 < nx && j > 0 ? sus[k - nx + 1]! : 0) | (i > 0 && j + 1 < ny ? sus[k + nx - 1]! : 0);
    }
  }
  return plin;
}

/**
 * Conturul se cere de mai multe ori pe același export (lucrarea, a doua trecere a urechilor „unde ține”, proba urechilor), pe
 * aceleași resurse: se ține pe obiectul resurselor, după element (forma și matricea), cât trăiește el.
 */
const tinute = new WeakMap<object, Map<string, ConturDecupare>>();

/** Conturul decupării elementului `e`, din resursele CAM-ului (dalele reliefului, câmpul modelului). */
export function conturDecupare(e: ElementDecupat, resurse: ResurseRelief | undefined): ConturDecupare {
  if (!resurse) return calculeazaContur(e, resurse);
  let m = tinute.get(resurse);
  if (!m) tinute.set(resurse, m = new Map());
  const cheie = `${JSON.stringify(e.forma)}\u0000${JSON.stringify(e.matrice)}\u0000${e.idLume}`;
  const gata = m.get(cheie);
  if (gata) return gata;
  const r = calculeazaContur(e, resurse);
  m.set(cheie, r);
  return r;
}

function calculeazaContur(e: ElementDecupat, resurse: ResurseRelief | undefined): ConturDecupare {
  if (e.forma.felie !== undefined) {
    return { ok: false, motiv: 'decuparea 3D nu se face încă pe o felie: felia se decupează pe conturul ei, din „Taie în felii…”' };
  }
  const g = reliefElement(e, undefined, resurse);
  if (!g.ok) return g;
  const { nx, ny, celula, m } = g.r, n = nx * ny;
  let plin: Uint8Array;
  if (g.r.conservativ === true) {
    plin = new Uint8Array(n);
    for (let k = 0; k < n; k++) plin[k] = g.gol[k] ? 0 : 1;
  } else {
    plin = celulePlineRelief(g.r.z, nx, ny);
  }
  const c = conturSilueta({ nx, ny, celula, m, plin });
  if (c.ok) return { ok: true, contur: c.contur, goluri: c.goluri, varfuri: c.varfuri };
  if (c.motiv === 'goala') return { ok: false, motiv: `${e.idLume}: silueta e goală (nicio celulă nu urcă peste baza lui): n-are ce decupa` };
  return {
    ok: false,
    motiv: `${e.idLume}: silueta are ${c.bucati} bucăți separate; decuparea 3D cere una singură (fiecare bucată, ca piesă a ei; `
      + 'pe un relief cu praf pe bază, curăță întâi baza cu „Zero și Zero Rest”, în panoul reliefului)',
  };
}
