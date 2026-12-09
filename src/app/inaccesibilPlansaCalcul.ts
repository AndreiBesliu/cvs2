/**
 * Judecata hărții „Unde nu ajunge freza” de pe planșă (ADR 0393 §4, felia 21.B↑e), adusă la cerere de `inaccesibilPlansa.ts`,
 * doar cu comutatorul pornit și cu un relief sau un model pe foaie. Aceeași cu a vederii 3D (`judecaModel`, `judecaRelief`, din
 * aceeași memorie: ce s-a socotit acolo nu se mai socotește aici), redusă cât latura să fie cel mult `LATURA_HARTA`.
 */
import type { Document } from '../model/document.ts';
import { ModelAnulat } from '../jobs/bazinModel.ts';
import { modeleDeJudecat, type ModelDeJudecat } from './inaccesibileCalcul.ts';
import { judecaModel, judecaRelief, type RestBanda } from './inaccesibileModel.ts';
import { factorModel, type StocareModel } from './modelRelief.ts';
import { citesteDale, citesteHarta } from './reliefStocare.ts';
import { LATURA_HARTA, mascaModelPlansa, mascaPlansa, type LocPlansa, type MascaPlansa } from './inaccesibilPlansa.ts';

const STOCARE: StocareModel = { harta: (a) => citesteHarta(a), dale: (a) => citesteDale(a) };

/** Banda restului, în workerul CAM: bazinul stă în bucata calculului exportului, adusă abia când e o freză de judecat. */
const banda = async (): Promise<RestBanda> => (await import('../ui/actiuniExportCalcul.ts')).restulFrezelor;

/** Locurile de judecat ale foii, fiecare o dată (ca în vederea 3D): modelele toate, reliefurile doar cu o finisare. */
export function deJudecatPlansa(doc: Document, locuri: readonly LocPlansa[], indexFoaie: number): ModelDeJudecat<LocPlansa>[] {
  return modeleDeJudecat(doc, locuri, indexFoaie);
}

/** Cheia măștii unui loc: câmpul (sau compusul), scara și frezele de calcul; nu numărul T și nu instanțele. */
export function cheieMasca(x: ModelDeJudecat<LocPlansa>): string {
  return JSON.stringify([x.cheie, x.s, x.freze]);
}

/** Cheia locurilor foii: fiecare loc cu cheia măștii lui. */
export function cheiePlansa(lista: readonly ModelDeJudecat<LocPlansa>[]): string {
  return JSON.stringify(lista.map((x) => [x.r.slot, cheieMasca(x)]));
}

/** O anulare (calculul nu mai trebuie): nu se raportează. */
export const anulat = (e: unknown): boolean => e instanceof ModelAnulat;

/** Măștile ținute, după cheie (null: judecate, fără nimic de arătat), cele mai noi la urmă. */
const TINUTE = new Map<string, MascaPlansa | null>();
const TINUTE_MAXIM = 32;

function tine(cheie: string, m: MascaPlansa | null): void {
  TINUTE.delete(cheie);
  TINUTE.set(cheie, m);
  for (const k of TINUTE.keys()) {
    if (TINUTE.size <= TINUTE_MAXIM) break;
    TINUTE.delete(k);
  }
}

/** Golește măștile ținute (probele). */
export function golesteMastiPlansa(): void {
  TINUTE.clear();
}

/**
 * Măștile locurilor, după loc; un loc fără nimic de arătat, cu datele lipsă din browser ori cu câmpul care n-a putut fi făcut
 * nu are mască (pe planșă rămâne doar imaginea lui). O anulare e respinsă cu `ModelAnulat`.
 */
export async function mastiPlansa(lista: readonly ModelDeJudecat<LocPlansa>[], semnal?: AbortSignal): Promise<Map<string, MascaPlansa>> {
  const rez = new Map<string, MascaPlansa>();
  for (const x of lista) {
    const cheie = cheieMasca(x);
    if (TINUTE.has(cheie)) {
      const t = TINUTE.get(cheie);
      if (t) rez.set(x.r.slot, t);
      continue;
    }
    if (x.r.fel === 'relief') {
      // Relieful: doar „prea îngust”, cu freza în mm adevărați și celula de pe foaie (felia 21.B↑d).
      const f = x.r.forma, k = factorModel(f.nx, f.ny, LATURA_HARTA);
      const j = await judecaRelief({ forma: f, s: x.s, freze: x.freze }, k, STOCARE, await banda(), semnal);
      if (semnal?.aborted) throw new ModelAnulat();
      if (j === 'lipsa' || j === null) continue;
      const m = mascaPlansa(cheie, j.m, Math.ceil(f.nx / k), Math.ceil(f.ny / k), k, f.celula);
      tine(cheie, m);
      if (m) rez.set(x.r.slot, m);
      continue;
    }
    const j = await judecaModel({ forma: x.r.forma, s: x.s, freze: x.freze, cheie: x.cheie }, (nx, ny) => factorModel(nx, ny, LATURA_HARTA), banda, semnal);
    if (semnal?.aborted) throw new ModelAnulat();
    if (j === 'lipsa' || j === null) continue;
    const m = mascaModelPlansa(cheie, j, x.r.forma.celula);
    // Fără ascuns (rețeaua lipsă), masca nu se ține: când rețeaua vine, se socotește din nou.
    if (!j.lipsa) tine(cheie, m);
    if (m) rez.set(x.r.slot, m);
  }
  return rez;
}
