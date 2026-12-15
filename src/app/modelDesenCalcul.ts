/**
 * Desenul unui model 3D pe planșă (ADR 0350 §8, felia 20.1↑c-7), adus la cerere de `modelDesen.ts`: rețeaua citită din baza
 * modelelor, câmpul conservativ și umbrirea în workerul modelului, ca în fereastra „Model 3D” (aceeași previzualizare).
 */
import { modelInBazin } from '../jobs/bazinModel.ts';
import type { CerereModel } from '../jobs/calculModel.ts';
import type { FormaModel } from '../model/document.ts';
import { reteaDinOcteti, type Retea } from '../model3d/retea.ts';
import type { Umbrit } from '../relief/umbrire.ts';
import { citesteRetea } from './modelStocare.ts';

export { cuPlafon } from './reliefDesenCalcul.ts';

/** Un model desenat: imaginea umbrită și celula ei (cea a previzualizării, cel puțin celula modelului). */
export type DesenModel = { readonly umbrit: Umbrit; readonly celula: number };

/** Pură: cererea previzualizării; o felie (ADR 0394 §4, felia 21.C↑c-3) se umbrește pe fereastra ei z′. */
export function cererePreviz(f: FormaModel, retea: Retea): Extract<CerereModel, { tip: 'previzualizare' }> {
  const felie = f.felie ? { felie: { jos: f.felie.jos, sus: f.felie.sus } } : {};
  return { tip: 'previzualizare', retea, asezare: f.asezare, celula: f.celula, ...felie };
}

/** Imaginea umbrită a modelului, ori null dacă rețeaua lipsește din browser (ori octeții ei nu mai sunt ai unei rețele). */
export async function deseneazaModel(f: FormaModel): Promise<DesenModel | null> {
  const o = await citesteRetea(f.retea);
  const retea = o ? reteaDinOcteti(o) : null;
  if (!retea) return null;
  const r = await modelInBazin(cererePreviz(f, retea), { transfera: true });
  return r.tip === 'previzualizare' && r.ok ? { umbrit: r.umbrit, celula: r.celulaPreviz } : null;
}
