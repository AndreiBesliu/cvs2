/**
 * Zero și Zero Rest (ADR 0325 §2, răspunsul 3a, felia 19.1↑d), aduse la primul clic din panou: pe stratul ales al reliefului
 * ales, celulele din regiunea vectorilor aleși (Zero) sau din afara ei (Zero Rest) devin goale sau 0, în workerul reliefului
 * (`zero`). Stratul se citește din baza reliefurilor (ori se reface din rețetă, dacă lipsește), iar harta nouă se păstrează
 * acolo. Operația coace stratul (răspunsul 2a): forma nouă îl are fără rețetă (`cuStratCopt`).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { FelZero, UndeZero } from '../jobs/calculRelief.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import { cuStratCopt } from '../model/straturiRelief.ts';
import { reliefSiContururi } from './reliefForma.ts';
import { citesteSauReface } from './reliefReteta.ts';
import { pastreazaStrat } from './reliefStocare.ts';

export type ZeroFacut =
  | { readonly ok: true; readonly forma: FormaRelief | null }
  | { readonly ok: false; readonly fel: 'fara-forme' | 'neuniform' | 'lipsa' | 'regiune' | 'gol' | 'eroare'; readonly motiv?: string };

/**
 * Zero (`unde` = înăuntru) sau Zero Rest (în afară) pe stratul `idStrat` al elementului-relief `nod` al instanței `instanta`,
 * cu regiunea vectorilor instanțelor `alese`; `forma` null: nimic de schimbat (stratul era deja așa).
 */
export async function zeroPeRelief(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, alese: readonly string[],
  idStrat: string, unde: UndeZero, fel: FelZero,
): Promise<ZeroFacut> {
  const a = reliefSiContururi(doc, idFoaie, instanta, nod, alese);
  if (!a.ok) return a;
  const f = a.forma, s = f.straturi.find((x) => x.id === idStrat);
  if (!s) return { ok: false, fel: 'eroare', motiv: `stratul ${idStrat} lipsește` };
  const st = await citesteSauReface(f, s);
  if (!st) return { ok: false, fel: 'lipsa' };
  const r = await reliefInBazin({
    tip: 'zero', nx: f.nx, ny: f.ny, celula: f.celula, celulaFoaie: f.celula * a.scara, contururi: a.contururi,
    strat: { mod: s.mod, vizibil: s.vizibil, harta: st.text, octeti: st.octeti }, unde, fel,
  }, { transfera: true });
  if (!r.ok) return { ok: false, fel: r.cod === 'forma' ? 'regiune' : r.cod === 'gol' ? 'gol' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'din-imagine') return { ok: false, fel: 'eroare', motiv: r.tip };
  if (r.amprenta === s.dale) return { ok: true, forma: null };
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  return { ok: true, forma: cuStratCopt(f, s.id, r.amprenta) };
}
