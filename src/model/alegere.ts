import { arieCuSemn } from '../geom/contur.ts';
import { distantaLaContur, inRegiune } from '../geom/distanta.ts';
import type { Document } from './document.ts';
import { chenarElement, cutieElement } from './forme.ts';
import { elementeFoaie } from './lume.ts';

/**
 * Forma de sub un punct (alegerea cu clicul, ADR 0059 §5): o folosesc bucata alegerii (`src/ui/actiuniAlegere.ts`, adusă
 * la cerere pentru clicul pânzei) și modulul editării (dreptunghiul de selecție hotărăște la apăsare dacă apăsarea e pe
 * gol). Stă separat, ca editarea să nu depindă de bucata alegerii: dacă ea nu vine, clicul spune că n-a putut, dar
 * editarea merge mai departe.
 */

/**
 * Instanța de sub un punct al documentului (ADR 0074 §1), pe foaia `indexFoaie` (foaia activă a ferestrei, ADR 0210 §1). Întâi
 * conturul: cel mai apropiat dintre cele la cel mult `toleranta` mm (la egalitate, cel de deasupra). Altfel, interiorul: dintre
 * formele închise care cuprind punctul (regula evenodd), cea mai mică, ca o formă dinăuntrul alteia să rămână de ales cu un
 * clic (testul owner-ului: după un offset spre exterior, conturul nou, deasupra, prindea orice clic dinăuntru). Sau null.
 * `doarContur`: doar conturul (o imagine desfăcută de sub desen, ADR 0272, se apucă și dinăuntrul formelor, nu și de pe
 * liniile lor). `sari`: instanțele care nu se aleg (straturile ascunse sau blocate doar pe ecran, felia 28.2↑-14); clicul
 * trece prin ele, la ce e dedesubt.
 */
export function instantaLa(
  doc: Document, x: number, y: number, toleranta: number, indexFoaie = 0, doarContur = false, sari?: ReadonlySet<string>,
): string | null {
  const lume = elementeFoaie(doc, indexFoaie);
  let peContur: { readonly id: string; readonly d: number } | null = null;
  let inauntru: { readonly id: string; readonly arie: number } | null = null;
  for (let i = lume.length - 1; i >= 0; i--) {
    const e = lume[i];
    if (!e || sari?.has(e.instanta)) continue;
    // Cutia, lărgită cu toleranța, o margine de jos a distanței: elementele departe de clic nu se mai măsoară.
    const k = cutieElement(e);
    if (x < k.minX - toleranta || x > k.maxX + toleranta || y < k.minY - toleranta || y > k.maxY + toleranta) continue;
    // Relieful (ADR 0310) se alege ca o suprafață: chenarul grilei lui.
    const c = chenarElement(e);
    const d = distantaLaContur({ x, y }, c);
    if (d <= toleranta) {
      if (!peContur || d < peContur.d) peContur = { id: e.instanta, d };
    } else if (!doarContur && !peContur && c.inchis && inRegiune({ x, y }, [c])) {
      const arie = Math.abs(arieCuSemn(c));
      if (!inauntru || arie < inauntru.arie) inauntru = { id: e.instanta, arie };
    }
  }
  return peContur?.id ?? inauntru?.id ?? null;
}
