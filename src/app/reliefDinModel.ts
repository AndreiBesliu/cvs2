/**
 * „Fă relief din model” (ADR 0350 §1, felia 20.1↑k), adusă la primul clic din secțiunea Modelul a panoului: câmpul modelului
 * (cel al lucrării, din aceeași memorie, `campModelVedere`) devine un strat de relief pe aceeași grilă, cu aceeași celulă,
 * păstrat în baza reliefurilor. Rezultatul e forma nouă, un relief cu acel singur strat (și cu felia modelului, dacă are), pusă
 * de apelant în locul modelului, pe același nod și cu aceeași matrice: se taie la fel (relieful și modelul au aceeași grilă și
 * aceeași scară, `reliefElement`). Rețeaua rămâne în browser: anularea aduce modelul înapoi.
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { FormaModel, FormaRelief } from '../model/document.ts';
import { campModelVedere } from './campuriModel.ts';
import { pastreazaStrat } from './reliefStocare.ts';

export type ReliefDinModel =
  | { readonly ok: true; readonly forma: FormaRelief }
  | { readonly ok: false; readonly fel: 'lipsa' | 'refuz'; readonly motiv?: string };

/** Relieful făcut din câmpul modelului `f`, cu stratul numit `nume`; sau de ce nu: rețeaua lipsă, câmpul ori grila refuzate. */
export async function reliefDinModel(f: FormaModel, nume: string): Promise<ReliefDinModel> {
  const c = await campModelVedere(f);
  if (c === null) return { ok: false, fel: 'lipsa' };
  if ('motivCamp' in c) return { ok: false, fel: 'refuz', motiv: c.motivCamp };
  const { nx, ny, v } = c.camp;
  // O copie făcută anume: trece în worker fără încă o copie (câmpul din memorie rămâne al lucrării).
  const s = await reliefInBazin({ tip: 'din-grila', nx, ny, celula: f.celula, valori: new Float32Array(v) }, { transfera: true });
  if (!s.ok) return { ok: false, fel: 'refuz', motiv: s.cod };
  if (s.tip !== 'din-imagine') return { ok: false, fel: 'refuz', motiv: s.tip };
  await pastreazaStrat({ text: s.harta, amprenta: s.amprenta }, s.octeti);
  const forma: FormaRelief = {
    tip: 'relief', nx, ny, celula: f.celula, straturi: [{ id: 's1', dale: s.amprenta, nume, mod: 'aduna', vizibil: true }],
    ...(f.felie ? { felie: { jos: f.felie.jos, sus: f.felie.sus } } : {}),
  };
  return { ok: true, forma };
}
