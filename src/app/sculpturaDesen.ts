/**
 * Tușa văzută (ADR 0381 §4), pură: compusul straturilor vizibile, cu stratul sculptat citit din tușa în lucru, și umbrirea lui
 * doar pe blocurile atinse, cu aceeași reducere (`factorReducere`) și aceeași lumină ca desenul reliefului de pe planșă (media
 * blocului, apoi `panta` și `lumina` din `src/relief/umbrire.ts`). Așa, peticul pus peste relief e chiar desenul pe care îl va
 * face workerul după tușă, pe blocurile acelea; restul imaginii nu se atinge.
 */
import type { ModRelief } from '../model/document.ts';
import { zFelie, type FereastraFelie } from '../model/fereastraFelie.ts';
import { LATURA_DALA } from '../relief/grila.ts';
import type { Cutie } from '../relief/sculptura.ts';
import { factorReducere, lumina, panta } from '../relief/umbrire.ts';

/** Un strat vizibil, citit dală cu dală (valorile cuantizate, golul NaN). */
export type StratVazut = { readonly mod: ModRelief; readonly dala: (k: number) => Float32Array };

/**
 * Ce compune peticul: grila, straturile vizibile de jos în sus și indicele stratului sculptat printre ele (−1: ascuns, deci
 * tușa nu se vede), cu valorile lui de acum (`valoare`, din tușă).
 */
export type Compus = {
  readonly nx: number; readonly ny: number; readonly celula: number;
  readonly straturi: readonly StratVazut[];
  readonly tinta: number;
  readonly valoare: (i: number, j: number) => number;
  /** Felia reliefului (ADR 0394 §4): desenul de pe planșă e al ferestrei ei z′, deci și peticul. */
  readonly felie?: FereastraFelie;
};

/** Un petic al imaginii reduse: colțul (stânga-sus, în pixeli ai imaginii), mărimea și pixelii RGBA, rând cu rând de sus. */
export type Petic = { readonly x: number; readonly y: number; readonly latime: number; readonly inaltime: number; readonly rgba: Uint8ClampedArray<ArrayBuffer> };

/**
 * Compusul celulei (i, j), ca `compune` (ADR 0311 §7): de la 0, straturile pe celulele lor negoale, fiecare pas în Float32; pe o
 * felie, z′ al ferestrei ei, ca desenul.
 */
export function compusCelula(c: Compus, i: number, j: number): number {
  const L = LATURA_DALA, t = Math.floor(j / L) * Math.ceil(c.nx / L) + Math.floor(i / L), q = (j % L) * L + (i % L);
  let r = 0;
  for (let s = 0; s < c.straturi.length; s++) {
    const st = c.straturi[s]!, x = s === c.tinta ? c.valoare(i, j) : st.dala(t)[q] ?? NaN;
    if (x !== x) continue;
    switch (st.mod) {
      case 'aduna': r = Math.fround(r + x); break;
      case 'scade': r = Math.fround(r - x); break;
      case 'inalt': if (x > r) r = x; break;
      case 'jos': if (x < r) r = x; break;
      case 'inlocuieste': r = x; break;
      case 'inmulteste': r = Math.fround(r * x); break;
    }
  }
  return c.felie ? Math.fround(zFelie(r, c.felie)) : r;
}

/**
 * Peticul imaginii reduse care acoperă celulele din cutia `b` (și blocurile vecine, a căror pantă se schimbă odată cu ele):
 * media fiecărui bloc k × k pe celulele lui din grilă, umbrită cu panta dintre blocuri, la scara reală (celula · k).
 */
export function petic(c: Compus, b: Cutie): Petic {
  const k = factorReducere(c.nx, c.ny), mx = Math.ceil(c.nx / k), my = Math.ceil(c.ny / k);
  const bi0 = Math.max(0, Math.floor(b.i0 / k) - 1), bi1 = Math.min(mx - 1, Math.floor(b.i1 / k) + 1);
  const bj0 = Math.max(0, Math.floor(b.j0 / k) - 1), bj1 = Math.min(my - 1, Math.floor(b.j1 / k) + 1);
  // Mediile pe blocurile peticului și pe un rând de blocuri în jur (pantele marginii).
  const ei0 = Math.max(0, bi0 - 1), ei1 = Math.min(mx - 1, bi1 + 1), ej0 = Math.max(0, bj0 - 1), ej1 = Math.min(my - 1, bj1 + 1);
  const W = ei1 - ei0 + 1, medii = new Float32Array(W * (ej1 - ej0 + 1));
  for (let bj = ej0; bj <= ej1; bj++) {
    for (let bi = ei0; bi <= ei1; bi++) {
      let s = 0, n = 0;
      for (let j = bj * k; j < Math.min(c.ny, bj * k + k); j++) {
        for (let i = bi * k; i < Math.min(c.nx, bi * k + k); i++) {
          const v = compusCelula(c, i, j);
          if (v === v) { s += v; n++; }
        }
      }
      medii[(bj - ej0) * W + (bi - ei0)] = n === 0 ? NaN : s / n;
    }
  }
  const v = (bi: number, bj: number): number => (bi < ei0 || bj < ej0 || bi > ei1 || bj > ej1 ? NaN : medii[(bj - ej0) * W + (bi - ei0)] ?? NaN);
  const latime = bi1 - bi0 + 1, inaltime = bj1 - bj0 + 1, rgba = new Uint8ClampedArray(latime * inaltime * 4), cel = c.celula * k;
  for (let bj = bj0; bj <= bj1; bj++) {
    const rand = bj1 - bj;
    for (let bi = bi0; bi <= bi1; bi++) {
      const z = v(bi, bj);
      if (z !== z) continue;
      const g = Math.round(255 * lumina(panta(v(bi - 1, bj), z, v(bi + 1, bj), cel), panta(v(bi, bj - 1), z, v(bi, bj + 1), cel)));
      const p = 4 * (rand * latime + (bi - bi0));
      rgba[p] = g; rgba[p + 1] = g; rgba[p + 2] = g; rgba[p + 3] = 255;
    }
  }
  return { x: bi0, y: my - 1 - bj1, latime, inaltime, rgba };
}

/** Mărimea imaginii reduse a reliefului (ca desenul de pe planșă). */
export function marimeImagine(nx: number, ny: number): { readonly latime: number; readonly inaltime: number; readonly k: number } {
  const k = factorReducere(nx, ny);
  return { latime: Math.ceil(nx / k), inaltime: Math.ceil(ny / k), k };
}
