/**
 * Operațiile simple pe un strat (ADR 0325 §4, răspunsul 2a, felia 19.1↑f), aduse la primul clic din panou: pe stratul ales al
 * reliefului ales, scalarea, negativul, limita sau planul înclinat (dat pe foaie, dus în grila reliefului cu matricea lui), în
 * workerul reliefului (`operatie`). Stratul se citește din baza reliefurilor (ori se reface din rețetă, dacă lipsește), iar harta
 * nouă se păstrează acolo. Operația coace stratul: forma nouă îl are fără rețetă (`cuStratCopt`).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import { doarFoaia } from '../model/foi.ts';
import { elementeFoaie } from '../model/lume.ts';
import { cuStratCopt } from '../model/straturiRelief.ts';
import { operatieDinAlegere, type OperatieAleasa } from '../relief/operatii.ts';
import { citesteSauReface } from './reliefReteta.ts';
import { pastreazaStrat } from './reliefStocare.ts';

export type OperatieFacuta =
  | { readonly ok: true; readonly forma: FormaRelief | null }
  | { readonly ok: false; readonly fel: 'plan' | 'lipsa' | 'refuz' | 'gol' | 'eroare'; readonly motiv?: string };

/**
 * Operația `op` pe stratul `idStrat` al elementului-relief `nod` al instanței `instanta` (pe foaia `idFoaie`, lipsă: prima);
 * `forma` null: nimic de schimbat (stratul era deja așa). `plan`: planul nu se poate face (trei puncte pe o dreaptă).
 */
export async function operatiePeRelief(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, idStrat: string, op: OperatieAleasa,
): Promise<OperatieFacuta> {
  const el = elementeFoaie(doarFoaia(doc, idFoaie), 0).find((e) => e.instanta === instanta && e.nod === nod);
  if (!el || el.forma.tip !== 'relief') return { ok: false, fel: 'eroare', motiv: `${instanta}/${nod} nu e un relief pe foaie` };
  const f = el.forma, s = f.straturi.find((x) => x.id === idStrat);
  if (!s) return { ok: false, fel: 'eroare', motiv: `stratul ${idStrat} lipsește` };
  const o = operatieDinAlegere(op, el.matrice, f);
  if (!o) return { ok: false, fel: 'plan' };
  const st = await citesteSauReface(f, s);
  if (!st) return { ok: false, fel: 'lipsa' };
  const r = await reliefInBazin({
    tip: 'operatie', nx: f.nx, ny: f.ny, celula: f.celula, strat: { mod: s.mod, vizibil: s.vizibil, harta: st.text, octeti: st.octeti }, operatie: o,
  }, { transfera: true });
  if (!r.ok) return { ok: false, fel: r.cod === 'operatie' ? 'refuz' : r.cod === 'gol' ? 'gol' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'din-imagine') return { ok: false, fel: 'eroare', motiv: r.tip };
  if (r.amprenta === s.dale) return { ok: true, forma: null };
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  return { ok: true, forma: cuStratCopt(f, s.id, r.amprenta) };
}
