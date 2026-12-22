/**
 * Bara de context a Transformării în Clasic (ADR 0254 §2, felia 28.2↑-5), pe hârtie: lățimea, înălțimea și rotirea scrise
 * devin o transformare a selecției, față de ancora ei. Pură: modulul editării o aplică prin `document.transforma`, cu
 * aceleași refuzuri ca mânerele.
 */
import { citesteNumar } from '../ui/numar.ts';

/** Cutia selecției, în mm. */
export type MarimeCutie = { readonly latime: number; readonly inaltime: number };

/** Ce iese din câmpuri: o scalare, o rotire sau motivul refuzului (cheia mesajului). */
export type DinContext =
  | { readonly ok: true; readonly fel: 'scalare'; readonly sx: number; readonly sy: number }
  | { readonly ok: true; readonly fel: 'rotire'; readonly unghi: number }
  | { readonly ok: false; readonly motiv: 'context.numar' | 'context.zero' | 'context.plata' | 'context.nimic' };

/** Mărimea cea mai mică scrisă, în mm: sub ea, o formă ar dispărea (ca la mânere, care nu scalează sub 0,001 mm). */
export const MARIME_MINIMA = 0.001;

/** Mărimea cum o arată câmpul: rotunjită la două zecimale (felia 28.2↑-33, recenzia lui -5). */
export const aratata = (x: number): number => Math.round(x * 100) / 100;

/**
 * Scalarea din lățimea sau înălțimea scrisă (`camp`). Cu lacătul închis, cealaltă latură urmează în aceeași proporție
 * (sx = sy); deschis, doar latura scrisă se schimbă. O latură plată a cutiei (o linie dreaptă, orizontală sau verticală)
 * nu se poate scala pe axa ei: o valoare scrisă acolo se refuză, nu se împarte la zero.
 */
export function scalareDinMarime(cutie: MarimeCutie, camp: 'latime' | 'inaltime', text: string, lacat: boolean): DinContext {
  const v = citesteNumar(text);
  if (v === null || !Number.isFinite(v)) return { ok: false, motiv: 'context.numar' };
  if (v < MARIME_MINIMA) return { ok: false, motiv: 'context.zero' };
  const vechi = camp === 'latime' ? cutie.latime : cutie.inaltime;
  if (!(vechi >= MARIME_MINIMA)) return { ok: false, motiv: 'context.plata' };
  // „Aceeași valoare” e cea arătată în câmp (două zecimale, `textMarime`): 100,004 se vede „100”, deci „100” nu schimbă nimic.
  if (v === aratata(vechi)) return { ok: false, motiv: 'context.nimic' };
  const f = v / vechi;
  if (f === 1) return { ok: false, motiv: 'context.nimic' };
  if (lacat) return { ok: true, fel: 'scalare', sx: f, sy: f };
  return camp === 'latime' ? { ok: true, fel: 'scalare', sx: f, sy: 1 } : { ok: true, fel: 'scalare', sx: 1, sy: f };
}

/**
 * Rotirea scrisă, în grade, cu semn (pozitivă: în sens trigonometric, ca rotirea din panou). 0 sau un multiplu de 360 nu
 * schimbă nimic; o valoare se aduce în (−360, 360).
 */
export function rotireDinText(text: string): DinContext {
  const v = citesteNumar(text, true);
  if (v === null || !Number.isFinite(v)) return { ok: false, motiv: 'context.numar' };
  const u = v % 360;
  if (u === 0) return { ok: false, motiv: 'context.nimic' };
  return { ok: true, fel: 'rotire', unghi: u };
}
