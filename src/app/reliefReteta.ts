/**
 * Straturile din formă cu rețetă (ADR 0325 §1, răspunsul 1a, felia 19.1↑c): refacerea unui strat ale cărui dale lipsesc din
 * browser (un proiect adus de pe alt calculator) și editarea rețetei (alt profil, aceleași contururi). Amândouă trec prin
 * cererea `din-forma` a workerului reliefului, cu numerele din rețetă: refăcut, stratul are exact harta din document (altfel
 * nu se pune nimic în locul ei); editat, are o hartă nouă și rețeta nouă, în același strat.
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { ParametriForma } from '../jobs/calculRelief.ts';
import type { FormaRelief, RetetaStrat, StratRelief } from '../model/document.ts';
import { cuRetetaNoua } from '../model/straturiRelief.ts';
import { cuParametri, formaDinReteta } from '../relief/reteta.ts';
import { citesteStrat, pastreazaStrat } from './reliefStocare.ts';

type StratCitit = { readonly text: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>> };

/**
 * Stratul din rețeta dată, pe grila reliefului `f`, păstrat în baza reliefurilor: harta (textul, amprenta) și octeții. Cu
 * `asteptata`, o altă hartă nu se păstrează (refacerea unui strat lipsă).
 */
export async function stratDinReteta(f: FormaRelief, r: RetetaStrat, asteptata?: string): Promise<
  ({ readonly ok: true; readonly amprenta: string } & StratCitit) | { readonly ok: false; readonly motiv: string }
> {
  const c = await reliefInBazin({ tip: 'din-forma', nx: f.nx, ny: f.ny, celula: f.celula, ...formaDinReteta(r) });
  if (!c.ok) return { ok: false, motiv: c.detaliu ?? c.cod };
  if (c.tip !== 'din-imagine') return { ok: false, motiv: c.tip };
  if (asteptata !== undefined && c.amprenta !== asteptata) return { ok: false, motiv: 'rețeta dă altă hartă decât cea din document' };
  await pastreazaStrat({ text: c.harta, amprenta: c.amprenta }, c.octeti);
  return { ok: true, amprenta: c.amprenta, text: c.harta, octeti: { ...c.octeti } };
}

/**
 * Stratul `s` al reliefului `f`, citit din baza reliefurilor; lipsă și cu rețetă, refăcut din ea. Refăcut cu altă hartă decât
 * cea din document (o rețetă care nu mai dă aceleași valori), nimic: stratul rămâne lipsă, nu se pune altul în locul lui.
 * Citirea și refacerea se pot da (probele, fără baza browserului).
 */
export async function citesteSauReface(
  f: FormaRelief, s: StratRelief, citeste: (amprenta: string) => Promise<StratCitit | null> = citesteStrat, reface: typeof stratDinReteta = stratDinReteta,
): Promise<StratCitit | null> {
  const st = await citeste(s.dale);
  if (st || !s.reteta) return st;
  const r = await reface(f, s.reteta, s.dale);
  return r.ok && r.amprenta === s.dale ? { text: r.text, octeti: r.octeti } : null;
}

/** Stratul `id` refăcut cu alți parametri ai profilului: forma nouă a reliefului, sau de ce nu (fără rețetă, refuzul workerului). */
export async function cuParametriNoi(f: FormaRelief, id: string, p: ParametriForma): Promise<
  { readonly ok: true; readonly forma: FormaRelief | null } | { readonly ok: false; readonly motiv: string }
> {
  const s = f.straturi.find((x) => x.id === id);
  if (!s?.reteta) return { ok: false, motiv: 'stratul n-are rețetă' };
  const reteta = cuParametri(s.reteta, p);
  const r = await stratDinReteta(f, reteta);
  if (!r.ok) return r;
  return { ok: true, forma: cuRetetaNoua(f, id, r.amprenta, reteta) };
}
