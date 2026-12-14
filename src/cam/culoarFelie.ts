/**
 * Culoarul unei urechi a feliei (ADR 0394, întrebarea 7, a; felia 21.C↑h). Degroșarea și finisarea feliei nu coboară sub vârful
 * urechii pe un disc în jurul ei și pe un culoar spre afară, ca lemnul urechii să ajungă la foaia întreagă, nu să stea pe o
 * insulă de piele. Culoarul se oprește înainte ca discul lui să intre în altă insulă a feliei (alt contur exterior al ei) sau,
 * după ce a ieșit din insula urechii, înapoi în ea (un contur concav): acolo felia se taie ca fără urechi, iar în insula
 * urechii rămâne doar umărul discului de la ureche.
 */
import type { Contur } from '../geom/conturBaza.ts';
import { cutieContur } from '../geom/cutie.ts';
import { distantaLaContur, inRegiune } from '../geom/distanta.ts';

type Punct = { readonly x: number; readonly y: number };

/**
 * Cât merge culoarul (mm), de la centrul `c` al urechii, în direcția unitară `u`, cel mult `L`: pe pași de `pas`, cât discul de
 * rază `raza` din capătul lui stă la cel puțin raza + pas / 2 de fiecare insulă (`insule`, contururi închise, fiecare o regiune
 * plină), afară de insula urechii (`proprie`) cât discul n-a ieșit încă din ea. Distanța la o regiune e 1-lipschitziană, deci
 * între doi pași discul nu se apropie cu mai mult de pas / 2: niciun disc al culoarului nu intră într-o insulă. O insulă mai
 * aproape de ureche decât raza oprește culoarul la 0 (rămâne discul urechii). Dincolo de cutia tuturor insulelor, lărgită cu
 * raza, nu mai e nimic de ocolit: lungimea e L.
 */
export function lungimeCuloar(c: Punct, u: Punct, raza: number, insule: readonly Contur[], proprie: number, L: number, pas = 0.25): number {
  const cutii = insule.map(cutieContur), prag = raza + pas / 2;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const k of cutii) { minX = Math.min(minX, k.minX); minY = Math.min(minY, k.minY); maxX = Math.max(maxX, k.maxX); maxY = Math.max(maxY, k.maxY); }
  const distanta = (p: Punct, j: number): number => {
    const k = cutii[j]!;
    const dx = Math.max(k.minX - p.x, 0, p.x - k.maxX), dy = Math.max(k.minY - p.y, 0, p.y - k.maxY);
    if (Math.hypot(dx, dy) >= prag) return Infinity;
    return inRegiune(p, [insule[j]!]) ? 0 : distantaLaContur(p, insule[j]!);
  };
  let iesit = false;
  for (let t = 0; ; t += pas) {
    const l = Math.min(t, L), p = { x: c.x + u.x * l, y: c.y + u.y * l };
    for (const [j] of insule.entries()) {
      if (j === proprie && !iesit) continue;
      if (distanta(p, j) < prag) return Math.max(0, l - pas);
    }
    if (!iesit && distanta(p, proprie) >= prag) iesit = true;
    if (l >= L) return L;
    if (iesit && (p.x < minX - prag || p.x > maxX + prag || p.y < minY - prag || p.y > maxY + prag)) return L;
  }
}
