/**
 * Relieful din vectori (ADR 0380, felia 21.E↑), adus la primul clic din panou: profilul, calea sau șinele alese, de pe foaia activă, în
 * coordonatele foii, cu matricea care le duce în grila reliefului ales la scara foii (`spreGrila`), apoi, în workerul reliefului,
 * stratul (`din-vectori`), păstrat în baza reliefurilor. Rezultatul e forma nouă a reliefului, cu stratul vizibil deasupra
 * celorlalte, în modul ales: se taie de îndată (prin compus). Stratul e copt (dalele, fără rețetă; răspunsul 8a).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { Vectori } from '../jobs/calculRelief.ts';
import type { Contur } from '../geom/conturBaza.ts';
import type { Document, FormaRelief, ModRelief } from '../model/document.ts';
import { doarFoaia } from '../model/foi.ts';
import { conturElement, esteContur } from '../model/forme.ts';
import { elementeFoaie } from '../model/lume.ts';
import { cuStratNou } from '../model/straturiRelief.ts';
import { spreGrila } from '../relief/vectori.ts';
import { pastreazaStrat } from './reliefStocare.ts';

/** Ce alege omul în afara vectorilor: felul cu opțiunile lui și înălțimea (fără profil și cale, care vin din roluri). */
export type CerereVectori = Vectori extends infer V ? V extends Vectori ? Omit<V, 'profil' | 'cale' | 'sina1' | 'sina2'> : never : never;

export type StratDinVectori =
  | { readonly ok: true; readonly forma: FormaRelief }
  /** La `forma`, `motiv` e codul nucleului (`CodVectori`), tradus de panou. */
  | { readonly ok: false; readonly fel: 'vectori' | 'plin' | 'neuniform' | 'forma' | 'eroare'; readonly motiv?: string };

/**
 * Stratul din vectori pe elementul-relief `nod` al instanței `instanta` (pe foaia `idFoaie`, lipsă: prima), cu profilul din
 * instanța `profil` și, la extrudare, calea din instanța `cale`; sau de ce nu se poate: vectorii lipsesc, relieful e plin de
 * straturi, matricea nu e similitudine, profilul nu e grafic ori stratul nu atinge nicio celulă.
 */
export async function stratDinVectori(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string,
  roluri: { readonly profil: string; readonly cale?: string; readonly sine?: readonly [string, string] }, cerere: CerereVectori, mod: ModRelief, nume: string,
): Promise<StratDinVectori> {
  const d = doarFoaia(doc, idFoaie), lume = elementeFoaie(d, 0);
  const el = lume.find((e) => e.instanta === instanta && e.nod === nod);
  if (!el || el.forma.tip !== 'relief') return { ok: false, fel: 'eroare', motiv: `${instanta}/${nod} nu e un relief pe foaie` };
  const f = el.forma;
  const contururi = (id: string): Contur[] => lume.filter((e) => e.instanta === id).filter(esteContur).map(conturElement);
  const profil = contururi(roluri.profil), cale = roluri.cale !== undefined ? contururi(roluri.cale) : [];
  const s1 = roluri.sine ? contururi(roluri.sine[0]) : [], s2 = roluri.sine ? contururi(roluri.sine[1]) : [];
  if (profil.length !== 1 || (cerere.fel === 'extrudare' && cale.length !== 1) || (cerere.fel === 'sine' && (s1.length !== 1 || s2.length !== 1))) {
    return { ok: false, fel: 'vectori' };
  }
  if (!cuStratNou(f, { dale: '', nume })) return { ok: false, fel: 'plin' };
  const G = spreGrila(el.matrice);
  if (!G) return { ok: false, fel: 'neuniform' };
  const s = Math.sqrt(Math.abs(el.matrice.a * el.matrice.d - el.matrice.b * el.matrice.c));
  const vectori = (cerere.fel === 'extrudare' ? { ...cerere, profil: profil[0]!, cale: cale[0]! }
    : cerere.fel === 'sine' ? { ...cerere, profil: profil[0]!, sina1: s1[0]!, sina2: s2[0]! } : { ...cerere, profil: profil[0]! }) as Vectori;
  const r = await reliefInBazin({ tip: 'din-vectori', nx: f.nx, ny: f.ny, celula: f.celula, celulaFoaie: f.celula * s, spreGrila: G, vectori });
  if (!r.ok) return { ok: false, fel: r.cod === 'forma' ? 'forma' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'din-imagine') return { ok: false, fel: 'eroare', motiv: r.tip };
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  const nou = cuStratNou(f, { dale: r.amprenta, nume, mod, vizibil: true });
  return nou ? { ok: true, forma: nou } : { ok: false, fel: 'plin' };
}
