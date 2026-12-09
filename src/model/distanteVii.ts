/**
 * Distanțele vii (ADR 0331 §2, felia 10.4↑s), pure: cât se trage o formă, cel mult patru linii de la cutia ei. Nimic nu
 * intră în document.
 *
 * - **Până la marginea foii,** în stânga și jos (unde stă originea): de la latura cutiei la x = 0, pe mijlocul ei vertical, și
 *   la y = 0, pe mijlocul ei orizontal; doar cât cutia e pe foaie de partea aceea (distanța pozitivă).
 * - **Până la cel mai apropiat vecin,** pe X și pe Y: o cutie care se suprapune cu a formei pe cealaltă axă, la cel mult
 *   `prag` mm (pragul din Setări, în pixeli, împărțit la scara vederii). Linia stă la mijlocul suprapunerii.
 *
 * O distanță zero (formele se ating, ori forma stă chiar pe margine) nu se arată.
 */
export type Cutie = { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number };
type P = { readonly x: number; readonly y: number };

export type DistantaVie = {
  /** Axa pe care se măsoară: `x` (linie orizontală) sau `y` (linie verticală). */
  readonly axa: 'x' | 'y';
  readonly fel: 'foaie' | 'vecin';
  readonly a: P;
  readonly b: P;
  /** Lungimea, în mm (a ≤ b pe axă). */
  readonly valoare: number;
};

/** Sub atât (mm), o distanță e zero. */
const ZERO = 1e-9;

export function distanteVii(c: Cutie, alte: readonly Cutie[], prag: number): DistantaVie[] {
  const r: DistantaVie[] = [];
  const mx = (c.minX + c.maxX) / 2, my = (c.minY + c.maxY) / 2;
  if (c.minX > ZERO) r.push({ axa: 'x', fel: 'foaie', a: { x: 0, y: my }, b: { x: c.minX, y: my }, valoare: c.minX });
  if (c.minY > ZERO) r.push({ axa: 'y', fel: 'foaie', a: { x: mx, y: 0 }, b: { x: mx, y: c.minY }, valoare: c.minY });

  // Pe X: cutiile care se suprapun pe Y, la stânga sau la dreapta; cea mai apropiată, până la prag.
  let peX: DistantaVie | null = null;
  let peY: DistantaVie | null = null;
  for (const o of alte) {
    const jos = Math.max(c.minY, o.minY), sus = Math.min(c.maxY, o.maxY);
    if (sus - jos > ZERO) {
      const y = (jos + sus) / 2;
      const dreapta = o.minX - c.maxX, stanga = c.minX - o.maxX;
      if (dreapta > ZERO && dreapta <= prag && (!peX || dreapta < peX.valoare)) {
        peX = { axa: 'x', fel: 'vecin', a: { x: c.maxX, y }, b: { x: o.minX, y }, valoare: dreapta };
      }
      if (stanga > ZERO && stanga <= prag && (!peX || stanga < peX.valoare)) {
        peX = { axa: 'x', fel: 'vecin', a: { x: o.maxX, y }, b: { x: c.minX, y }, valoare: stanga };
      }
    }
    const st = Math.max(c.minX, o.minX), dr = Math.min(c.maxX, o.maxX);
    if (dr - st > ZERO) {
      const x = (st + dr) / 2;
      const sus2 = o.minY - c.maxY, jos2 = c.minY - o.maxY;
      if (sus2 > ZERO && sus2 <= prag && (!peY || sus2 < peY.valoare)) {
        peY = { axa: 'y', fel: 'vecin', a: { x, y: c.maxY }, b: { x, y: o.minY }, valoare: sus2 };
      }
      if (jos2 > ZERO && jos2 <= prag && (!peY || jos2 < peY.valoare)) {
        peY = { axa: 'y', fel: 'vecin', a: { x, y: o.maxY }, b: { x, y: c.minY }, valoare: jos2 };
      }
    }
  }
  if (peX) r.push(peX);
  if (peY) r.push(peY);
  return r;
}

/** Cutia mutată cu (dx, dy). */
export const cutieMutata = (c: Cutie, dx: number, dy: number): Cutie => ({ minX: c.minX + dx, minY: c.minY + dy, maxX: c.maxX + dx, maxY: c.maxY + dy });
