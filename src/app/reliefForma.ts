/**
 * Stratul din formă (ADR 0325 §1, felia 19.1↑b), adus la primul clic din panou: contururile închise ale vectorilor aleși, de pe
 * foaia activă, duse în grila reliefului ales la scara foii (`contururiPeGrila`), apoi, în workerul reliefului, înălțimea
 * profilului după distanța exactă la contur (`din-forma`), păstrată în baza reliefurilor. Rezultatul e forma nouă a reliefului,
 * cu stratul vizibil deasupra celorlalte, în modul ales: se taie de îndată (prin compus). Stratul ține rețeta lui (felia 19.1↑c).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { ParametriForma } from '../jobs/calculRelief.ts';
import type { Contur } from '../geom/conturBaza.ts';
import type { Document, FormaRelief, ModRelief } from '../model/document.ts';
import { doarFoaia } from '../model/foi.ts';
import { conturElement, esteContur } from '../model/forme.ts';
import { elementeFoaie } from '../model/lume.ts';
import { cuStratNou } from '../model/straturiRelief.ts';
import { contururiPeGrila } from '../relief/formaPeGrila.ts';
import { cuParametri, formaDinReteta, retetaForma } from '../relief/reteta.ts';
import { pastreazaStrat } from './reliefStocare.ts';

export type StratDinForma =
  /** `raza`: cu raza din grosime (relieful din text), raza rotunjitului folosită, cea din rețetă. */
  | { readonly ok: true; readonly forma: FormaRelief; readonly contururi: number; readonly deschise: number; readonly raza?: number }
  | { readonly ok: false; readonly fel: 'fara-forme' | 'plin' | 'neuniform' | 'forma' | 'eroare'; readonly motiv?: string };

/**
 * Relieful ales (elementul `nod` al instanței `instanta`, pe foaia `idFoaie`, lipsă: prima) și contururile închise ale vectorilor
 * instanțelor `alese`, duse în grila lui la scara foii; sau de ce nu se poate. Comun stratului din formă și lui Zero (19.1↑d).
 */
export function reliefSiContururi(doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, alese: readonly string[]):
  | { readonly ok: true; readonly forma: FormaRelief; readonly contururi: readonly Contur[]; readonly scara: number; readonly inchise: number; readonly deschise: number }
  | { readonly ok: false; readonly fel: 'fara-forme' | 'neuniform' | 'eroare'; readonly motiv?: string } {
  const d = doarFoaia(doc, idFoaie), ale = new Set(alese), lume = elementeFoaie(d, 0);
  const el = lume.find((e) => e.instanta === instanta && e.nod === nod);
  if (!el || el.forma.tip !== 'relief') return { ok: false, fel: 'eroare', motiv: `${instanta}/${nod} nu e un relief pe foaie` };
  const contururi = lume.filter((e) => ale.has(e.instanta)).filter(esteContur).map(conturElement);
  const inchise = contururi.filter((c) => c.inchis);
  if (inchise.length === 0) return { ok: false, fel: 'fara-forme' };
  const g = contururiPeGrila(inchise, el.matrice);
  if (!g.ok) return { ok: false, fel: 'neuniform' };
  return { ok: true, forma: el.forma, contururi: g.contururi, scara: g.scara, inchise: inchise.length, deschise: contururi.length - inchise.length };
}

/**
 * Stratul din formă pe elementul-relief `nod` al instanței `instanta`, din vectorii instanțelor `alese` (ale foii `idFoaie`,
 * lipsă: prima), cu profilul și modul date; sau de ce nu se poate: niciun contur închis, relieful plin de straturi, o matrice
 * care nu e similitudine, un profil greșit sau o regiune fără nicio celulă. Cu `razaDinGrosime` (relieful din text, ADR 0325
 * §3, 4a), raza rotunjitului e jumătate din grosimea cea mai mare a regiunii, dată de worker.
 */
export async function stratDinForma(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, alese: readonly string[],
  parametri: ParametriForma, mod: ModRelief, nume: string, razaDinGrosime = false,
): Promise<StratDinForma> {
  const a = reliefSiContururi(doc, idFoaie, instanta, nod, alese);
  if (!a.ok) return a;
  const f = a.forma, g = a;
  if (!cuStratNou(f, { dale: '', nume })) return { ok: false, fel: 'plin' };
  // Rețeta (ADR 0325 §1, felia 19.1↑c) e chiar ce intră în worker: refăcută oriunde, dă aceeași hartă.
  const prima = retetaForma(g.contururi, f.celula * g.scara, parametri), dinGrosime = razaDinGrosime && parametri.profil.fel === 'rotunjit';
  const r = await reliefInBazin({ tip: 'din-forma', nx: f.nx, ny: f.ny, celula: f.celula, ...formaDinReteta(prima), ...(dinGrosime ? { razaDinGrosime: true } : {}) });
  if (!r.ok) return { ok: false, fel: r.cod === 'forma' ? 'forma' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'din-imagine') return { ok: false, fel: 'eroare', motiv: r.tip };
  // Cu raza din grosime, rețeta ține raza folosită (D), ca număr: rotunjitul cu raza D scrisă dă, bit cu bit, aceeași hartă.
  const raza = dinGrosime ? r.raza : undefined;
  if (dinGrosime && raza === undefined) return { ok: false, fel: 'eroare', motiv: 'raza din grosime lipsește din răspuns' };
  const reteta = raza !== undefined && parametri.profil.fel === 'rotunjit' ? cuParametri(prima, { ...parametri, profil: { ...parametri.profil, raza } }) : prima;
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  const nou = cuStratNou(f, { dale: r.amprenta, nume, mod, vizibil: true, reteta });
  return nou ? { ok: true, forma: nou, contururi: a.inchise, deschise: a.deschise, ...(raza !== undefined ? { raza } : {}) } : { ok: false, fel: 'plin' };
}
