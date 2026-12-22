import type { Document, Operatie, Piesa } from '../model/document.ts';

/**
 * Straturile filei Vectori a Clasicului (ADR 0254, felia 28.2↑-14): piesele foii active, după felul tăieturii lor. Felul
 * unei piese e al primei ei operații în ordinea de mai jos (o literă cu exteriorul și golurile ei e „exterior”); fără
 * operații, „fara”. Pur, fără calculul rolurilor (`model/rol.ts`, cu geometria lui): doar câmpurile operațiilor.
 */
export const STRATURI = [
  'exterior', 'interior', 'pe-linie', 'stanga', 'dreapta', 'buzunar', 'gaurire', 'vcarve', 'tesire', 'textura', 'degrosare',
  'finisare', 'fara',
] as const;
export type IdStrat = (typeof STRATURI)[number];

/** Felul tăieturii unei operații, ca strat (felia 28.2↑-29: rândurile filei Trasee); un fel necunoscut, „fara”. */
export function stratOperatie(o: Operatie): IdStrat {
  return STRATURI[STRATURI.indexOf(o.tip === 'profil' ? o.latura : o.tip)] ?? 'fara';
}

export function stratPiesei(p: Piesa): IdStrat {
  let cel: number = STRATURI.length - 1;
  for (const o of p.operatii) {
    const k = STRATURI.indexOf(o.tip === 'profil' ? o.latura : o.tip);
    if (k >= 0 && k < cel) cel = k;
  }
  return STRATURI[cel] ?? 'fara';
}

/** Un strat al foii: id-ul și instanțele lui, în ordinea foii. */
export type StratFoaie = { readonly id: IdStrat; readonly instante: readonly string[] };

/** Straturile cu măcar o instanță pe foaia `indexFoaie`, în ordinea `STRATURI`. */
export function straturiFoii(doc: Document, indexFoaie: number): StratFoaie[] {
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const pe = new Map<IdStrat, string[]>();
  for (const i of doc.foi[indexFoaie]?.instante ?? []) {
    const p = piese.get(i.piesa);
    if (!p) continue;
    const s = stratPiesei(p);
    const l = pe.get(s);
    if (l) l.push(i.id);
    else pe.set(s, [i.id]);
  }
  return STRATURI.flatMap((id) => {
    const instante = pe.get(id);
    return instante ? [{ id, instante }] : [];
  });
}
