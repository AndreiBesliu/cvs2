/**
 * Analiza reliefului (ADR 0325 §6, felia 19.1↑i-1), pură: cele două hărți arătate pe planșă în locul umbririi și numerele.
 *
 * - **Harta înălțimilor:** culoarea după Z, de la cel mai jos la cel mai înalt punct al compusului (paleta `OPRIRI_INALTIMI`),
 *   înmulțită cu lumina umbririi (`lumina`), ca forma să se vadă și în culori. Golul rămâne transparent; un relief plat ia
 *   culoarea de jos a scării.
 * - **Harta pantelor:** unghiul pantei fiecărei celule față de orizontală, din gradientul centrat, pe suprafața care se taie:
 *   golul e planul zero (ADR 0311 §7), deci o celulă de lângă un gol are peretele ei; în afara grilei, diferența pe o parte (ca
 *   la umbrire: marginea reliefului e a finisării, ADR 0310 §6). Culoarea după unghi / 90° (`OPRIRI_PANTE`), fără lumină, ca
 *   să se citească; cu un prag, ce trece strict de el e roșu (`CULOARE_PESTE`). Redusă pentru desen, fiecare bloc ia panta cea
 *   mai mare a celulelor lui, ca un perete îngust să nu se piardă în medie.
 * - **Pragul frezei:** V-ul de unghi α urmează pantele până la 90° − α / 2; bila, toroidala și freza plată merg pe orice pantă
 *   (fără prag), iar profilul nu e o freză a finisării.
 * - **Numerele:** Z-ul cel mai jos și cel mai înalt, panta cea mai mare, aria plină și aria peste prag. Compusul pornește de la
 *   planul zero, deci n-are goluri: aria plină e a celulelor acoperite de cel puțin un strat vizibil (amprenta reliefului, dată de
 *   apelant); fără ea, a celulelor negoale.
 *
 * Doar + − × ÷ și √ (unghiul prin `atanGrade`, pragul prin `tanGrade`), deci aceleași hărți în browser și în Node.
 */
import type { FormaSculaDoc } from '../model/document.ts';
import { atanGrade, tanGrade } from './forme.ts';
import { lumina, panta, type Umbrit } from './umbrire.ts';

/** O culoare, componentele în [0, 1]. */
export type Rgb = readonly [number, number, number];

/** Harta înălțimilor, de jos în sus: albastru, verde-albăstrui, verde, galben, roșu-portocaliu. */
export const OPRIRI_INALTIMI: readonly Rgb[] = [
  [0.16, 0.25, 0.55], [0.12, 0.52, 0.62], [0.38, 0.70, 0.33], [0.92, 0.80, 0.30], [0.84, 0.36, 0.22],
];
/** Harta pantelor, de la 0° (aproape alb) la 90° (albastru închis). */
export const OPRIRI_PANTE: readonly Rgb[] = [[0.93, 0.95, 0.88], [0.72, 0.86, 0.60], [0.33, 0.63, 0.56], [0.16, 0.30, 0.50]];
/** Ce trece de pragul frezei: roșu. */
export const CULOARE_PESTE: Rgb = [0.88, 0.12, 0.30];

/** Culoarea paletei la t ∈ [0, 1] (tăiat la capete), liniar între opririle vecine. */
export function culoarePaleta(p: readonly Rgb[], t: number): Rgb {
  const m = p.length - 1;
  if (t <= 0) return p[0]!;
  if (t >= 1) return p[m]!;
  const x = t * m, k = Math.min(m - 1, Math.floor(x)), f = x - k, a = p[k]!, b = p[k + 1]!;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Panta cea mai mare pe care o urmează freza finisării, în grade, sau null dacă o urmează pe oricare (sau nu e o freză V). */
export function pragDinFreza(forma: FormaSculaDoc | undefined): number | null {
  return forma?.tip === 'v' ? 90 - forma.unghi / 2 : null;
}

/** Un prag scris e bun: un număr strict între 0° și 90°. */
export function pragBun(prag: number): boolean {
  return Number.isFinite(prag) && prag > 0 && prag < 90;
}

/**
 * Mărimea gradientului celulei pline (i, j) pe suprafața care se taie (golul = planul zero; în afara grilei, lipsă).
 * Cu `at` dat de apelant (aceeași funcție pentru toată grila).
 */
function gradient(at: (i: number, j: number) => number, z: number, i: number, j: number, celula: number): number {
  const dx = panta(at(i - 1, j), z, at(i + 1, j), celula), dy = panta(at(i, j - 1), z, at(i, j + 1), celula);
  return Math.sqrt(dx * dx + dy * dy);
}

/** Valoarea celulei pentru panta tăiată: NaN în afara grilei, 0 pe un gol. */
function citireTaiata(valori: ArrayLike<number>, nx: number, ny: number): (i: number, j: number) => number {
  return (i, j) => {
    if (i < 0 || j < 0 || i >= nx || j >= ny) return NaN;
    const v = valori[j * nx + i] ?? NaN;
    return Number.isNaN(v) ? 0 : v;
  };
}

/** Numerele analizei. `z` null: toate celulele goale. `pantaMaxima` în grade; ariile în mm². */
export type NumereAnaliza = {
  readonly z: { readonly min: number; readonly max: number } | null;
  readonly pantaMaxima: number;
  readonly ariaPlina: number;
  /** Aria celulelor pline cu panta strict peste prag (0 fără prag). */
  readonly peste: number;
};

/**
 * Numerele compusului întreg (nx × ny, celula în mm), cu pragul în grade (bun) sau fără. `acoperire` (1: acoperită de un strat
 * vizibil), dacă e dată, dă aria plină; altfel, celulele negoale.
 */
export function numereAnaliza(valori: ArrayLike<number>, nx: number, ny: number, celula: number, prag: number | null, acoperire?: ArrayLike<number>): NumereAnaliza {
  const at = citireTaiata(valori, nx, ny), tp = prag === null ? Infinity : tanGrade(prag);
  let min = Infinity, max = -Infinity, gmax = 0, pline = 0, negoale = 0, peste = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const z = valori[j * nx + i] ?? NaN;
      if (acoperire && acoperire[j * nx + i] === 1) pline++;
      if (Number.isNaN(z)) continue;
      negoale++;
      if (z < min) min = z;
      if (z > max) max = z;
      const g = gradient(at, z, i, j, celula);
      if (g > gmax) gmax = g;
      if (g > tp) peste++;
    }
  }
  const a = celula * celula;
  return { z: negoale === 0 ? null : { min, max }, pantaMaxima: atanGrade(gmax), ariaPlina: (acoperire ? pline : negoale) * a, peste: peste * a };
}

const octet = (x: number): number => Math.round(255 * x);

/**
 * Harta înălțimilor pe grila (deja redusă) nx × ny, cu celula ei în mm și intervalul Z al compusului întreg; rândul de sus =
 * j cel mai mare, golul transparent (ca imaginea umbrită).
 */
export function hartaInaltimi(valori: ArrayLike<number>, nx: number, ny: number, celula: number, z: { readonly min: number; readonly max: number } | null): Umbrit {
  const rgba = new Uint8ClampedArray(nx * ny * 4), lo = z?.min ?? 0, d = z ? z.max - z.min : 0;
  const v = (i: number, j: number): number => (i < 0 || j < 0 || i >= nx || j >= ny ? NaN : valori[j * nx + i] ?? NaN);
  for (let j = 0; j < ny; j++) {
    const rand = ny - 1 - j;
    for (let i = 0; i < nx; i++) {
      const h = v(i, j);
      if (Number.isNaN(h)) continue;
      const l = lumina(panta(v(i - 1, j), h, v(i + 1, j), celula), panta(v(i, j - 1), h, v(i, j + 1), celula));
      const c = culoarePaleta(OPRIRI_INALTIMI, d > 0 ? (h - lo) / d : 0), p = 4 * (rand * nx + i);
      rgba[p] = octet(c[0] * l);
      rgba[p + 1] = octet(c[1] * l);
      rgba[p + 2] = octet(c[2] * l);
      rgba[p + 3] = 255;
    }
  }
  return { latime: nx, inaltime: ny, rgba };
}

/**
 * Harta pantelor compusului întreg nx × ny (celula în mm), redusă cu factorul întreg k: fiecare bloc k × k (marginea, bloc
 * parțial) ia panta cea mai mare a celulelor lui pline; un bloc gol rămâne transparent. Cu prag (grade, bun), ce trece strict
 * de el e `CULOARE_PESTE`.
 */
export function hartaPante(valori: ArrayLike<number>, nx: number, ny: number, celula: number, k: number, prag: number | null): Umbrit {
  const mx = Math.ceil(nx / k), my = Math.ceil(ny / k), bloc = new Float64Array(mx * my).fill(-1);
  const at = citireTaiata(valori, nx, ny);
  for (let j = 0; j < ny; j++) {
    const bj = Math.floor(j / k) * mx;
    for (let i = 0; i < nx; i++) {
      const z = valori[j * nx + i] ?? NaN;
      if (Number.isNaN(z)) continue;
      const g = gradient(at, z, i, j, celula), b = bj + Math.floor(i / k);
      if (g > bloc[b]!) bloc[b] = g;
    }
  }
  const rgba = new Uint8ClampedArray(mx * my * 4), tp = prag === null ? Infinity : tanGrade(prag);
  for (let bj = 0; bj < my; bj++) {
    const rand = my - 1 - bj;
    for (let bi = 0; bi < mx; bi++) {
      const g = bloc[bj * mx + bi]!;
      if (g < 0) continue;
      const c = g > tp ? CULOARE_PESTE : culoarePaleta(OPRIRI_PANTE, atanGrade(g) / 90), p = 4 * (rand * mx + bi);
      rgba[p] = octet(c[0]);
      rgba[p + 1] = octet(c[1]);
      rgba[p + 2] = octet(c[2]);
      rgba[p + 3] = 255;
    }
  }
  return { latime: mx, inaltime: my, rgba };
}
