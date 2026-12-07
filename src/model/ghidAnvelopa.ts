/** Ghidurile anvelopei (ADR 0184), citite din elementele unei instanțe: comun conversiei și textului în anvelopă (felia 10.6↑b). */
import type { Contur } from '../geom/contur.ts';
import { faraContur } from './document.ts';
import { conturElement, esteContur } from './forme.ts';
import type { ElementLume } from './lume.ts';

/**
 * Conturul unui ghid: elementele unei instanțe (pe foaie) trebuie să fie o singură formă cu contur (reliefurile și modelele nu
 * contează); altfel null (refuzul `ghid`). Comun conversiei și textului în anvelopă.
 */
export function conturGhid(es: readonly ElementLume[]): Contur | null {
  const cu = es.filter((e) => !faraContur(e.forma));
  const e0 = cu[0];
  if (cu.length !== 1 || !e0 || !esteContur(e0)) return null;
  try {
    return conturElement(e0);
  } catch {
    return null;
  }
}
