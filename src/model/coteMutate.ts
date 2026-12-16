/**
 * „Mută pe altă foaie” duce cotele piesei (ADR 0333 §4, felia 10.4↑z-13, răspunsul 3a): o cotă cu toate capetele legate de
 * instanțele mutate pleacă odată cu ele, la sfârșitul listei foii țintă; instanțele își păstrează id-urile și locul, deci cota
 * rămâne legată. Una cu un capăt liber sau pe o piesă rămasă stă pe foaia veche și se dezleagă (jurnalul cotelor), ca înainte.
 * Comenzile intră în același lot cu mutarea instanțelor, deci în același pas de anulare.
 */
import type { Comanda } from './jurnal.ts';
import type { Cota, Document } from './document.ts';

export function comenziCoteMutate(doc: Document, ids: ReadonlySet<string>, din: string, spre: string): Comanda[] {
  const sursa = doc.foi.find((f) => f.id === din);
  const tinta = doc.foi.find((f) => f.id === spre);
  const cote = sursa?.cote;
  if (!sursa || !tinta || din === spre || !Array.isArray(cote)) return [];
  const pleaca = (c: Cota): boolean => Array.isArray(c.puncte) && c.puncte.length > 0
    && c.puncte.every((a) => a.legatura !== undefined && ids.has(a.legatura.instanta));
  const duse = cote.filter(pleaca);
  if (duse.length === 0) return [];
  const vechi = tinta.cote ?? [];
  return [
    { tip: 'inlocuieste-cote', foaie: din, vechi: cote, nou: cote.filter((c) => !pleaca(c)) },
    { tip: 'inlocuieste-cote', foaie: spre, vechi, nou: [...vechi, ...duse] },
  ];
}
