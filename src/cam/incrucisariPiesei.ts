/**
 * Încrucișările unei operații, pe fiecare copie a piesei de pe foaie (ADR 0306 §2, felia 16.B↑c-2): ce arată pânza când omul
 * le întoarce de mână („Inversează pe desen…”). Aceleași căi, în aceeași ordine și cu aceeași funcție ca lucrarea
 * (`planIncrucisari`, din `job.ts`): punctele de pe desen sunt chiar încrucișările tăiate. Alternarea e cea implicită, fără
 * inversări: pe ea pune modul pânzei punctele întoarse (în coordonatele piesei). Pur; rulează în workerul CAM.
 */
import { inversa } from '../geom/inversa.ts';
import { aplica, type Matrice } from '../geom/matrice.ts';
import type { Contur, Punct } from '../geom/contur.ts';
import type { Document } from '../model/document.ts';
import { matriceInstanta, type Taietura } from '../model/lume.ts';
import { ordineTaieturi } from '../model/ordineTaieturi.ts';
import { cuCoarde } from './canelura.ts';
import type { FormaRampa } from './caneluraAdancime.ts';
import { conturDeTaiat } from './contur.ts';
import { latimeLaFata, planIncrucisari, RAZA_INVERSARE } from './incrucisari.ts';
import { punctLa } from './parcurgere.ts';

/** O trecere pe desen: calea (indicele ei în ordinea operației), poziția s și direcția căii acolo (în lume, de lungime 1). */
export type TrecereDesen = { readonly cale: number; readonly s: number; readonly t: Punct };
/** O încrucișare pe desen, în lume, cu alternarea implicită (`sus`: trecerea de deasupra, fără inversări). */
export type IncrucisareDesen = { readonly punct: Punct; readonly treceri: readonly [TrecereDesen, TrecereDesen]; readonly sus: 0 | 1 };
/** O copie a piesei pe foaie: matricea instanței, căile tăiate (în lume) și încrucișările lor. */
export type CopieIncrucisari = {
  readonly instanta: string; readonly matrice: Matrice; readonly cai: readonly Contur[]; readonly incrucisari: readonly IncrucisareDesen[];
};
export type CerereIncrucisari = {
  readonly piesa: string; readonly operatie: string; readonly joc: number; readonly lungimeRampa: number; readonly forma?: FormaRampa | undefined;
};
/** `raza`: cât de departe poate fi un punct întors de încrucișarea pe care o întoarce (aceeași cu a lucrării). */
export type RezultatIncrucisariPiesei =
  | { readonly ok: true; readonly copii: readonly CopieIncrucisari[]; readonly raza: number }
  | { readonly ok: false; readonly motiv: string };

/** Direcția căii `c` în `s` (de lungime 1), sau (1, 0) unde nu se poate citi. */
function directie(c: Contur, s: number): Punct {
  const t = punctLa(c, s)?.t;
  const n = t ? Math.hypot(t.x, t.y) : 0;
  return t && n > 1e-12 ? { x: t.x / n, y: t.y / n } : { x: 1, y: 0 };
}

export function incrucisariPiesei(doc: Document, cerere: CerereIncrucisari, indexFoaie = 0): RezultatIncrucisariPiesei {
  const foaie = doc.foi[indexFoaie];
  if (!foaie) return { ok: false, motiv: 'foaia nu există' };
  // Ca lucrarea: tăieturile foii în ordinea programului, grupate pe copie; în fiecare, căile operației în ordinea lor.
  const pe = new Map<string, Taietura[]>();
  for (const t of ordineTaieturi(doc, indexFoaie)) {
    if (t.piesa !== cerere.piesa || t.operatie !== cerere.operatie) continue;
    pe.set(t.instanta, [...(pe.get(t.instanta) ?? []), t]);
  }
  const copii: CopieIncrucisari[] = [];
  for (const i of foaie.instante) {
    const lista = pe.get(i.id);
    if (i.piesa !== cerere.piesa || !lista || lista.length === 0) continue;
    const t0 = lista[0] as Taietura;
    const f = t0.scula.forma?.tip, coarde = f === 'v' || f === 'profil';
    const cai: Contur[] = [];
    for (const t of lista) {
      const r = conturDeTaiat(t);
      if (!r.ok) return { ok: false, motiv: `${t.idLume}: ${r.motiv}` };
      cai.push(coarde ? cuCoarde(r.contur) : r.contur);
    }
    const w = latimeLaFata(t0.scula, t0.adancime);
    const plan = planIncrucisari(cai, { joc: cerere.joc, lungimeRampa: cerere.lungimeRampa, forma: cerere.forma }, w, w / 2);
    if (!plan.ok) return { ok: false, motiv: `${t0.idLume}: ${plan.motiv}` };
    copii.push({
      instanta: i.id, matrice: matriceInstanta(i), cai,
      incrucisari: plan.incrucisari.map((x) => ({
        punct: x.punct, sus: x.sus,
        treceri: [
          { ...x.treceri[0], t: directie(cai[x.treceri[0].cale] as Contur, x.treceri[0].s) },
          { ...x.treceri[1], t: directie(cai[x.treceri[1].cale] as Contur, x.treceri[1].s) },
        ] as const,
      })),
    });
  }
  return { ok: true, copii, raza: RAZA_INVERSARE };
}

/** Punctul unei încrucișări a copiei, în coordonatele piesei (unde îl ține documentul). */
export function inPiesa(copie: Pick<CopieIncrucisari, 'matrice'>, p: Punct): Punct {
  // Matricea unei instanțe e o rotație cu o mutare: are mereu inversă.
  return aplica(inversa(copie.matrice) as Matrice, p);
}

/** Punctul piesei `q`, în lume, pe copia dată. */
export function inLume(copie: Pick<CopieIncrucisari, 'matrice'>, q: Punct): Punct {
  return aplica(copie.matrice, q);
}
