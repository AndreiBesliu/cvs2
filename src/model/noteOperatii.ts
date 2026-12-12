/**
 * Notele operațiilor (ADR 0332 §2, felia 10.4↑z), pure: pentru fiecare piesă cu operații de pe foaie, ce i se face, în ordinea
 * operațiilor piesei: felul tăieturii (latura, la un profil) și adâncimea, „prin” când un profil, un buzunar sau o găurire e
 * scrisă cel puțin cât grosimea foii. Se calculează din document la fiecare desen, deci nota e mereu la zi; nu se ține nicăieri.
 * Doar se citește documentul: CAM-ul și postul nu importă acest modul.
 */
import type { Document, Operatie } from './document.ts';
import { cutieElement } from './forme.ts';
import { elementeFoaie } from './lume.ts';

export type FelNota =
  | 'exterior' | 'interior' | 'pe-linie' | 'stanga' | 'dreapta'
  | 'buzunar' | 'gaurire' | 'vcarve' | 'finisare' | 'degrosare' | 'tesire' | 'textura';

export type NotaOperatie = { readonly fel: FelNota; readonly adancime: number; readonly prin: boolean };

export type NotePiesa = {
  readonly instanta: string;
  /** Cutia piesei pe foaie, în mm. */
  readonly cutie: { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number };
  readonly note: readonly NotaOperatie[];
};

const EPS = 1e-9;

/** Felul notei unei operații: la un profil, latura lui; altfel, tipul. */
export function felNota(o: Pick<Operatie, 'tip' | 'latura'>): FelNota {
  return o.tip === 'profil' ? o.latura : o.tip;
}

/** Nota unei operații, pe o foaie groasă de `grosime` mm. */
export function notaOperatie(o: Pick<Operatie, 'tip' | 'latura' | 'adancime'>, grosime: number): NotaOperatie {
  const taie = o.tip === 'profil' || o.tip === 'buzunar' || o.tip === 'gaurire';
  return { fel: felNota(o), adancime: o.adancime, prin: taie && o.adancime >= grosime - EPS };
}

/**
 * Notele pieselor foii `indexFoaie`, în ordinea instanțelor. O piesă fără operații nu are notă; două operații cu aceeași notă
 * (o literă cu goluri: exteriorul și interiorul au note diferite, dar două interioare la fel nu) se scriu o dată.
 */
export function noteFoaie(doc: Document, indexFoaie: number): NotePiesa[] {
  const foaie = doc.foi[indexFoaie];
  if (!foaie) return [];
  const grosime = foaie.stoc.grosime;
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const elemente = elementeFoaie(doc, indexFoaie);
  const rez: NotePiesa[] = [];
  for (const inst of foaie.instante) {
    const piesa = piese.get(inst.piesa);
    if (!piesa || piesa.operatii.length === 0) continue;
    const el = elemente.filter((e) => e.instanta === inst.id);
    if (el.length === 0) continue;
    const note: NotaOperatie[] = [];
    for (const o of piesa.operatii) {
      const n = notaOperatie(o, grosime);
      if (!note.some((x) => x.fel === n.fel && Math.abs(x.adancime - n.adancime) <= EPS && x.prin === n.prin)) note.push(n);
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const e of el) {
      const b = cutieElement(e);
      minX = Math.min(minX, b.minX); minY = Math.min(minY, b.minY); maxX = Math.max(maxX, b.maxX); maxY = Math.max(maxY, b.maxY);
    }
    rez.push({ instanta: inst.id, cutie: { minX, minY, maxX, maxY }, note });
  }
  return rez;
}
