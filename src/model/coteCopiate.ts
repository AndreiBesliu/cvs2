/**
 * Ctrl+D duce și cotele piesei (ADR 0333 §3, felia 10.4↑z-15, răspunsul 2a): o cotă cu toate capetele legate de instanțele
 * duplicate primește o copie, legată de copiile lor (aceleași noduri și locuri; `coteCopiate`, ca la „Duplică foaia”), cu
 * punctele ținute mutate cât copia; linia și textul rămân. Una cu un capăt liber, pe o piesă neduplicată sau cu un fel
 * necunoscut nu se copiază. Comanda intră în același lot cu duplicarea, deci în același pas de anulare.
 */
import type { Comanda } from './jurnal.ts';
import type { Cota, Document } from './document.ts';
import { coteCopiate, felCunoscut } from './cote.ts';
import { idCotaNou } from './serieCote.ts';

export function comandaCoteCopiate(
  doc: Document, idFoaie: string, copii: ReadonlyMap<string, string>, dx: number, dy: number,
): Comanda | null {
  const cote = doc.foi.find((f) => f.id === idFoaie)?.cote;
  if (!Array.isArray(cote) || copii.size === 0) return null;
  const alese = cote.filter((c) => felCunoscut(c.fel) && Array.isArray(c.puncte) && c.puncte.length > 0
    && c.puncte.every((a) => a.legatura !== undefined && copii.has(a.legatura.instanta)));
  if (alese.length === 0) return null;
  const noi: Cota[] = [];
  for (const c of coteCopiate(alese, copii)) {
    noi.push({ ...c, id: idCotaNou([...cote, ...noi]), puncte: (c.puncte ?? []).map((a) => ({ ...a, x: a.x + dx, y: a.y + dy })) });
  }
  return { tip: 'inlocuieste-cote', foaie: idFoaie, vechi: cote, nou: [...cote, ...noi] };
}
