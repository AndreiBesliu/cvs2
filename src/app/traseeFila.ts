import type { Document } from '../model/document.ts';
import type { Program } from '../ir/ir.ts';
import type { StareTraseu } from '../ui/actiuniExportCalcul.ts';
import type { RezumatJob } from '../ui/actiuniExportTipuri.ts';
import { elementeInstanta, matriceInstanta } from '../model/lume.ts';
import { descriere } from './descriereElement.ts';
import { stratOperatie, type IdStrat } from './straturiRol.ts';

/**
 * Un rând al filei Trasee a Clasicului (ADR 0254, felia 28.2↑-29): o operație, în ordinea în care o taie programul
 * traseului. `instanta` e prima instanță a piesei pe foaia activă (clicul pe rând o alege), `fel` felul tăieturii (ca
 * straturile din fila Vectori), `nume` numele dat de om piesei sau, fără el, forma, ca în fereastra exportului.
 */
export type RandTraseu = {
  readonly cheie: string; readonly instanta: string | null; readonly fel: IdStrat; readonly nume: string; readonly secunde: number;
};

/** Rândurile filei Trasee, din rândurile estimării (`<piesă>/<operație>`, în ordinea tăierii); ce nu mai e în document se sare. */
export function randuriTrasee(
  doc: Document, indexFoaie: number, peOperatie: ReadonlyArray<{ readonly operatie: string; readonly secunde: number }>,
): RandTraseu[] {
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const foaie = doc.foi[indexFoaie];
  return peOperatie.flatMap((r) => {
    const k = r.operatie.indexOf('/');
    const piesa = piese.get(r.operatie.slice(0, k));
    const op = piesa?.operatii.find((o) => o.id === r.operatie.slice(k + 1));
    if (!piesa || !op) return [];
    const inst = foaie?.instante.find((i) => i.piesa === piesa.id);
    const e = inst ? elementeInstanta(piesa.radacina, inst, matriceInstanta(inst)).find((x) => x.nod === op.noduri[0]) : undefined;
    const nume = piesa.nume ?? (e ? descriere(e) : piesa.id);
    return [{ cheie: r.operatie, instanta: inst?.id ?? null, fel: stratOperatie(op), nume, secunde: r.secunde }];
  });
}

/** Ce arată fila Trasee: nimic (traseul ascuns), „se calculează”, refuzul cu motivul lui, sau estimarea traseului la zi. */
export type TraseuFila =
  | { readonly stare: 'ascuns' }
  | { readonly stare: 'calcul' }
  | { readonly stare: 'refuz'; readonly motiv: string }
  | { readonly stare: 'gata'; readonly r: RezumatJob };

/**
 * Starea filei, după aceleași reguli ca cipul traseului din bara de jos (`App.tsx`): un refuz doar pentru documentul de acum,
 * timpul doar pentru programul la zi (un traseu „gata” al unui document de dinainte e „se calculează”).
 */
export function stareFilaTrasee(
  t: Pick<StareTraseu, 'arata' | 'stare' | 'rev' | 'program' | 'motiv'> | null | undefined,
  timp: { readonly program: Program; readonly r: RezumatJob } | null | undefined, rev: number,
): TraseuFila {
  if (!t?.arata) return { stare: 'ascuns' };
  if (t.stare === 'refuz' && t.rev === rev) return { stare: 'refuz', motiv: t.motiv ?? '' };
  if (t.stare === 'gata' && t.rev === rev && timp && timp.program === t.program) return { stare: 'gata', r: timp.r };
  return { stare: 'calcul' };
}
