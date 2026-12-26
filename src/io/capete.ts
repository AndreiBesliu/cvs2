/**
 * Gruparea capetelor care se ating, comună legărilor de la import (DXF, ADR 0101 §7; SVG și PDF, ADR 0182 §7): două capete
 * la cel mult `tol` unul de altul stau în același grup (închis tranzitiv), numai cu capete de aceeași cheie (stratul).
 *
 * Felia 3.Bx: un fișier cu zeci de mii de capete în același punct (o rozetă) compara fiecare capăt cu toate cele dinainte,
 * deci pătratic. Capetele se țin pe celule de `tol`, iar în fiecare celulă pe bucăți de `tol / 2`: două capete ale unei bucăți
 * sunt la cel mult 0,71 · tol, deci sigur în același grup. O bucată deja în grupul capătului nou, sau cu cutia la peste `tol`
 * de el, se sare întreagă; în rest se caută până la primul capăt destul de aproape. Grupurile ies exact ca la comparația
 * tuturor perechilor.
 *
 * Tot rămân aranjamente care cer aproape toate perechile (două grămezi de capete cu cutiile aproape, dar niciunul aproape de
 * altul), deci distanțele judecate au un buget (felia 3.Bx-2: un DXF de 3 MB ținea 19 s): peste el, `null`, iar apelantul
 * lasă capetele nelegate și o spune.
 */
import type { Punct } from '../geom/contur.ts';

/** Distanțele judecate: o bază, plus câteva pe capăt (un desen obișnuit cere sub două pe capăt). */
export const BUGET_CAPETE = { baza: 1_000_000, peCapat: 40 } as const;

/** Ce mai e de judecat. E al unui fișier întreg: cine grupează în mai multe rânduri (DXF, pe straturi) dă același. */
export type BugetCapete = { ramase: number };

export const bugetCapete = (n: number): BugetCapete => ({ ramase: BUGET_CAPETE.baza + BUGET_CAPETE.peCapat * n });

/** Capetele unei bucăți și cutia lor: un capăt departe de cutie n-are ce găsi în ea. */
type Bucata = { readonly fx: number; readonly fy: number; readonly membri: number[]; minX: number; minY: number; maxX: number; maxY: number };

export function grupeazaCapete(
  n: number, capat: (j: number) => Punct, tol: number, cheie: (j: number) => string, buget: BugetCapete = bugetCapete(n),
): number[][] | null {
  const tata = Array.from({ length: n }, (_, i) => i);
  const radacina = (i: number): number => {
    let r = i;
    while (tata[r] !== r) r = tata[r] as number;
    while (tata[i] !== r) { const u = tata[i] as number; tata[i] = r; i = u; }
    return r;
  };
  const celule = new Map<string, Bucata[]>();
  for (let j = 0; j < n; j++) {
    const p = capat(j);
    const k = cheie(j);
    const cx = Math.floor(p.x / tol), cy = Math.floor(p.y / tol);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const b of celule.get(`${k}\n${cx + dx},${cy + dy}`) ?? []) {
          if (radacina(b.membri[0] as number) === radacina(j)) continue;
          if (Math.hypot(Math.max(b.minX - p.x, 0, p.x - b.maxX), Math.max(b.minY - p.y, 0, p.y - b.maxY)) > tol) continue;
          for (const l of b.membri) {
            if (--buget.ramase < 0) return null;
            const q = capat(l);
            if (Math.hypot(p.x - q.x, p.y - q.y) <= tol) {
              tata[radacina(j)] = radacina(l);
              break;
            }
          }
        }
      }
    }
    const fx = Math.floor((2 * p.x) / tol), fy = Math.floor((2 * p.y) / tol);
    const c = `${k}\n${cx},${cy}`;
    let bucati = celule.get(c);
    if (!bucati) celule.set(c, (bucati = []));
    const b = bucati.find((x) => x.fx === fx && x.fy === fy);
    if (b) {
      b.membri.push(j);
      b.minX = Math.min(b.minX, p.x); b.maxX = Math.max(b.maxX, p.x);
      b.minY = Math.min(b.minY, p.y); b.maxY = Math.max(b.maxY, p.y);
    } else bucati.push({ fx, fy, membri: [j], minX: p.x, minY: p.y, maxX: p.x, maxY: p.y });
  }
  const grupuri = new Map<number, number[]>();
  for (let j = 0; j < n; j++) {
    const r = radacina(j);
    const m = grupuri.get(r);
    if (m) m.push(j);
    else grupuri.set(r, [j]);
  }
  return [...grupuri.values()];
}
