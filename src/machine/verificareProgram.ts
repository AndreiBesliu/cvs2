/**
 * Verificarea unui program adus de o extensie, într-un worker al ei (ADR 0154, felia 3.Bu-16, decizia owner-ului din 02.01.2027,
 * „Oprește peste tot”): aceeași judecată ca „Fișier…” (`incarcaProgram`), dar nu pe firul principal, deci pagina și Oprește nu
 * se blochează cât se verifică un program mare (32 MB: ~3 s). Semnalul o oprește din mijloc (workerul se închide): programul de
 * acum s-a schimbat, o lucrare a pornit, extensia s-a oprit, ori cererea a plecat din bandă. În Node (testele, fără `Worker`),
 * aceeași judecată rulează în proces, prin aceeași graniță (`structuredClone`); în codul construit ramura aceea nu există
 * (`__CNCVS2_CONSTRUIT__`).
 */
import type { RezultatIncarcare } from './program.ts';

/** Verificarea oprită de semnal: nu e o defecțiune. */
export class VerificareAnulata extends Error {
  override readonly name = 'VerificareAnulata';
  constructor() { super('verificarea programului a fost anulată'); }
}

/** Cât așteaptă verificarea: un program de 64 MB se verifică în câteva secunde pe un laptop de atelier. */
export const TERMEN_VERIFICARE_MS = 60_000;

type Raspuns = { readonly ok: true; readonly raspuns: RezultatIncarcare } | { readonly ok: false; readonly motiv: string };

function inWorker(octeti: Uint8Array, semnal: AbortSignal, termenMs: number): Promise<RezultatIncarcare> {
  return new Promise((rezolva, respinge) => {
    let gata = false;
    const w = new Worker(new URL('./lucratorProgram.ts', import.meta.url), { type: 'module', name: 'program' });
    const anuleaza = (): void => { cade(new VerificareAnulata()); };
    const termen = setTimeout(() => { cade(new Error(`verificarea programului n-a răspuns în ${Math.round(termenMs / 1000)} s`)); }, termenMs);
    function termina(): void {
      gata = true;
      clearTimeout(termen);
      semnal.removeEventListener('abort', anuleaza);
      w.terminate();
    }
    function cade(e: Error): void {
      if (gata) return;
      termina();
      respinge(e);
    }
    semnal.addEventListener('abort', anuleaza);
    w.onmessage = (e: MessageEvent<Raspuns>) => {
      if (gata) return;
      termina();
      if (e.data.ok) rezolva(e.data.raspuns);
      else respinge(new Error(e.data.motiv));
    };
    w.onerror = (e) => { e.preventDefault(); cade(new Error(`workerul verificării a căzut: ${e.message || 'fără mesaj'}`)); };
    w.onmessageerror = () => { cade(new Error('workerul verificării a trimis un mesaj necitibil')); };
    // O copie (nu un transfer): octeții cererii rămân ai ei, iar programul verificat vine înapoi cu tablourile lui.
    w.postMessage(octeti);
  });
}

async function inProces(octeti: Uint8Array, semnal: AbortSignal): Promise<RezultatIncarcare> {
  const { incarcaProgram } = await import('./program.ts');
  if (semnal.aborted) throw new VerificareAnulata();
  const r = await incarcaProgram(structuredClone(octeti), { sursa: 'fisier' });
  if (semnal.aborted) throw new VerificareAnulata();
  return structuredClone(r);
}

/** Verificarea programului, în workerul ei (în Node, în proces); respinsă cu `VerificareAnulata` când semnalul o oprește. */
export function verificaProgram(octeti: Uint8Array, semnal: AbortSignal, termenMs = TERMEN_VERIFICARE_MS): Promise<RezultatIncarcare> {
  if (semnal.aborted) return Promise.reject(new VerificareAnulata());
  if (typeof __CNCVS2_CONSTRUIT__ === 'undefined' && typeof Worker === 'undefined') return inProces(octeti, semnal);
  return inWorker(octeti, semnal, termenMs);
}
