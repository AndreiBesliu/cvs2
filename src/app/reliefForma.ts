/**
 * Stratul din formă (ADR 0325 §1, felia 19.1↑b), adus la primul clic din panou: contururile închise ale vectorilor aleși, de pe
 * foaia activă, duse în grila reliefului ales la scara foii (`contururiPeGrila`), apoi, în workerul reliefului, înălțimea
 * profilului după distanța exactă la contur (`din-forma`), păstrată în baza reliefurilor. Rezultatul e forma nouă a reliefului,
 * cu stratul vizibil deasupra celorlalte, în modul ales: se taie de îndată (prin compus). Stratul ține rețeta lui (felia 19.1↑c).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { ParametriForma } from '../jobs/calculRelief.ts';
import type { Document, FormaRelief, ModRelief } from '../model/document.ts';
import { doarFoaia } from '../model/foi.ts';
import { conturElement, esteContur } from '../model/forme.ts';
import { elementeFoaie } from '../model/lume.ts';
import { cuStratNou } from '../model/straturiRelief.ts';
import { contururiPeGrila } from '../relief/formaPeGrila.ts';
import { formaDinReteta, retetaForma } from '../relief/reteta.ts';
import { pastreazaStrat } from './reliefStocare.ts';

export type StratDinForma =
  | { readonly ok: true; readonly forma: FormaRelief; readonly contururi: number; readonly deschise: number }
  | { readonly ok: false; readonly fel: 'fara-forme' | 'plin' | 'neuniform' | 'forma' | 'eroare'; readonly motiv?: string };

/**
 * Stratul din formă pe elementul-relief `nod` al instanței `instanta`, din vectorii instanțelor `alese` (ale foii `idFoaie`,
 * lipsă: prima), cu profilul și modul date; sau de ce nu se poate: niciun contur închis, relieful plin de straturi, o matrice
 * care nu e similitudine, un profil greșit sau o regiune fără nicio celulă.
 */
export async function stratDinForma(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, alese: readonly string[],
  parametri: ParametriForma, mod: ModRelief, nume: string,
): Promise<StratDinForma> {
  const d = doarFoaia(doc, idFoaie), ale = new Set(alese), lume = elementeFoaie(d, 0);
  const el = lume.find((e) => e.instanta === instanta && e.nod === nod);
  if (!el || el.forma.tip !== 'relief') return { ok: false, fel: 'eroare', motiv: `${instanta}/${nod} nu e un relief pe foaie` };
  const f = el.forma;
  if (!cuStratNou(f, { dale: '', nume })) return { ok: false, fel: 'plin' };
  const contururi = lume.filter((e) => ale.has(e.instanta)).filter(esteContur).map(conturElement);
  const inchise = contururi.filter((c) => c.inchis);
  if (inchise.length === 0) return { ok: false, fel: 'fara-forme' };
  const g = contururiPeGrila(inchise, el.matrice);
  if (!g.ok) return { ok: false, fel: 'neuniform' };
  // Rețeta (ADR 0325 §1, felia 19.1↑c) e chiar ce intră în worker: refăcută oriunde, dă aceeași hartă.
  const reteta = retetaForma(g.contururi, f.celula * g.scara, parametri);
  const r = await reliefInBazin({ tip: 'din-forma', nx: f.nx, ny: f.ny, celula: f.celula, ...formaDinReteta(reteta) });
  if (!r.ok) return { ok: false, fel: r.cod === 'forma' ? 'forma' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'din-imagine') return { ok: false, fel: 'eroare', motiv: r.tip };
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  const nou = cuStratNou(f, { dale: r.amprenta, nume, mod, vizibil: true, reteta });
  return nou ? { ok: true, forma: nou, contururi: inchise.length, deschise: contururi.length - inchise.length } : { ok: false, fel: 'plin' };
}
