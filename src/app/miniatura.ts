/**
 * Miniatura și foaia pe scurt de pe cartonașul unui proiect (ADR 0370 §1, §6, felia 15.C↑a-5), pure. Miniatura e desenul
 * foii active, ca în raportul foilor (`scrieSvg` peste `vectoriFoaie`), cât foaia; se arată ca imagine (`<img>`), deci
 * nimic din ea nu rulează. Nimic de aici nu e în pornire: se aduce după o salvare și la deschiderea ferestrei.
 */
import type { Document } from '../model/document.ts';
import { chenarElement, cutieElement } from '../model/forme.ts';
import { elementeFoaie } from '../model/lume.ts';
import { scrieSvg } from '../io/svgExport.ts';
import { bucatiContur, vectoriFoaie, type Entitate } from '../io/vectori.ts';
import { MINIATURA_MAXIMA, type FoaiePeScurt } from './proiecteLista.ts';

/** Foaia `indexFoaie`, pe scurt; null dacă nu există. */
export function foaiePeScurt(doc: Document, indexFoaie: number): FoaiePeScurt | null {
  const f = doc.foi[indexFoaie];
  if (!f) return null;
  return {
    id: f.id, ...(typeof f.nume === 'string' && f.nume.trim() !== '' ? { nume: f.nume } : {}), index: indexFoaie,
    latime: f.stoc.latime, inaltime: f.stoc.inaltime, grosime: f.stoc.grosime, piese: f.instante.length, foi: doc.foi.length,
  };
}

/**
 * Desenul foii `indexFoaie`, ca SVG: pagina cât foaia, formele cu culoarea rolului lor, reliefurile ca chenarul lor,
 * linia groasă cât a 150-a parte din latura mare a foii (ca în raportul foilor). Un desen de peste `maxim` caractere se
 * arată pe cutii, câte una de formă; dacă nici așa nu încape, doar foaia. Null dacă foaia nu există.
 */
export function miniatura(doc: Document, indexFoaie: number, maxim: number = MINIATURA_MAXIMA): string | null {
  if (!doc.foi[indexFoaie]) return null;
  const v = vectoriFoaie(doc, indexFoaie, true);
  const grosime = Math.max(v.latime, v.inaltime) / 150;
  const scrie = (entitati: readonly Entitate[]): string => scrieSvg({ latime: v.latime, inaltime: v.inaltime, entitati, cutie: v.cutie }, grosime);
  const elemente = elementeFoaie(doc, indexFoaie);
  // Relieful nu e un vector (exportul 2D îl sare), dar pe foaie se vede: aici, chenarul lui.
  const reliefuri = elemente.filter((e) => e.forma.tip === 'relief').flatMap((e) => bucatiContur(chenarElement(e), 'FARA_OPERATIE', e.idLume));
  const intreg = scrie([...reliefuri, ...v.entitati]);
  if (intreg.length <= maxim) return intreg;
  const foaie = v.entitati.filter((e) => e.strat === 'FOAIE');
  const cutii = elemente.map((e): Entitate => {
    const c = cutieElement(e);
    return {
      fel: 'polilinie', strat: 'FARA_OPERATIE', element: e.idLume, inchis: true,
      varfuri: [{ x: c.minX, y: c.minY, bulge: 0 }, { x: c.maxX, y: c.minY, bulge: 0 }, { x: c.maxX, y: c.maxY, bulge: 0 }, { x: c.minX, y: c.maxY, bulge: 0 }],
    };
  });
  const peCutii = scrie([...cutii, ...foaie]);
  return peCutii.length <= maxim ? peCutii : scrie(foaie);
}
