/**
 * Resursele unui relief pentru CAM (ADR 0310 §3, ADR 0312; felia 18.1↑c-2): harta fiecărui strat (textul ei) și octeții
 * dalelor ei, după amprentă, aduse de firul principal din baza `cncvs2-relief` și trimise workerului CAM, care face compusul.
 * Pur: nicio bază, niciun fir.
 */
import type { FormaRelief } from '../model/document.ts';
import { compune, type StratValori } from './compunere.ts';
import { hartaDinText } from './harta.ts';
import { daleDinHarta, grilaDinDale } from './strat.ts';

/** Un strat adus: textul hărții și octeții dalelor ei, după amprentă. */
export type StratResursa = { readonly text: string; readonly octeti: Readonly<Record<string, Uint8Array<ArrayBuffer>>> };
/**
 * Câmpul conservativ al unui model 3D (ADR 0350 §4, felia 20.1↑d), făcut de workerul modelului pe firul principal: grila și
 * valorile, rând cu rând (j în sus), NaN fără rețea.
 */
export type CampModelResursa = { readonly camp: { readonly nx: number; readonly ny: number; readonly v: Float32Array } };
/**
 * Câmpul unui model care n-a putut fi făcut, deși rețeaua e în browser (workerul căzut sau peste termen, o grilă refuzată, un
 * răspuns cu alte rânduri decât cele cerute): motivul, spus de lucrare (felia 20.1↑d-2, după recenzie).
 */
export type CampModelLipsa = { readonly motivCamp: string };
/**
 * Straturile aduse, după amprenta hărții lor (`StratRelief.dale`), și câmpurile modelelor, după cheia lor
 * (`cheieCampModel`, „model:…”).
 */
export type ResurseRelief = Readonly<Record<string, StratResursa | CampModelResursa | CampModelLipsa>>;

/**
 * Compusul unui relief (doar straturile vizibile, de jos în sus, ADR 0310 §1) din resurse; sau amprentele care lipsesc (o
 * hartă fără text, o dală fără octeți): nimic inventat.
 */
export function compusDinResurse(
  forma: FormaRelief, resurse: ResurseRelief,
): { readonly ok: true; readonly valori: Float32Array } | { readonly ok: false; readonly lipsa: readonly string[] } {
  const straturi: StratValori[] = [], lipsa: string[] = [];
  for (const s of forma.straturi) {
    if (!s.vizibil) continue;
    const x = resurse[s.dale], r = x && 'text' in x ? x : undefined;
    const h = r ? hartaDinText(r.text) : null;
    if (!r || !h || h.nx !== forma.nx || h.ny !== forma.ny) { lipsa.push(s.dale); continue; }
    const d = daleDinHarta(h, (a) => r.octeti[a]);
    if (!d.ok) { lipsa.push(...d.lipsa); continue; }
    straturi.push({ mod: s.mod, vizibil: true, valori: grilaDinDale(h.nx, h.ny, d.dale) });
  }
  if (lipsa.length > 0) return { ok: false, lipsa };
  return { ok: true, valori: compune(forma.nx * forma.ny, straturi) };
}
