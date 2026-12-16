/**
 * Desenul unui relief (ADR 0310 §7), adus la cerere de `reliefDesen.ts`: straturile citite din baza reliefurilor, compuse și
 * umbrite în workerul reliefului (octeții dalelor trec acolo fără copie). Un strat din formă care lipsește se reface din rețeta
 * lui (ADR 0325 §1, felia 19.1↑c).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { CerereRelief, ConturReliefRaspuns, HartaDesen, RefuzRelief } from '../jobs/calculRelief.ts';
import type { CerereContur } from '../jobs/conturRelief.ts';
import type { FormaRelief } from '../model/document.ts';
import type { NumereAnaliza } from '../relief/analiza.ts';
import type { MasuraRelief } from '../relief/masura.ts';
import type { Umbrit } from '../relief/umbrire.ts';
import { citesteSauReface } from './reliefReteta.ts';
import { citesteStrat } from './reliefStocare.ts';

/** Un relief desenat: imaginea umbrită și Z-ul compusului (null: toate celulele goale). */
export type DesenFacut = { readonly umbrit: Umbrit; readonly z: { readonly min: number; readonly max: number } | null };

/** Câte desene se țin: fiecare are cel mult 2048² px (16 MB). */
export const DESENE_TINUTE = 12;

type Straturi = Extract<CerereRelief, { tip: 'desen' }>['straturi'];

/**
 * Pură: cererea desenului pentru workerul reliefului; o felie (ADR 0394 §4, felia 21.C↑c-3) se desenează pe fereastra ei z′.
 */
export function cerereDesen(f: FormaRelief, straturi: Straturi, harta: HartaDesen | null): Extract<CerereRelief, { tip: 'desen' }> {
  return { tip: 'desen', nx: f.nx, ny: f.ny, celula: f.celula, straturi, ...(harta ? { harta } : {}), ...felieCerere(f) };
}

/** Pură: cererea numerelor analizei; pe o felie, ale ferestrei ei z′ (felia 21.C↑c-3). */
export function cerereAnaliza(f: FormaRelief, straturi: Straturi, prag: number | null): Extract<CerereRelief, { tip: 'analiza' }> {
  return { tip: 'analiza', nx: f.nx, ny: f.ny, celula: f.celula, straturi, prag, ...felieCerere(f) };
}

function felieCerere(f: FormaRelief): { readonly felie?: { readonly jos: number; readonly sus: number } } {
  return f.felie ? { felie: { jos: f.felie.jos, sus: f.felie.sus } } : {};
}

/** Straturile vizibile ale reliefului, citite din browser (cele din formă, refăcute din rețetă), ori null dacă unul lipsește. */
async function straturiVizibile(f: FormaRelief) {
  const straturi = [];
  for (const s of f.straturi) {
    if (!s.vizibil) continue;
    // Un strat din formă lipsă se reface din rețeta lui (ADR 0325 §1), cu aceeași hartă; altfel, lipsă.
    const st = s.reteta ? await citesteSauReface(f, s) : await citesteStrat(s.dale);
    if (!st) return null;
    straturi.push({ mod: s.mod, vizibil: true, harta: st.text, octeti: st.octeti });
  }
  return straturi;
}

/**
 * Imaginea reliefului (umbrită, sau harta înălțimilor ori a pantelor, ADR 0325 §6) și Z-ul compusului, ori null dacă un strat
 * vizibil lipsește din browser (șters, ori un proiect adus din alt browser).
 */
export async function deseneazaRelief(f: FormaRelief, harta: HartaDesen | null = null): Promise<DesenFacut | null> {
  const straturi = await straturiVizibile(f);
  if (!straturi) return null;
  const r = await reliefInBazin(cerereDesen(f, straturi, harta), { transfera: true });
  return r.ok && r.tip === 'desen' ? { umbrit: r.umbrit, z: r.z } : null;
}

/** Numerele analizei reliefului (ADR 0325 §6), cu pragul pantei, ori null dacă un strat vizibil lipsește din browser. */
export async function analizeazaRelief(f: FormaRelief, prag: number | null): Promise<NumereAnaliza | null> {
  const straturi = await straturiVizibile(f);
  if (!straturi) return null;
  const r = await reliefInBazin(cerereAnaliza(f, straturi, prag), { transfera: true });
  return r.ok && r.tip === 'analiza' ? r.numere : null;
}

/**
 * Suprafața, volumul și lemnul scos ale reliefului (ADR 0325 §7): ale compusului și ale fiecărui strat vizibil, în ordinea
 * straturilor din document, cu fața plăcii la vârf sau la planul zero ales; null dacă un strat vizibil lipsește din browser.
 */
export async function masoaraRelief(f: FormaRelief, planZero: number | undefined): Promise<{ readonly relief: MasuraRelief; readonly straturi: readonly MasuraRelief[] } | null> {
  const straturi = await straturiVizibile(f);
  if (!straturi) return null;
  // Pe o felie, măsura ferestrei ei z′ (felia 21.C↑c-5), ca lucrarea.
  const r = await reliefInBazin({
    tip: 'masura', nx: f.nx, ny: f.ny, celula: f.celula, straturi, ...(planZero === undefined ? {} : { planZero }), ...felieCerere(f),
  }, { transfera: true });
  return r.ok && r.tip === 'masura' ? { relief: r.relief, straturi: r.straturi } : null;
}

/**
 * Conturul reliefului (ADR 0328, felia 19.1↑m-2) pe un interval de înălțime sau din baghetă, în milimetrii elementului, pe
 * înălțimile compusului (cele din panou, nu ale ferestrei unei felii); null dacă un strat vizibil lipsește din browser.
 */
export async function conturRelief(f: FormaRelief, cerere: CerereContur): Promise<ConturReliefRaspuns | RefuzRelief | null> {
  const straturi = await straturiVizibile(f);
  if (!straturi) return null;
  const r = await reliefInBazin({ tip: 'contur', nx: f.nx, ny: f.ny, celula: f.celula, straturi, cerere }, { transfera: true });
  return r.ok ? (r.tip === 'contur' ? r : { ok: false, cod: 'contur', detaliu: r.tip }) : r;
}

/**
 * Pură: harta desenelor cu cele noi adăugate la capăt; peste plafon, pleacă cele mai vechi pe care nu le mai folosește foaia
 * (`folosite`: cele de pe foaie rămân oricâte ar fi, altfel s-ar recalcula una pe alta la nesfârșit).
 */
export function cuPlafon<V>(
  h: ReadonlyMap<string, V>, noi: ReadonlyArray<readonly [string, V]>, folosite: ReadonlySet<string>, plafon = DESENE_TINUTE,
): Map<string, V> {
  const m = new Map(h);
  for (const [k, v] of noi) { m.delete(k); m.set(k, v); }
  for (const k of [...m.keys()]) {
    if (m.size <= plafon) break;
    if (!folosite.has(k)) m.delete(k);
  }
  return m;
}
