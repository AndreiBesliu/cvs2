/**
 * „Taie în felii…”, partea pură (ADR 0394 §3, felia 21.C↑c-1): comenzile care fac dintr-un model 3D sau un relief mai înalt decât
 * placa feliile lui, fiecare pe foaia ei.
 *
 * - **Planul** se face pe mm adevărați: vârful elementului (la model, înmulțit cu scara piesei; la relief, Z-ul nu se scalează),
 *   după grosime sau după număr (`planFelii`); fereastra din document e în unitățile elementului (la model, înaintea scării).
 * - **Fiecare felie** primește o foaie nouă, după foaia modelului, în ordine, cu mărimea și materialul ei și grosimea feliei, cu
 *   o piesă nouă la locul instanței: modelul (cu matricea lui compusă din piesă și `felie`), operațiile de relief ale lui
 *   (degroșarea, finisarea) cu planul zero t, adâncimea t − pielea (pielea ține felia cât se finisează) și marginea „freza
 *   trece” (dincolo de dreptunghiul modelului nu e lemnul feliei: cu „peretele rămâne”, fața plăcii de acolo ar ține freza
 *   sus pe tot fundul feliei de lângă margine), și conturul feliei
 *   (`conturFelie`) ca vector, cu matricea modelului: profil exterior prin foaie (golurile, pe dinăuntru), cu urechi, cu freza
 *   plată a degroșării (altfel a finisării, dacă e plată; altfel o plată Ø6). Ordinea automată îl taie la urmă.
 * - **Instanța modelului** pleacă de pe foaia ei (și piesa, dacă n-are altă instanță). Totul într-un singur pas de anulare.
 *
 * Câmpul elementului vine de la apelant (`GrilaElement`, în unitățile lui, NaN = fără model): pentru model, câmpul conservativ;
 * pentru relief, compusul straturilor vizibile.
 */
import { compune, IDENTITATE } from '../geom/matrice.ts';
import type { Document, ElementNod, Foaie, Matrice, Nod, Operatie, Piesa, Scula } from '../model/document.ts';
import { idNou } from '../model/copii.ts';
import { idFoaieNoua } from '../model/foiComenzi.ts';
import type { Comanda } from '../model/jurnal.ts';
import { grupeRol } from '../model/rol.ts';
import { conturFelie, planFelii, type CerereFelii, type MotivFelii } from './felii.ts';

/** Pielea implicită de la fundul plăcii (mm), lăsată de degroșare și finisare; conturul o taie. */
export const PIELE_IMPLICITA = 0.5;

/** Câmpul elementului, în unitățile lui: nx × ny celule de latura `celula`, cu originea în colțul stânga-jos (NaN = fără model). */
export type GrilaElement = { readonly nx: number; readonly ny: number; readonly celula: number; readonly z: ArrayLike<number> };
export type CerereFeliere = { readonly cerere: CerereFelii; readonly piele?: number };
/** Felia, cu fereastra în unitățile elementului și grosimea plăcii ei (mm). */
export type FeliaPiesei = { readonly jos: number; readonly sus: number; readonly grosime: number };
export type MotivFeliere = MotivFelii | 'instanta' | 'element' | 'are-felie' | 'piele' | 'subtire';
export type Feliere =
  | { readonly ok: true; readonly comanda: Comanda; readonly foi: readonly string[]; readonly felii: readonly FeliaPiesei[] }
  | { readonly ok: false; readonly motiv: MotivFeliere };

/** Elementul `id` din arbore, cu matricea lui compusă din rădăcina piesei. */
function gasesteElement(n: Nod, id: string, m: Matrice = IDENTITATE): { readonly el: ElementNod; readonly m: Matrice } | null {
  const mm = compune(m, n.matrice);
  if (n.tip === 'element') return n.id === id ? { el: n, m: mm } : null;
  for (const c of n.copii) {
    const g = gasesteElement(c, id, mm);
    if (g) return g;
  }
  return null;
}

/** Freza conturului: plata degroșării, altfel a finisării (dacă e plată), altfel o plată Ø6. */
function frezaContur(ops: readonly Operatie[]): Scula {
  const plata = (o: Operatie | undefined): Scula | undefined => (o && o.scula.forma === undefined ? o.scula : undefined);
  return structuredClone(plata(ops.find((o) => o.tip === 'degrosare')) ?? plata(ops.find((o) => o.tip === 'finisare'))
    ?? { numar: 1, nume: 'freza plata', diametru: 6 });
}

export function comenziFelii(
  doc: Document, idFoaie: string, idInstanta: string, idElement: string, grila: GrilaElement, c: CerereFeliere,
): Feliere {
  const kFoaie = doc.foi.findIndex((f) => f.id === idFoaie);
  const foaie = doc.foi[kFoaie];
  const kInst = foaie ? foaie.instante.findIndex((i) => i.id === idInstanta) : -1;
  const inst = foaie?.instante[kInst];
  if (!foaie || !inst) return { ok: false, motiv: 'instanta' };
  const kPiesa = doc.piese.findIndex((p) => p.id === inst.piesa);
  const piesa = doc.piese[kPiesa];
  const gasit = piesa ? gasesteElement(piesa.radacina, idElement) : null;
  if (!piesa || !gasit || (gasit.el.forma.tip !== 'model' && gasit.el.forma.tip !== 'relief')) return { ok: false, motiv: 'element' };
  if (gasit.el.forma['felie'] !== undefined) return { ok: false, motiv: 'are-felie' };
  const piele = c.piele ?? PIELE_IMPLICITA;
  if (!(piele >= 0) || !Number.isFinite(piele)) return { ok: false, motiv: 'piele' };
  // La model, Z-ul se scalează cu piesa (ADR 0350 §4); la relief, nu (ADR 0310 §1).
  const m = gasit.m, s = gasit.el.forma.tip === 'model' ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1;
  let varf = -Infinity;
  for (let k = 0; k < grila.z.length; k++) { const v = grila.z[k]!; if (v > varf) varf = v; }
  const plan = planFelii(varf * s, c.cerere);
  if (!plan.ok) return plan;
  const felii: FeliaPiesei[] = plan.felii.map((f) => ({ jos: f.jos / s, sus: f.sus / s, grosime: f.sus - f.jos }));
  if (felii.some((f) => !(f.grosime > piele))) return { ok: false, motiv: 'subtire' };

  const opsModel = piesa.operatii.filter((o) => (o.tip === 'degrosare' || o.tip === 'finisare') && o.noduri.includes(idElement));
  const sculaContur = frezaContur(opsModel);
  const idsFoi = new Set(doc.foi.map((f) => f.id)), ocupate = new Set<string>();
  const comenzi: Comanda[] = [], foi: string[] = [];
  const grilaLocala = { nx: grila.nx, ny: grila.ny, celula: grila.celula, z: grila.z, m: IDENTITATE };
  for (const [k, fe] of felii.entries()) {
    let idF = idFoaieNoua(doc);
    for (let n = doc.foi.length + 1; idsFoi.has(idF); n++) idF = `f${n}`;
    idsFoi.add(idF);
    foi.push(idF);
    const idP = idNou(doc, ocupate);
    ocupate.add(idP);
    const idI = idNou(doc, ocupate);
    ocupate.add(idI);
    const t = fe.grosime;
    const model: ElementNod = { ...structuredClone({ ...gasit.el, forma: undefined }), forma: { ...gasit.el.forma, felie: { jos: fe.jos, sus: fe.sus } }, matrice: { ...m } };
    // Conturul feliei, câte un element pe buclă, cu matricea modelului.
    const ids = new Set([model.id]);
    const contururi: ElementNod[] = conturFelie(grilaLocala, fe).map((ct, q) => {
      let id = q === 0 ? 'contur' : `contur-${q + 1}`;
      for (let n = 2; ids.has(id); n++) id = `contur-${q + 1}-${n}`;
      ids.add(id);
      return {
        tip: 'element', id, matrice: { ...m },
        forma: { tip: 'cale', inchis: true, varfuri: ct.varfuri.map((v) => ({ p: { x: v.p.x, y: v.p.y }, s: { tip: 'L' } })) },
      };
    });
    const ops: Operatie[] = opsModel.map((o) => {
      const camp = o.tip === 'degrosare' ? 'degrosare' : 'finisare';
      return { ...structuredClone(o), noduri: [model.id], adancime: t - piele, [camp]: { ...structuredClone(o[camp]), planZero: t, margine: 'trece' } } as Operatie;
    });
    // Golurile urmei (un inel) se taie pe dinăuntru: împărțirea e a rolului „exterior” (ADR 0112), pe conturul singur.
    const doarContur: Piesa = { id: idP, radacina: { tip: 'grup', id: 'g', matrice: IDENTITATE, copii: contururi }, operatii: [] };
    for (const g of contururi.length > 0 ? grupeRol(doarContur, 'exterior') ?? [] : []) {
      ops.push({
        id: g.id === 'exterior' ? 'contur' : `contur-${g.id}`, tip: 'profil', noduri: [...g.noduri], scula: structuredClone(sculaContur),
        latura: g.latura, sens: 'urcare', adancime: t, pas: opsModel[0]?.pas ?? 3,
        urechi: g.latura === 'exterior' ? { numar: 4, latime: 8, grosime: Math.min(2, t / 2) } : null, rampa: null, intrari: null, colturi: null,
      });
    }
    const nume = `${piesa.nume ?? ''} ${k + 1}/${felii.length}`.trim();
    let idG = 'g';
    for (let n = 2; ids.has(idG); n++) idG = `g${n}`;
    const nou: Piesa = { id: idP, nume, radacina: { tip: 'grup', id: idG, matrice: { ...IDENTITATE }, copii: [model, ...contururi] }, operatii: ops };
    const material = foaie['material'];
    const f: Foaie = {
      id: idF, stoc: { latime: foaie.stoc.latime, inaltime: foaie.stoc.inaltime, grosime: t },
      instante: [{ id: idI, piesa: idP, x: inst.x, y: inst.y, rotire: inst.rotire }], ...(material !== undefined ? { material } : {}),
    };
    comenzi.push({ tip: 'adauga-foaie', foaie: f, pozitie: kFoaie + 1 + k, piese: [{ piesa: nou, pozitie: doc.piese.length + k }] });
  }
  // Instanța modelului pleacă la urmă (piesele noi stau după cele de acum, deci locul ei nu se mută); piesa, dacă e ultima.
  const alte = doc.foi.some((f) => f.instante.some((i) => i.piesa === piesa.id && i.id !== inst.id));
  comenzi.push({ tip: 'sterge', foaie: idFoaie, instanta: inst, pozitie: kInst, ...(alte ? {} : { piesa: { piesa, pozitie: kPiesa } }) });
  return { ok: true, comanda: { tip: 'lot', comenzi }, foi, felii };
}
