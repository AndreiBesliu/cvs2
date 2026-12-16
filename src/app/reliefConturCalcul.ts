/**
 * „Contur din relief” (ADR 0328, felia 19.1↑m-2), adus la primul clic din panou: relieful ales (elementul `nod` al instanței
 * `instanta`, pe foaia `idFoaie`), conturul lui din workerul reliefului, în milimetrii elementului, apoi dus pe foaie prin
 * matricea elementului (`formeContur`). Piesa nouă o pune acțiunea `foaie.contur-relief`. Abaterea spusă e cea de pe foaie (a
 * grilei, înmulțită cu scara reliefului). Bagheta (felia 19.1↑m-3) dă punctul apăsat pe foaie: celula de sub el o află
 * `celulaDinPunct`.
 */
import type { CerereContur } from '../jobs/conturRelief.ts';
import type { Document, FormaDoc } from '../model/document.ts';
import { doarFoaia } from '../model/foi.ts';
import { elementeFoaie } from '../model/lume.ts';
import { celulaDinPunct, formeContur } from './conturReliefForme.ts';
import { conturRelief } from './reliefDesenCalcul.ts';

export type FelRefuzContur = 'interval' | 'toleranta' | 'punct' | 'gol' | 'prea-multe' | 'lipsa' | 'eroare';

export type ConturDinRelief =
  | { readonly ok: true; readonly forme: readonly FormaDoc[]; readonly abatere: number }
  | { readonly ok: false; readonly fel: FelRefuzContur; readonly motiv?: string };

const CODURI: ReadonlySet<string> = new Set(['interval', 'toleranta', 'punct', 'gol', 'prea-multe']);

/** Bagheta (felia 19.1↑m-3): pe lângă cererea conturului, punctul apăsat pe foaie și toleranța (mm). */
export type CerereDinPanza = CerereContur | { readonly fel: 'punct'; readonly x: number; readonly y: number; readonly toleranta: number };

export async function conturDinRelief(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, c: CerereDinPanza,
): Promise<ConturDinRelief> {
  const el = elementeFoaie(doarFoaia(doc, idFoaie), 0).find((e) => e.instanta === instanta && e.nod === nod);
  if (!el || el.forma.tip !== 'relief') return { ok: false, fel: 'eroare', motiv: `${instanta}/${nod} nu e un relief pe foaie` };
  let cerere: CerereContur;
  if (c.fel === 'punct') {
    // Bagheta: celula de sub punct, prin inversa matricei; în afara reliefului, refuzul „punct”.
    const k = celulaDinPunct(c, el.matrice, el.forma);
    if (!k) return { ok: false, fel: 'punct' };
    cerere = { fel: 'bagheta', i: k.i, j: k.j, toleranta: c.toleranta };
  } else cerere = c;
  const r = await conturRelief(el.forma, cerere);
  if (r === null) return { ok: false, fel: 'lipsa' };
  if (!r.ok) {
    const d = r.detaliu ?? '';
    return r.cod === 'contur' && CODURI.has(d) ? { ok: false, fel: d as FelRefuzContur } : { ok: false, fel: 'eroare', motiv: d || r.cod };
  }
  const m = el.matrice, scara = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  return { ok: true, forme: formeContur(r.contururi, m), abatere: r.abatere * scara };
}
