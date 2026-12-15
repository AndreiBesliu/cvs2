/**
 * Câmpul elementului de feliat (ADR 0394 §3, felia 21.C↑c-2), adus de fereastra „Taie în felii…”: pentru un model 3D, câmpul
 * conservativ (din aceeași memorie ca al CAM-ului și al vederii 3D), pentru un relief, compusul straturilor vizibile (grila de
 * lucru, la factorul 1). În unitățile elementului, cu originea în colțul stânga-jos al grilei. „lipsa”: rețeaua sau o dală nu e
 * în acest browser; `{ motiv }`: câmpul modelului n-a putut fi făcut.
 */
import type { FormaModel, FormaRelief } from '../model/document.ts';
import type { GrilaElement } from '../cam/feliiPiese.ts';
import { campModelVedere } from './campuriModel.ts';
import { maximRelief, type StocareModel } from './modelRelief.ts';
import { citesteDale, citesteHarta } from './reliefStocare.ts';

const STOCARE: StocareModel = { harta: (a) => citesteHarta(a), dale: (a) => citesteDale(a) };

export type GrilaAdusa = GrilaElement | 'lipsa' | { readonly motiv: string };

export async function grilaDeFeliat(f: FormaModel | FormaRelief, semnal?: AbortSignal): Promise<GrilaAdusa> {
  if (f.tip === 'model') {
    const r = await campModelVedere(f, semnal);
    if (r === null) return 'lipsa';
    if ('motivCamp' in r) return { motiv: r.motivCamp };
    return { nx: r.camp.nx, ny: r.camp.ny, celula: f.celula, z: r.camp.v };
  }
  const r = await maximRelief(f, 1, STOCARE, semnal);
  if (r === 'lipsa') return 'lipsa';
  return { nx: r.nx, ny: r.ny, celula: f.celula, z: r.z };
}
