/**
 * Bazinul modelului 3D (ADR 0350 §3, după bazinul reliefului, ADR 0310 §3): fiecare cerere are workerul ei, oprit la capăt
 * (la răspuns, la eroare, la anulare sau la termen). În Node (testele, fără `Worker`), același calcul rulează în proces,
 * prin aceeași graniță (`structuredClone`, cu transferul); în codul construit ramura aceea nu există
 * (`__CNCVS2_CONSTRUIT__`).
 */
import type { CerereModel, RaspunsModel } from './calculModel.ts';

/** Un calcul anulat (un fișier nou, fereastra închisă): nu e o defecțiune. */
export class ModelAnulat extends Error {
  override readonly name = 'ModelAnulat';
  constructor() { super('calculul modelului a fost anulat'); }
}

/** Workerul modelului a căzut sau a tăcut peste termen: o defecțiune, de trecut în jurnal. */
export class ModelCazut extends Error {
  override readonly name = 'ModelCazut';
}

/** Cât așteaptă bazinul un model: un STL de 5 milioane de triunghiuri se citește în câteva secunde, o bandă a câmpului la fel. */
export const TERMEN_MODEL_MS = 60_000;

type Raspuns = { readonly ok: true; readonly raspuns: RaspunsModel } | { readonly ok: false; readonly motiv: string };

function transferabile(c: CerereModel): ArrayBuffer[] {
  if (c.tip === 'citeste') return [c.fisier.buffer, ...Object.values(c.parti ?? {}).map((p) => p.buffer)];
  return [c.tip === 'vectori' ? c.plasa.buffer : c.retea.buffer];
}

function inWorker(cerere: CerereModel, semnal: AbortSignal | undefined, termenMs: number, transfera: boolean): Promise<RaspunsModel> {
  return new Promise((rezolva, respinge) => {
    let gata = false;
    const w = new Worker(new URL('./lucratorModel.ts', import.meta.url), { type: 'module', name: 'model' });
    const anuleaza = (): void => { cade(new ModelAnulat()); };
    const termen = setTimeout(() => { cade(new ModelCazut(`modelul n-a răspuns în ${Math.round(termenMs / 1000)} s`)); }, termenMs);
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
    w.onmessage = (e: MessageEvent<Raspuns>) => {
      if (gata) return;
      termina();
      if (e.data.ok) rezolva(e.data.raspuns);
      else respinge(new Error(e.data.motiv));
    };
    w.onerror = (e) => { e.preventDefault(); cade(new ModelCazut(`workerul modelului a căzut: ${e.message || 'fără mesaj'}`)); };
    w.onmessageerror = () => { cade(new ModelCazut('workerul modelului a trimis un mesaj necitibil')); };
    w.postMessage(cerere, transfera ? transferabile(cerere) : []);
  });
}

async function inProces(cerere: CerereModel, semnal: AbortSignal | undefined): Promise<RaspunsModel> {
  const { raspundeModel } = await import('./calculModel.ts');
  const primit = structuredClone(cerere);
  if (semnal?.aborted) throw new ModelAnulat();
  const r = await raspundeModel(primit);
  if (semnal?.aborted) throw new ModelAnulat();
  return structuredClone(r.raspuns, { transfer: r.transfer });
}

/**
 * Un calcul al modelului, în workerul lui (în Node, în proces). `transfera`: fișierul sau rețeaua trec în worker fără copie (cine
 * îi trimite nu-i mai folosește); altfel se copiază.
 */
export function modelInBazin(cerere: CerereModel, o: { readonly semnal?: AbortSignal; readonly termenMs?: number; readonly transfera?: boolean } = {}): Promise<RaspunsModel> {
  if (o.semnal?.aborted) return Promise.reject(new ModelAnulat());
  if (typeof __CNCVS2_CONSTRUIT__ === 'undefined' && typeof Worker === 'undefined') return inProces(cerere, o.semnal);
  return inWorker(cerere, o.semnal, o.termenMs ?? TERMEN_MODEL_MS, o.transfera === true);
}
