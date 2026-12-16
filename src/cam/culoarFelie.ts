/**
 * Culoarul unei urechi a feliei (ADR 0394, întrebarea 7, a; felia 21.C↑h). Degroșarea și finisarea feliei nu coboară sub vârful
 * urechii pe un disc în jurul ei și pe un culoar spre afară, ca lemnul urechii să ajungă la foaia întreagă, nu să stea pe o
 * insulă de piele. Culoarul se oprește înainte ca discul lui să intre în altă insulă a feliei sau, după ce a ieșit din insula
 * urechii, înapoi în ea (un contur concav): acolo felia se taie ca fără urechi, iar în insula urechii rămâne doar umărul
 * discului de la ureche. Dintr-o fantă a insulei urechii mai îngustă decât 2 · (raza + banda) + pas, culoarul nu iese: se
 * oprește lângă mijlocul ei (feliile 21.C↑h-2, 21.C↑h-4).
 */
import type { Contur } from '../geom/conturBaza.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import { distantaLaContur, inRegiune } from '../geom/distanta.ts';

type Punct = { readonly x: number; readonly y: number };

const distantaLaCutie = (p: Punct, k: Cutie): number =>
  Math.hypot(Math.max(k.minX - p.x, 0, p.x - k.maxX), Math.max(k.minY - p.y, 0, p.y - k.maxY));

/**
 * Cât merge culoarul (mm), de la centrul `c` al urechii, în direcția unitară `u`, cel mult `L`, pe pași de `pas`, cât discul de
 * rază `raza` din capătul lui stă la cel puțin raza + `banda` + pas / 2 de celelalte insule (`altele`: contururile lor exterioare și
 * golurile lor, citite par-impar, deci o insulă poate înconjura urechea) și, după ce a ieșit din insula urechii (`proprie`,
 * conturul ei exterior, plin), și de ea. Distanța la o regiune e 1-lipschitziană, deci între doi pași discul nu se apropie cu
 * mai mult de pas / 2: niciun disc al culoarului nu intră într-o insulă. O insulă mai aproape de ureche decât raza oprește
 * culoarul la 0 (rămâne discul urechii). Dincolo de cutia tuturor contururilor, lărgită cu raza, nu mai e nimic de ocolit:
 * lungimea e L. `banda` e cât ține degroșarea sau finisarea freza sus în jurul discului (raza celei mai mari freze de relief a
 * feliei): fără ea, freza ar rămâne sus pe marginea celeilalte insule, peste model (recenzia reparațiilor lotului, 15.12: 0,52 mm
 * de lemn pe o fâșie de ~1,7 mm, la bila Ø6). Pragul ei ține și de insula urechii. Înainte să iasă din
 * insula urechii, culoarul se oprește când distanța discului la ea scade cu mai mult de un pas sub cea mai mare de până atunci
 * sau sub cea de la ureche (o fantă mai îngustă decât 2 · (raza + banda) + pas, din care discul nu iese): pe tot culoarul
 * dinaintea ieșirii, discul nu intră în insula urechii mai adânc decât discul urechii. Între brațe paralele distanța rămâne
 * aceeași, deci culoarul iese pe gura fantei.
 *
 * Pe un gol (`dinauntru`, ADR 0394, întrebarea 8, b; felia 21.C↑l), insula urechii e tot ce e în afara conturului `proprie`
 * (golul): culoarul pleacă de pe peretele golului spre interiorul lui și se oprește înainte ca discul să ajungă la peretele opus
 * sau la o insulă din gol (`altele`); dacă c nu e în gol, 0.
 */
export function lungimeCuloar(
  c: Punct, u: Punct, raza: number, proprie: Contur, altele: readonly Contur[], L: number,
  o: { readonly banda?: number; readonly pas?: number; readonly dinauntru?: boolean } = {},
): number {
  const pas = o.pas ?? 0.25, prag = raza + (o.banda ?? 0) + pas / 2, cp = cutieContur(proprie), ca = altele.map(cutieContur);
  let aX0 = Infinity, aY0 = Infinity, aX1 = -Infinity, aY1 = -Infinity;
  for (const k of ca) { aX0 = Math.min(aX0, k.minX); aY0 = Math.min(aY0, k.minY); aX1 = Math.max(aX1, k.maxX); aY1 = Math.max(aY1, k.maxY); }
  const cutieAltele: Cutie = { minX: aX0, minY: aY0, maxX: aX1, maxY: aY1 };
  const minX = Math.min(cp.minX, aX0), minY = Math.min(cp.minY, aY0), maxX = Math.max(cp.maxX, aX1), maxY = Math.max(cp.maxY, aY1);
  // Insula urechii: dinăuntrul conturului ei; la un gol (`dinauntru`, felia 21.C↑l), tot ce e în afara lui, deci culoarul
  // merge prin gol și se oprește înaintea peretelui opus.
  const laProprie = (p: Punct): number => {
    if (o.dinauntru) return inRegiune(p, [proprie]) ? distantaLaContur(p, proprie) : 0;
    if (distantaLaCutie(p, cp) >= prag) return Infinity;
    return inRegiune(p, [proprie]) ? 0 : distantaLaContur(p, proprie);
  };
  const laAltele = (p: Punct): number => {
    if (altele.length === 0 || distantaLaCutie(p, cutieAltele) >= prag) return Infinity;
    if (inRegiune(p, altele)) return 0;
    let d = Infinity;
    for (const [j, k] of ca.entries()) if (distantaLaCutie(p, k) < prag) d = Math.min(d, distantaLaContur(p, altele[j]!));
    return d;
  };
  if (o.dinauntru && !inRegiune(c, [proprie])) return 0;
  let iesit = false, d0 = Infinity, dMax = -Infinity;
  for (let t = 0; ; t += pas) {
    const l = Math.min(t, L), p = { x: c.x + u.x * l, y: c.y + u.y * l };
    if (laAltele(p) < prag || (iesit && laProprie(p) < prag)) return Math.max(0, l - pas);
    if (!iesit) {
      // Înainte de ieșire, discul nu se apropie de insula urechii: într-o fantă mai îngustă decât 2 · (raza + banda) + pas,
      // discul nu iese niciodată, iar fără oprire culoarul ar trece prin brațul opus (recenzia lotului, 15.12). O apropiere sub
      // un pas e zgomotul contururilor (marching squares: brațe aproape paralele), nu o fantă; sub distanța de la ureche, oprire.
      const d = laProprie(p);
      if (t === 0) d0 = d;
      if (d >= prag) iesit = true;
      else if (d < Math.max(d0, dMax - pas)) return Math.max(0, l - pas);
      else dMax = Math.max(dMax, d);
    }
    if (l >= L) return L;
    if (iesit && (p.x < minX - prag || p.x > maxX + prag || p.y < minY - prag || p.y > maxY + prag)) return L;
  }
}
