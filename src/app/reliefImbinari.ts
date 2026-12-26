/**
 * Îmbinările reliefului (ADR 0382), aduse la primul clic din panou: pe stratul ales al reliefului ales, oglindirea, decuparea,
 * îmbinarea spre contur, trecerea, anvelopa și relieful pe vector, în workerul reliefului (`imbinare`). Vectorii sunt cei aleși
 * alături de relief, duși în grila lui la scara foii (`contururiPeGrila`), ca la stratul din formă. Stratul se citește din baza
 * reliefurilor (ori se reface din rețetă, dacă lipsește), iar harta nouă se păstrează acolo. Îmbinarea coace stratul (ADR 0325,
 * răspunsul 2a): forma nouă îl are fără rețetă (`cuStratCopt`).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { Imbinare } from '../jobs/calculRelief.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import { doarFoaia } from '../model/foi.ts';
import { elementeFoaie } from '../model/lume.ts';
import { cuStratCopt } from '../model/straturiRelief.ts';
import type { Contur } from '../geom/conturBaza.ts';
import { conturGhid } from '../model/ghidAnvelopa.ts';
import type { ElementLume } from '../model/lume.ts';
import type { GhidareRelief } from '../relief/anvelopaRelief.ts';
import { contururiPeGrila } from '../relief/formaPeGrila.ts';
import type { DirectieOglinda, MargineDecupare, ProfilImbinare } from '../relief/imbinari.ts';
import { reliefSiContururi } from './reliefForma.ts';
import { citesteSauReface } from './reliefReteta.ts';
import { pastreazaStrat } from './reliefStocare.ts';

/** Ce alege omul în panou. */
export type AlegereImbinare =
  | { readonly fel: 'oglinda'; readonly directie: DirectieOglinda }
  | { readonly fel: 'decupare'; readonly margine: MargineDecupare; readonly unghi: number }
  | { readonly fel: 'contur'; readonly latime: number; readonly inaltime: number; readonly profil: ProfilImbinare }
  | { readonly fel: 'anvelopa'; readonly ghidare: GhidareRelief }
  | { readonly fel: 'pe-vector'; readonly proportii: boolean };

export type ImbinareFacuta =
  | { readonly ok: true; readonly forma: FormaRelief | null }
  | { readonly ok: false; readonly fel: 'lipsa' | 'refuz' | 'gol' | 'eroare' | 'fara-forme' | 'neuniform' | 'ghiduri'; readonly motiv?: string };

/**
 * Căile deschise dintre vectorii aleși (fiecare instanță: o singură formă cu contur, deschisă), în ordinea alegerii, pe foaie:
 * ghidurile anvelopei, ori vectorul pe care se lipește relieful.
 */
export function caiDeschise(lume: readonly ElementLume[], alese: readonly string[], relief: string): Contur[] {
  const out: Contur[] = [];
  for (const id of alese) {
    if (id === relief) continue;
    const c = conturGhid(lume.filter((e) => e.instanta === id));
    if (c && !c.inchis) out.push(c);
  }
  return out;
}

/**
 * Îmbinarea `o` pe stratul `idStrat` al elementului-relief `nod` al instanței `instanta` (pe foaia `idFoaie`, lipsă: prima), cu
 * vectorii instanțelor `alese`; `forma` null: nimic de schimbat (stratul era deja așa).
 */
export async function imbinarePeRelief(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, alese: readonly string[], idStrat: string,
  o: AlegereImbinare,
): Promise<ImbinareFacuta> {
  const lume = elementeFoaie(doarFoaia(doc, idFoaie), 0), el = lume.find((e) => e.instanta === instanta && e.nod === nod);
  if (!el || el.forma.tip !== 'relief') return { ok: false, fel: 'eroare', motiv: `${instanta}/${nod} nu e un relief pe foaie` };
  const f = el.forma, s = f.straturi.find((x) => x.id === idStrat);
  if (!s) return { ok: false, fel: 'eroare', motiv: `stratul ${idStrat} lipsește` };
  let imb: Imbinare, scara = 1;
  if (o.fel === 'oglinda') imb = o;
  else if (o.fel === 'anvelopa' || o.fel === 'pe-vector') {
    // Ghidurile (sau vectorul): căile deschise alese alături, în grila reliefului la scara foii.
    const cai = caiDeschise(lume, alese, instanta);
    if (cai.length !== (o.fel === 'anvelopa' ? 2 : 1)) return { ok: false, fel: 'ghiduri' };
    const g = contururiPeGrila(cai, el.matrice);
    if (!g.ok) return { ok: false, fel: 'neuniform' };
    scara = g.scara;
    const [a, b] = g.contururi;
    imb = o.fel === 'anvelopa' ? { fel: 'anvelopa', ghiduri: [a!, b!], ghidare: o.ghidare } : { fel: 'pe-vector', cale: a!, proportii: o.proportii };
  } else {
    // Regiunea: contururile închise ale vectorilor aleși, în grila reliefului la scara foii.
    const a = reliefSiContururi(doc, idFoaie, instanta, nod, alese);
    if (!a.ok) return a;
    scara = a.scara;
    imb = { ...o, contururi: a.contururi };
  }
  const st = await citesteSauReface(f, s);
  if (!st) return { ok: false, fel: 'lipsa' };
  const r = await reliefInBazin({
    tip: 'imbinare', nx: f.nx, ny: f.ny, celula: f.celula, celulaFoaie: f.celula * scara,
    strat: { mod: s.mod, vizibil: s.vizibil, harta: st.text, octeti: st.octeti }, imbinare: imb,
  }, { transfera: true });
  if (!r.ok) return { ok: false, fel: r.cod === 'operatie' ? 'refuz' : r.cod === 'gol' ? 'gol' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'din-imagine') return { ok: false, fel: 'eroare', motiv: r.tip };
  if (r.amprenta === s.dale) return { ok: true, forma: null };
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  return { ok: true, forma: cuStratCopt(f, s.id, r.amprenta) };
}
