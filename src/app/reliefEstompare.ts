/**
 * Estomparea (ADR 0325 §5, felia 19.1↑h-2), adusă la primul clic din panou: masca liniară sau radială (reperele pe foaie, cu
 * valorile implicite din chenarul reliefului când omul nu le scrie) sau între contururi (vectorii aleși alături de relief: întreg
 * pe ceilalți, șters pe ultimul ales, duși în grila reliefului ca la stratul din formă), în workerul reliefului, păstrată în baza
 * reliefurilor. Masca e un strat nou, în modul „înmulțește”, copt, pus chiar deasupra stratului de estompat.
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { Contur } from '../geom/conturBaza.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import { doarFoaia } from '../model/foi.ts';
import { conturElement, esteContur } from '../model/forme.ts';
import { elementeFoaie } from '../model/lume.ts';
import { cuStratNou, mutaStrat } from '../model/straturiRelief.ts';
import type { Estompare, PunctFoaie } from '../relief/estompare.ts';
import { contururiPeGrila } from '../relief/formaPeGrila.ts';
import { pastreazaStrat } from './reliefStocare.ts';

/** Ce alege omul în panou; un reper lipsă ia valoarea implicită din chenarul reliefului. */
export type AlegereEstompare =
  | { readonly fel: 'liniara'; readonly a?: PunctFoaie; readonly b?: PunctFoaie; readonly intoarce: boolean }
  | { readonly fel: 'radiala'; readonly centru?: PunctFoaie; readonly plina: number; readonly raza?: number; readonly intoarce: boolean }
  | { readonly fel: 'contururi'; readonly intoarce: boolean };

export type EstompareFacuta =
  | { readonly ok: true; readonly forma: FormaRelief }
  | { readonly ok: false; readonly fel: 'plin' | 'contururi' | 'neuniform' | 'forma' | 'eroare'; readonly motiv?: string };

/**
 * Masca pe elementul-relief `nod` al instanței `instanta` (pe foaia `idFoaie`, lipsă: prima), deasupra stratului `deasupra`, cu
 * numele `nume`; pentru „între contururi”, vectorii instanțelor `alese` (în ordinea alegerii; ultimul e conturul unde se șterge).
 * Liniară, implicit: de la mijlocul laturii din stânga a reliefului la cel al laturii din dreapta; radială, implicit: din centrul
 * reliefului, până la jumătatea laturii mai mici.
 */
export async function estompeazaRelief(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, alese: readonly string[], deasupra: string,
  o: AlegereEstompare, nume: string,
): Promise<EstompareFacuta> {
  const lume = elementeFoaie(doarFoaia(doc, idFoaie), 0), el = lume.find((e) => e.instanta === instanta && e.nod === nod);
  if (!el || el.forma.tip !== 'relief') return { ok: false, fel: 'eroare', motiv: `${instanta}/${nod} nu e un relief pe foaie` };
  const f = el.forma, m = el.matrice, W = f.nx * f.celula, H = f.ny * f.celula;
  if (!cuStratNou(f, { dale: '', nume }) || !f.straturi.some((s) => s.id === deasupra)) return { ok: false, fel: 'plin' };
  const pe = (u: number, v: number): PunctFoaie => ({ x: m.a * u + m.c * v + m.e, y: m.b * u + m.d * v + m.f });
  let r;
  if (o.fel === 'contururi') {
    const vectori = alese.filter((id) => id !== instanta);
    if (vectori.length < 2) return { ok: false, fel: 'contururi' };
    const ultim = vectori[vectori.length - 1]!, grup = (sel: (id: string) => boolean): Contur[] =>
      lume.filter((e) => sel(e.instanta) && vectori.includes(e.instanta)).filter(esteContur).map(conturElement).filter((c) => c.inchis);
    const c1 = grup((id) => id !== ultim), c2 = grup((id) => id === ultim);
    if (c1.length === 0 || c2.length === 0) return { ok: false, fel: 'contururi' };
    const g1 = contururiPeGrila(c1, m), g2 = contururiPeGrila(c2, m);
    if (!g1.ok || !g2.ok) return { ok: false, fel: 'neuniform' };
    r = await reliefInBazin({
      tip: 'estompare-contururi', nx: f.nx, ny: f.ny, celula: f.celula, celulaFoaie: f.celula * g1.scara,
      contururi1: g1.contururi, contururi2: g2.contururi, intoarce: o.intoarce,
    });
  } else {
    const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    const e: Estompare = o.fel === 'liniara'
      ? { fel: 'liniara', a: o.a ?? pe(0, H / 2), b: o.b ?? pe(W, H / 2), intoarce: o.intoarce }
      : { fel: 'radiala', centru: o.centru ?? pe(W / 2, H / 2), plina: o.plina, raza: o.raza ?? (s * Math.min(W, H)) / 2, intoarce: o.intoarce };
    r = await reliefInBazin({ tip: 'estompare', nx: f.nx, ny: f.ny, celula: f.celula, matrice: m, estompare: e });
  }
  if (!r.ok) return { ok: false, fel: r.cod === 'forma' ? 'forma' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'din-imagine') return { ok: false, fel: 'eroare', motiv: r.tip };
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  let nou = cuStratNou(f, { dale: r.amprenta, nume, mod: 'inmulteste' });
  if (!nou) return { ok: false, fel: 'plin' };
  // Stratul nou e sus; coboară până chiar deasupra stratului de estompat.
  const id = nou.straturi[nou.straturi.length - 1]!.id;
  while (nou.straturi[nou.straturi.findIndex((x) => x.id === id) - 1]?.id !== deasupra) {
    const jos = mutaStrat(nou, id, 'jos');
    if (!jos) break;
    nou = jos;
  }
  return { ok: true, forma: nou };
}
