/**
 * Relieful ca STL sau OBJ (ADR 0296, felia 24.1↑b), adus la primul clic: straturile vizibile citite din baza reliefurilor,
 * compuse, făcute plasă și scrise în workerul reliefului (`spre-plasa`), apoi descărcate. Lipsa unui strat din browser se
 * spune, nu se exportă un relief fără el (ca la imaginea pe 16 biți, `reliefPng.ts`).
 */
import type { FormaRelief } from '../model/document.ts';
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import { citesteStrat } from './reliefStocare.ts';

export type FisierPlasa = 'stl' | 'obj';
export type OptiuniExportPlasa = { readonly fisier: FisierPlasa; readonly toleranta: number; readonly baza: number | null };

/** Ce a ieșit: scris (cu numărul triunghiurilor și octeții), un strat lipsă, peste plafon (cu numărul), un câmp greșit, o greșeală. */
export type RezultatExportPlasa =
  | { readonly stare: 'ok'; readonly triunghiuri: number; readonly octeti: number }
  | { readonly stare: 'prea-mare'; readonly triunghiuri: number }
  | { readonly stare: 'lipsa' | 'toleranta' | 'baza' | 'eroare' };

/** Un relief de 8192² cu toleranța 0 cere câteva secunde în plus față de celelalte calcule ale reliefului. */
const TERMEN_PLASA_MS = 300_000;

/** Numele fișierului: numele reliefului, fără caracterele oprite de sistemele de fișiere, cu `.stl` sau `.obj`. */
export function numePlasa(nume: string, fisier: FisierPlasa): string {
  const baza = nume.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim().slice(0, 120);
  return `${baza === '' ? 'relief' : baza}.${fisier}`;
}

/** Refuzul workerului, citit: codul plasei (`toleranta`, `baza`, `prea-mare:N`); restul e o greșeală a aplicației. */
export function dinRefuz(cod: string, detaliu: string | undefined): RezultatExportPlasa {
  if (cod === 'dale-lipsa') return { stare: 'lipsa' };
  if (cod !== 'plasa' || detaliu === undefined) return { stare: 'eroare' };
  if (detaliu === 'toleranta' || detaliu === 'baza') return { stare: detaliu };
  const m = /^prea-mare:(\d+)$/.exec(detaliu);
  return m ? { stare: 'prea-mare', triunghiuri: Number(m[1]) } : { stare: 'eroare' };
}

/** Exportă relieful ca plasă (`scara`: scara piesei, ca lucrarea) și îl descarcă. */
export async function exportaReliefPlasa(f: FormaRelief, nume: string, scara: number, o: OptiuniExportPlasa): Promise<RezultatExportPlasa> {
  const straturi = [];
  for (const s of f.straturi) {
    if (!s.vizibil) continue;
    const st = await citesteStrat(s.dale);
    if (!st) return { stare: 'lipsa' };
    straturi.push({ mod: s.mod, vizibil: true, harta: st.text, octeti: st.octeti });
  }
  const r = await reliefInBazin(
    { tip: 'spre-plasa', nx: f.nx, ny: f.ny, celula: f.celula * scara, straturi, fisier: o.fisier, toleranta: o.toleranta, baza: o.baza, nume },
    { transfera: true, termenMs: TERMEN_PLASA_MS },
  );
  if (!r.ok) return dinRefuz(r.cod, r.detaliu);
  if (r.tip !== 'plasa') return { stare: 'eroare' };
  const tip = o.fisier === 'stl' ? 'model/stl' : 'model/obj';
  const blob = new Blob([...r.parti], { type: tip });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = numePlasa(nume, o.fisier);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, 10_000);
  return { stare: 'ok', triunghiuri: r.triunghiuri, octeti: blob.size };
}
