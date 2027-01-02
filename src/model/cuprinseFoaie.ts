/**
 * Ce stă în interiorul fiecărui rând al ferestrei exportului pe o foaie (ADR 0133 §3; felia 28.9↑g-6): pe toate instanțele
 * pieselor date de pe foaie, nu doar pe prima. O piesă pusă de două ori pe foaie (o placă și copia ei) e tăiată de două ori:
 * exteriorul ei, tăiat înaintea unei operații dintr-o copie, o desprinde la fel ca din prima. Rândurile cuprinse sunt ale
 * operațiilor (cheia `<piesă>/<operație>`), deci și ale pieselor comune, puse întâi pe o foaie de dinainte.
 */
import { cutieContur } from '../geom/cutie.ts';
import type { Document, Operatie } from './document.ts';
import { operatieCuRand, operatieCuRandRelief } from './formaFrezei.ts';
import { chenarElement, conturElement, esteContur } from './forme.ts';
import type { ElementLume } from './lume.ts';
import { cuprinse, type FormeRand } from './ordine.ts';

/**
 * Cuprinderile rândurilor pieselor `piese` de pe foaia documentului `doc` (un document doar cu ea, `doarFoaia`), cu elementele
 * foii din lume (`dupaIdLume`, cheia `<instanță>/<nod>`): fiecare instanță a fiecărei piese își dă contururile, cu punctul
 * fiecăruia (felia 28.9↑g-8: o piesă cu mai multe elemente e înăuntru prin oricare dintre ele), iar aceeași instanță intră și ea,
 * afară de același element; `insule` primește operațiile aceleiași instanțe stând toate într-un contur al unei operații.
 * O finisare a reliefului (ADR 0312 §7) sau o operație pe un model 3D (ADR 0350 §4) n-are contururi de cuprins, dar stă în
 * interiorul plăcii decupate: punctul ei e centrul chenarului primului element.
 */
export function cuprinseFoaie(
  doc: Document, piese: ReadonlySet<string>, dupaIdLume: ReadonlyMap<string, ElementLume>, buget?: number, laDepasire?: () => void,
  insule?: Map<string, string[]>,
): Map<string, string[]> {
  const dupaId = new Map(doc.piese.map((p) => [p.id, p] as const));
  const centru = (inst: string, o: Operatie): { readonly x: number; readonly y: number } | null => {
    const e = dupaIdLume.get(`${inst}/${o.noduri[0] ?? ''}`);
    if (!e || (e.forma.tip !== 'relief' && e.forma.tip !== 'model')) return null;
    const k = cutieContur(chenarElement(e));
    return { x: (k.minX + k.maxX) / 2, y: (k.minY + k.maxY) / 2 };
  };
  const forme: FormeRand[] = [];
  for (const i of doc.foi[0]?.instante ?? []) {
    const p = piese.has(i.piesa) ? dupaId.get(i.piesa) : undefined;
    if (!p) continue;
    for (const o of p.operatii) {
      const cheie = `${p.id}/${o.id}`;
      if (operatieCuRandRelief(o)) {
        forme.push({ cheie, piesa: p.id, instanta: i.id, contururi: [], elemente: [], punct: centru(i.id, o) });
        continue;
      }
      if (!operatieCuRand(o)) continue;
      const cu = o.noduri.flatMap((n) => {
        const e = dupaIdLume.get(`${i.id}/${n}`);
        return e && esteContur(e) ? [{ contur: conturElement(e), element: n }] : [];
      });
      const contururi = cu.map((x) => x.contur);
      forme.push({ cheie, piesa: p.id, instanta: i.id, contururi, elemente: cu.map((x) => x.element), punct: contururi[0]?.varfuri[0]?.p ?? null });
    }
  }
  return cuprinse(forme, buget, laDepasire, insule);
}
