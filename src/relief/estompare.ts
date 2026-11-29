/**
 * Estomparea (ADR 0325 §5, felia 19.1↑h-2), pură: masca unui strat în modul „înmulțește”, cu valori în [0, 1] pe toată grila,
 * pusă deasupra stratului de estompat; compusul de sub ea coboară lin spre planul zero. Întreg (1) la primul reper, șters (0) la
 * al doilea; cu „Întoarce”, 1 − t.
 *
 * - **Liniară**, între două puncte de pe foaie A și B: 1 − t, cu t proiecția centrului celulei (dus pe foaie cu matricea
 *   reliefului) pe AB, tăiată la [0, 1].
 * - **Radială**, din centrul C de pe foaie: 1 până la raza plină P, liniar spre 0 la raza R, 0 dincolo.
 * - **Între două contururi** (regiunile lor par-impar, ca stratul din formă, și distanța exactă a fiecărei celule la fiecare
 *   contur, în grila reliefului): între ele, d₂ / (d₁ + d₂), deci 1 pe primul contur și 0 pe al doilea. Dincolo, valoarea
 *   reperului de partea aceea: cu primul în al doilea, 1 în primul și 0 în afara celui de-al doilea; cu al doilea în primul, 0 în
 *   al doilea și 1 în afara primului; separate, 1 în primul, 0 în al doilea și raportul distanțelor în rest. Două regiuni care se
 *   suprapun doar în parte n-au un „între”: se refuză.
 *
 * Doar + − × ÷ și √, deci aceeași mască în browser și în Node.
 */
import type { Contur } from '../geom/conturBaza.ts';
import type { Matrice } from '../geom/matrice.ts';
import { distanteLaContur, mascaForma } from './forme.ts';

type Grila = { readonly nx: number; readonly ny: number; readonly celula: number };
/** Matricea reliefului, din grilă pe foaie (pentru bazin, care nu importă geometria direct). */
export type MatriceFoaie = Matrice;
export type PunctFoaie = { readonly x: number; readonly y: number };

/** Estomparea liniară sau radială, cu reperele pe foaie (în mm ai foii). */
export type Estompare =
  | { readonly fel: 'liniara'; readonly a: PunctFoaie; readonly b: PunctFoaie; readonly intoarce: boolean }
  | { readonly fel: 'radiala'; readonly centru: PunctFoaie; readonly plina: number; readonly raza: number; readonly intoarce: boolean };

const finit = (x: number): boolean => Number.isFinite(x);

/** De ce nu se poate face estomparea, sau null. */
export function motivEstompare(o: Estompare): string | null {
  if (o.fel === 'liniara') {
    if (![o.a.x, o.a.y, o.b.x, o.b.y].every(finit)) return 'punctele estompării trebuie să fie numere';
    return o.a.x === o.b.x && o.a.y === o.b.y ? 'cele două puncte ale estompării sunt în același loc' : null;
  }
  if (![o.centru.x, o.centru.y, o.plina, o.raza].every(finit)) return 'centrul și razele estompării trebuie să fie numere';
  return o.plina >= 0 && o.raza > o.plina ? null : 'raza estompării trebuie să fie mai mare decât raza plină, care e cel puțin 0';
}

/** Masca liniară sau radială pe grila `g`, cu matricea `m` (din grilă pe foaie); estomparea, judecată întâi. */
export function mascaEstompare(g: Grila, m: Matrice, o: Estompare): Float32Array {
  const { nx, ny, celula: c } = g, out = new Float32Array(nx * ny);
  const ab = o.fel === 'liniara' ? { x: o.b.x - o.a.x, y: o.b.y - o.a.y } : null, ab2 = ab ? ab.x * ab.x + ab.y * ab.y : 0;
  for (let j = 0; j < ny; j++) {
    const v = (j + 0.5) * c;
    for (let i = 0; i < nx; i++) {
      const u = (i + 0.5) * c, x = m.a * u + m.c * v + m.e, y = m.b * u + m.d * v + m.f;
      let t: number;
      if (o.fel === 'liniara') {
        const p = ((x - o.a.x) * ab!.x + (y - o.a.y) * ab!.y) / ab2;
        t = 1 - (p < 0 ? 0 : p > 1 ? 1 : p);
      } else {
        const dx = x - o.centru.x, dy = y - o.centru.y, d = Math.sqrt(dx * dx + dy * dy);
        t = d <= o.plina ? 1 : d >= o.raza ? 0 : (o.raza - d) / (o.raza - o.plina);
      }
      out[j * nx + i] = o.intoarce ? 1 - t : t;
    }
  }
  return out;
}

/**
 * Masca între contururile `c1` (întreg) și `c2` (șters), în grila reliefului `g` (cu celula pe foaie, ca stratul din formă);
 * sau de ce nu se poate (o regiune fără nicio celulă, două regiuni care se suprapun doar în parte).
 */
export function mascaContururi(g: Grila, c1: readonly Contur[], c2: readonly Contur[], intoarce: boolean):
  | { readonly ok: true; readonly valori: Float32Array }
  | { readonly ok: false; readonly motiv: string } {
  const n = g.nx * g.ny, r1 = mascaForma(g, c1), r2 = mascaForma(g, c2);
  let n1 = 0, n2 = 0, doar1 = 0, doar2 = 0, ambele = 0;
  for (let k = 0; k < n; k++) {
    const a = r1[k] === 1, b = r2[k] === 1;
    if (a) n1++;
    if (b) n2++;
    if (a && b) ambele++;
    else if (a) doar1++;
    else if (b) doar2++;
  }
  if (n1 === 0 || n2 === 0) return { ok: false, motiv: `regiunea ${n1 === 0 ? 'primului' : 'celui de-al doilea'} contur nu cuprinde centrul niciunei celule a reliefului (doar contururile închise fac regiunea)` };
  // Primul în al doilea, al doilea în primul, sau separate; altfel, se suprapun doar în parte.
  const fel = doar1 === 0 ? 'primul-inauntru' : doar2 === 0 ? 'al-doilea-inauntru' : ambele === 0 ? 'separate' : null;
  if (!fel) return { ok: false, motiv: 'contururile estompării se suprapun doar în parte: trebuie să fie unul în celălalt sau separate' };
  const d1 = distanteLaContur(g, c1), d2 = distanteLaContur(g, c2), out = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const a = r1[k] === 1, b = r2[k] === 1;
    let t: number;
    if (fel === 'primul-inauntru') t = a ? 1 : b ? raport(d1[k]!, d2[k]!) : 0;
    else if (fel === 'al-doilea-inauntru') t = b ? 0 : a ? raport(d1[k]!, d2[k]!) : 1;
    else t = a ? 1 : b ? 0 : raport(d1[k]!, d2[k]!);
    out[k] = intoarce ? 1 - t : t;
  }
  return { ok: true, valori: out };
}

/** d₂ / (d₁ + d₂): 1 pe primul contur, 0 pe al doilea; o celulă chiar pe amândouă, la jumătate. */
function raport(d1: number, d2: number): number {
  const s = d1 + d2;
  return s > 0 ? d2 / s : 0.5;
}
