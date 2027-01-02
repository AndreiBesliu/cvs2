/**
 * Îmbinările reliefului (ADR 0382), aduse la primul clic din panou: pe stratul ales al reliefului ales, oglindirea, decuparea,
 * îmbinarea spre contur, trecerea, anvelopa și relieful pe vector, în workerul reliefului (`imbinare`). Vectorii sunt cei aleși
 * alături de relief, duși în grila lui la scara foii (`contururiPeGrila`), ca la stratul din formă. Stratul se citește din baza
 * reliefurilor (ori se reface din rețetă, dacă lipsește), iar harta nouă se păstrează acolo. Îmbinarea coace stratul (ADR 0325,
 * răspunsul 2a): forma nouă îl are fără rețetă (`cuStratCopt`).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { Imbinare } from '../jobs/calculRelief.ts';
import type { Document, FormaRelief, StratRelief } from '../model/document.ts';
import { doarFoaia } from '../model/foi.ts';
import { elementeFoaie } from '../model/lume.ts';
import { cuStratCopt } from '../model/straturiRelief.ts';
import type { Contur } from '../geom/conturBaza.ts';
import { conturGhid } from '../model/ghidAnvelopa.ts';
import type { ElementLume } from '../model/lume.ts';
import type { GhidareRelief } from '../relief/anvelopaRelief.ts';
import { conturElement, esteContur } from '../model/forme.ts';
import type { Estompare, PunctFoaie } from '../relief/estompare.ts';
import { contururiPeGrila } from '../relief/formaPeGrila.ts';
import type { DirectieOglinda, MargineDecupare, PondereTrecere, ProfilImbinare } from '../relief/imbinari.ts';
import { reliefSiContururi } from './reliefForma.ts';
import { citesteSauReface } from './reliefReteta.ts';
import { pastreazaStrat } from './reliefStocare.ts';

/** Ce alege omul în panou. */
export type AlegereImbinare =
  | { readonly fel: 'oglinda'; readonly directie: DirectieOglinda }
  | { readonly fel: 'decupare'; readonly margine: MargineDecupare; readonly unghi: number }
  | { readonly fel: 'contur'; readonly latime: number; readonly inaltime: number; readonly profil: ProfilImbinare }
  | { readonly fel: 'anvelopa'; readonly ghidare: GhidareRelief }
  | { readonly fel: 'pe-vector'; readonly proportii: boolean }
  /** Trecerea spre stratul `cu`: ponderea ca la estompare, cu reperele implicite din chenarul reliefului. */
  | { readonly fel: 'trecere'; readonly cu: string; readonly pondere: 'liniara' | 'radiala' | 'contururi'; readonly intoarce: boolean; readonly profil: 'liniar' | 'lin' };

export type ImbinareFacuta =
  | { readonly ok: true; readonly forma: FormaRelief | null }
  | { readonly ok: false; readonly fel: 'lipsa' | 'refuz' | 'gol' | 'eroare' | 'fara-forme' | 'neuniform' | 'ghiduri' | 'strat2' | 'contururi'; readonly motiv?: string };

/**
 * Căile dintre vectorii aleși (fiecare instanță: o singură formă cu contur, deschisă ori închisă), în ordinea alegerii, pe
 * foaie: ghidurile anvelopei, ori vectorul pe care se lipește relieful. O cale închisă (un cerc, o cale închisă cu „Închide” din
 * Verifică vectorii) e o tură întreagă (felia 22.B↑-6; până atunci, doar căile deschise).
 */
export function caiAlese(lume: readonly ElementLume[], alese: readonly string[], relief: string): Contur[] {
  const out: Contur[] = [];
  for (const id of alese) {
    if (id === relief) continue;
    const c = conturGhid(lume.filter((e) => e.instanta === id));
    if (c) out.push(c);
  }
  return out;
}

/** Cererea către worker, din document: stratul, al doilea strat (la trecere), îmbinarea și celula pe foaie; sau de ce nu. */
export type CerereImbinare =
  | {
    readonly ok: true; readonly forma: FormaRelief; readonly strat: StratRelief; readonly cu?: StratRelief; readonly imbinare: Imbinare;
    readonly celulaFoaie: number;
  }
  | { readonly ok: false; readonly fel: Exclude<Extract<ImbinareFacuta, { ok: false }>['fel'], 'lipsa' | 'refuz' | 'gol'>; readonly motiv?: string };

/**
 * Cererea (pură) pentru îmbinarea `o` pe stratul `idStrat` al elementului-relief `nod` al instanței `instanta` (pe foaia
 * `idFoaie`, lipsă: prima), cu vectorii instanțelor `alese`: vectorii duși în grila reliefului la scara foii, reperele
 * implicite ale trecerii din chenarul reliefului.
 */
export function cerereImbinare(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, alese: readonly string[], idStrat: string,
  o: AlegereImbinare,
): CerereImbinare {
  const lume = elementeFoaie(doarFoaia(doc, idFoaie), 0), el = lume.find((e) => e.instanta === instanta && e.nod === nod);
  if (!el || el.forma.tip !== 'relief') return { ok: false, fel: 'eroare', motiv: `${instanta}/${nod} nu e un relief pe foaie` };
  const f = el.forma, s = f.straturi.find((x) => x.id === idStrat);
  if (!s) return { ok: false, fel: 'eroare', motiv: `stratul ${idStrat} lipsește` };
  let imb: Imbinare, scara = 1, cu: FormaRelief['straturi'][number] | undefined;
  if (o.fel === 'oglinda') imb = o;
  else if (o.fel === 'trecere') {
    cu = f.straturi.find((x) => x.id === o.cu);
    if (!cu || cu.id === s.id) return { ok: false, fel: 'strat2' };
    const m = el.matrice, W = f.nx * f.celula, H = f.ny * f.celula;
    let pondere: PondereTrecere;
    if (o.pondere === 'contururi') {
      // Întreg pe vectorii închiși aleși (fără ultimul ales), șters pe ultimul: ca la estompare.
      const vectori = alese.filter((id) => id !== instanta), ultim = vectori[vectori.length - 1];
      const grup = (sel: (id: string) => boolean): Contur[] =>
        lume.filter((e) => sel(e.instanta) && vectori.includes(e.instanta)).filter(esteContur).map(conturElement).filter((c) => c.inchis);
      const c1 = grup((id) => id !== ultim), c2 = grup((id) => id === ultim);
      if (vectori.length < 2 || c1.length === 0 || c2.length === 0) return { ok: false, fel: 'contururi' };
      const g1 = contururiPeGrila(c1, m), g2 = contururiPeGrila(c2, m);
      if (!g1.ok || !g2.ok) return { ok: false, fel: 'neuniform' };
      scara = g1.scara;
      pondere = { fel: 'contururi', contururi1: g1.contururi, contururi2: g2.contururi, intoarce: o.intoarce };
    } else {
      const pe = (u: number, v: number): PunctFoaie => ({ x: m.a * u + m.c * v + m.e, y: m.b * u + m.d * v + m.f });
      const sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      const e: Estompare = o.pondere === 'liniara'
        ? { fel: 'liniara', a: pe(0, H / 2), b: pe(W, H / 2), intoarce: o.intoarce }
        : { fel: 'radiala', centru: pe(W / 2, H / 2), plina: 0, raza: (sc * Math.min(W, H)) / 2, intoarce: o.intoarce };
      pondere = { fel: 'estompare', matrice: m, estompare: e };
    }
    imb = { fel: 'trecere', pondere, profil: o.profil };
  }
  else if (o.fel === 'anvelopa' || o.fel === 'pe-vector') {
    // Ghidurile (sau vectorul): căile alese alături (deschise ori închise), în grila reliefului la scara foii.
    const cai = caiAlese(lume, alese, instanta);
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
  return { ok: true, forma: f, strat: s, ...(cu ? { cu } : {}), imbinare: imb, celulaFoaie: f.celula * scara };
}

/**
 * Îmbinarea `o` pe stratul `idStrat` al elementului-relief `nod` al instanței `instanta` (pe foaia `idFoaie`, lipsă: prima), cu
 * vectorii instanțelor `alese`; `forma` null: nimic de schimbat (stratul era deja așa).
 */
export async function imbinarePeRelief(
  doc: Document, idFoaie: string | null | undefined, instanta: string, nod: string, alese: readonly string[], idStrat: string,
  o: AlegereImbinare,
): Promise<ImbinareFacuta> {
  const c = cerereImbinare(doc, idFoaie, instanta, nod, alese, idStrat, o);
  if (!c.ok) return c;
  const { forma: f, strat: s, cu } = c;
  const st = await citesteSauReface(f, s), st2 = cu ? await citesteSauReface(f, cu) : undefined;
  if (!st || (cu && !st2)) return { ok: false, fel: 'lipsa' };
  const r = await reliefInBazin({
    tip: 'imbinare', nx: f.nx, ny: f.ny, celula: f.celula, celulaFoaie: c.celulaFoaie,
    strat: { mod: s.mod, vizibil: s.vizibil, harta: st.text, octeti: st.octeti }, imbinare: c.imbinare,
    ...(cu && st2 ? { cu: { mod: cu.mod, vizibil: cu.vizibil, harta: st2.text, octeti: st2.octeti } } : {}),
  }, { transfera: !cu });
  if (!r.ok) return { ok: false, fel: r.cod === 'operatie' ? 'refuz' : r.cod === 'gol' ? 'gol' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'din-imagine') return { ok: false, fel: 'eroare', motiv: r.tip };
  if (r.amprenta === s.dale) return { ok: true, forma: null };
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  return { ok: true, forma: cuStratCopt(f, s.id, r.amprenta) };
}
