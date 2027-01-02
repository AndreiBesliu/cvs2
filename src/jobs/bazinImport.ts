/**
 * Bazinul citirii importului (ADR 0157, felia 3.Bx-6, după cel al trasării): fiecare citire are workerul ei, oprit la
 * răspuns, la anulare sau la termen. Plafoanele cititorilor rămân; termenul e plasa pentru timp (un calcul care ar scăpa
 * de ele nu ține fila). Pentru memorie nu e o plasă: un worker care își umple memoria poate dărâma toată pagina. În Node (testele, fără `Worker`), același calcul rulează în proces, prin aceeași graniță
 * (`structuredClone`); în codul construit ramura aceea nu există (`__CNCVS2_CONSTRUIT__`).
 */
import type { CerereImport, RaspunsImport } from './calculImport.ts';

/** O citire oprită de o alta mai nouă sau de închiderea ferestrei: nu e o defecțiune. */
export class ImportAnulat extends Error {
  override readonly name = 'ImportAnulat';
  constructor() { super('citirea a fost anulată'); }
}

/** Workerul pornit a tăcut peste termen sau a căzut: fișierul cere prea mult. */
export class ImportOprit extends Error {
  override readonly name = 'ImportOprit';
}

/** Workerul n-a pornit (scriptul n-a venit, de pildă după o publicare, fără rețea): fereastra oferă reîncărcarea. */
export class ImportNeincarcat extends Error {
  override readonly name = 'ImportNeincarcat';
}

/**
 * Cât așteaptă bazinul o citire. Cele mai scumpe fișiere pe care plafoanele le lasă să treacă țin ~8 s de procesor
 * (ADR 0157), deci termenul lasă loc și unui calculator de atelier lent.
 */
export const TERMEN_IMPORT_MS = 60_000;

type Mesaj<R> = { readonly gata: true }
  | { readonly ok: true; readonly raspuns: R }
  | { readonly ok: false; readonly motiv: string; readonly stiva?: string | undefined };

function inWorker<R>(cerere: CerereImport, semnal: AbortSignal | undefined, termenMs: number): Promise<R> {
  return new Promise((rezolva, respinge) => {
    let gata = false, pornit = false;
    const oprit = (motiv: string): Error => (pornit ? new ImportOprit(motiv) : new ImportNeincarcat(motiv));
    const w = new Worker(new URL('./lucratorImport.ts', import.meta.url), { type: 'module', name: 'import' });
    const anuleaza = (): void => { cade(new ImportAnulat()); };
    const termen = setTimeout(() => { cade(oprit(`citirea n-a răspuns în ${Math.round(termenMs / 1000)} s`)); }, termenMs);
    function termina(): void {
      gata = true;
      clearTimeout(termen);
      semnal?.removeEventListener('abort', anuleaza);
      w.terminate();
    }
    function cade(e: Error): void {
      if (gata) return;
      termina();
      respinge(e);
    }
    semnal?.addEventListener('abort', anuleaza);
    w.onmessage = (e: MessageEvent<Mesaj<R>>) => {
      if (gata) return;
      const m = e.data;
      if ('gata' in m) {
        pornit = true;
        return;
      }
      termina();
      if (m.ok) {
        rezolva(m.raspuns);
        return;
      }
      const greseala = new Error(m.motiv);
      if (m.stiva) greseala.stack = m.stiva;
      respinge(greseala);
    };
    w.onerror = (e) => { e.preventDefault(); cade(oprit(`workerul citirii a căzut: ${e.message || 'fără mesaj'}`)); };
    w.onmessageerror = () => { cade(oprit('workerul citirii a trimis un mesaj necitibil')); };
    w.postMessage(cerere);
  });
}

async function inProces<R>(cerere: CerereImport, semnal: AbortSignal | undefined): Promise<R> {
  const { raspundeImport } = await import('./calculImport.ts');
  const r = await raspundeImport(structuredClone(cerere));
  if (semnal?.aborted) throw new ImportAnulat();
  return structuredClone(r) as R;
}

/** O citire, în workerul ei (în Node, în proces). */
export function importInBazin<F extends CerereImport['fel']>(
  cerere: CerereImport & { readonly fel: F }, o: { readonly semnal?: AbortSignal | undefined; readonly termenMs?: number } = {},
): Promise<RaspunsImport[F]> {
  if (o.semnal?.aborted) return Promise.reject(new ImportAnulat());
  if (typeof __CNCVS2_CONSTRUIT__ === 'undefined' && typeof Worker === 'undefined') return inProces(cerere, o.semnal);
  return inWorker(cerere, o.semnal, o.termenMs ?? TERMEN_IMPORT_MS);
}
