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
import type { Contur } from '../geom/conturBaza.ts';
import { inRegiune } from '../geom/distanta.ts';
import { aplica, compune, IDENTITATE } from '../geom/matrice.ts';
import { offsetInchis } from '../geom/offset.ts';
import { PLAFON, type Document, type ElementNod, type Foaie, type Matrice, type Nod, type Operatie, type Piesa, type Scula } from '../model/document.ts';
import { idNou } from '../model/copii.ts';
import { idFoaieNoua } from '../model/foiComenzi.ts';
import type { Comanda } from '../model/jurnal.ts';
import { matriceInstanta } from '../model/lume.ts';
import { grupeRol } from '../model/rol.ts';
import { conturFelie, planFelii, type CerereFelii, type MotivFelii } from './felii.ts';
import { lungimeBucla } from './parcurgere.ts';
import { proiectiePeBucla, urecheCareNuIncape } from './urechi.ts';

/** Pielea implicită de la fundul plăcii (mm), lăsată de degroșare și finisare; conturul o taie. */
export const PIELE_IMPLICITA = 0.5;

/** Câmpul elementului, în unitățile lui: nx × ny celule de latura `celula`, cu originea în colțul stânga-jos (NaN = fără model). */
export type GrilaElement = { readonly nx: number; readonly ny: number; readonly celula: number; readonly z: ArrayLike<number> };
/** `gauri`: găurile de centrare (ADR 0394 §3), cu diametrul diblului (mm); lipsă = fără găuri. */
export type CerereFeliere = { readonly cerere: CerereFelii; readonly piele?: number; readonly gauri?: { readonly diametru: number } };
/** Felia, cu fereastra în unitățile elementului și grosimea plăcii ei (mm). */
export type FeliaPiesei = { readonly jos: number; readonly sus: number; readonly grosime: number };
export type MotivFeliere = MotivFelii | 'instanta' | 'element' | 'are-felie' | 'piele' | 'subtire' | 'gauri-diametru' | 'gauri-freza' | 'gauri-foaie' | 'plafon';
export type Feliere =
  | {
    readonly ok: true; readonly comanda: Comanda; readonly foi: readonly string[]; readonly instante: readonly string[];
    readonly felii: readonly FeliaPiesei[];
  }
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

/** Toleranța găurii cât freza (ADR 0087): ± 0,02 mm. */
const TOLERANTA_GAURA = 0.02;

/** Urechile pe fiecare contur exterior al unei felii. */
const URECHI_FELIE = 4;

/**
 * Palierul urechilor feliei (felia 21.C↑f): 8 mm, dar cel puțin Ø + 2. Puntea de peste tăietură ține grosimea doar pe W − D
 * (ADR 0028), iar lucrarea refuză o ureche mai îngustă decât freza: cu plata degroșării peste Ø6, o ureche fixă de 8 mm ar
 * opri exportul fiecărei felii.
 */
export const latimeUrecheFelie = (diametru: number): number => Math.max(8, diametru + 2);

/**
 * Locurile urechilor unui contur al feliei (felia 21.C↑e), în coordonatele elementului: la (k + ½) / n din lungimea lui, de la
 * vârful 0, mergând pe laturi (conturul e un poligon, din izolinia urmei). Pe un pătrat pornit dintr-un colț, mijlocul laturilor.
 */
export function locuriUrechi(el: ElementNod, n = URECHI_FELIE): { x: number; y: number }[] {
  const vf = el.forma.tip === 'cale' ? el.forma.varfuri.map((v) => v.p) : [];
  const lat = vf.map((p, k) => { const q = vf[(k + 1) % vf.length]!; return Math.hypot(q.x - p.x, q.y - p.y); });
  const P = lat.reduce((s, l) => s + l, 0), out: { x: number; y: number }[] = [];
  for (let k = 0; k < n && vf.length > 1; k++) {
    let s = ((k + 0.5) * P) / n, j = 0;
    while (j < lat.length - 1 && s > lat[j]!) { s -= lat[j]!; j++; }
    const a = vf[j]!, b = vf[(j + 1) % vf.length]!, w = lat[j]! > 0 ? s / lat[j]! : 0;
    out.push({ x: a.x + w * (b.x - a.x), y: a.y + w * (b.y - a.y) });
  }
  return out;
}

/**
 * Urechile care încap pe un contur al feliei (felia 21.C↑g), în coordonatele elementului: cele mai multe, până la patru, ale
 * căror locuri, la distanțe egale pe contur (`locuriUrechi`), duse pe drumul frezei (conturul decalat cu Ø / 2 în afară, sub
 * matricea `m`, cum îl decalează lucrarea; pe un gol, cu `latura` „interior”, decalat spre interior), trec de regula ei (`urecheCareNuIncape`: între centre, pe drum, cel puțin
 * W / 0,9). Pe o buclă prea scurtă și pentru una, niciuna: lucrarea taie atunci conturul fără urechi. Pe un gol în care freza
 * nu încape (drumul dinăuntru gol), tot niciuna. Dacă drumul nu iese, cele patru de până acum (lucrarea spune motivul profilului).
 */
export function urechiCareIncap(
  el: ElementNod, m: Matrice, diametru: number, latime: number, latura: 'exterior' | 'interior' = 'exterior',
): { x: number; y: number }[] {
  if (el.forma.tip !== 'cale') return [];
  const contur: Contur = { inchis: true, varfuri: el.forma.varfuri.map((v) => ({ p: aplica(m, v.p), s: v.s })) };
  // Pe un gol (felia 21.C↑l), drumul e pe dinăuntru: conturul decalat cu Ø / 2 spre interiorul lui.
  const o = offsetInchis(contur, latura === 'interior' ? -diametru / 2 : diametru / 2);
  // Pe un gol în care freza nu încape, drumul dinăuntru nu iese: niciuna (recenzia lui 21.C↑l, constatarea 5).
  if (latura === 'interior' && (!o.ok || o.contururi.length === 0)) return [];
  if (!o.ok || o.contururi.length === 0) return locuriUrechi(el);
  const bucle = o.contururi, P = bucle.map(lungimeBucla);
  for (let n = URECHI_FELIE; n > 0; n--) {
    const locuri = locuriUrechi(el, n), centre = bucle.map((): number[] => []);
    for (const q of locuri) {
      let j0 = -1, s0 = 0, d0 = Infinity;
      for (const [j, b] of bucle.entries()) {
        const x = proiectiePeBucla(b, aplica(m, q));
        if (x && x.d < d0) { j0 = j; s0 = x.s; d0 = x.d; }
      }
      if (j0 >= 0) centre[j0]!.push(s0 >= P[j0]! ? s0 - P[j0]! : s0);
    }
    if (centre.every((cs, j) => cs.length === 0 || urecheCareNuIncape(P[j]!, latime, cs.sort((a, b) => a - b)) < 0)) return locuri;
  }
  return [];
}

type P = { readonly x: number; readonly y: number };

/** Punctul de la lungimea s (mod perimetru) pe poligonul închis `vf`, cu lungimile laturilor `lat`. */
function punctPePoligon(vf: readonly P[], lat: readonly number[], s: number): P {
  const per = lat.reduce((a, b) => a + b, 0);
  let r = ((s % per) + per) % per, k = 0;
  while (k < lat.length - 1 && r > lat[k]!) { r -= lat[k]!; k++; }
  const a = vf[k]!, b = vf[(k + 1) % vf.length]!, w = lat[k]! > 0 ? r / lat[k]! : 0;
  return { x: a.x + w * (b.x - a.x), y: a.y + w * (b.y - a.y) };
}

/** Lungimea de la vârful 0 a punctului poligonului cel mai apropiat de q, și punctul. */
function proiectiePePoligon(vf: readonly P[], lat: readonly number[], q: P): { s: number; p: P } {
  let best = { s: 0, p: vf[0]! }, d0 = Infinity, s0 = 0;
  for (let k = 0; k < vf.length; k++) {
    const a = vf[k]!, b = vf[(k + 1) % vf.length]!, dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
    const w = L2 > 0 ? Math.min(1, Math.max(0, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L2)) : 0;
    const x = a.x + w * dx, y = a.y + w * dy, d = Math.hypot(x - q.x, y - q.y);
    if (d < d0) { d0 = d; best = { s: s0 + w * lat[k]!, p: { x, y } }; }
    s0 += lat[k]!;
  }
  return best;
}

/**
 * Locul urechii golului în dreptul urechii q a unei insule din el (felia 21.C↑l): de la q, pe normala spre afară a insulei, până
 * la conturul golului. Normala e perpendiculara pe coarda insulei dintre punctele de la ± W / 2 de q (pe contur): conturul vine
 * din celulele reliefului, în trepte, iar normala unei singure laturi (sau punctul golului cel mai apropiat de q) poate devia
 * cu o celulă, cât o bună parte din puntea de W − Ø. Fără intersecție, punctul golului cel mai apropiat.
 */
function inDreptul(insula: readonly P[], gol: readonly P[], q: P, latime: number): P {
  const lat = insula.map((p, k) => { const b = insula[(k + 1) % insula.length]!; return Math.hypot(b.x - p.x, b.y - p.y); });
  const latG = gol.map((p, k) => { const b = gol[(k + 1) % gol.length]!; return Math.hypot(b.x - p.x, b.y - p.y); });
  const { s, p: q0 } = proiectiePePoligon(insula, lat, q);
  const a = punctPePoligon(insula, lat, s - latime / 2), b = punctPePoligon(insula, lat, s + latime / 2);
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  if (L > 1e-9) {
    let n = { x: -dy / L, y: dx / L };
    const poli: Contur = { inchis: true, varfuri: insula.map((p) => ({ p, s: { tip: 'L' as const } })) };
    if (inRegiune({ x: q0.x + 1e-3 * n.x, y: q0.y + 1e-3 * n.y }, [poli])) n = { x: -n.x, y: -n.y };
    let tMin = Infinity;
    for (let k = 0; k < gol.length; k++) {
      const c = gol[k]!, d = gol[(k + 1) % gol.length]!, ex = d.x - c.x, ey = d.y - c.y;
      const den = n.x * ey - n.y * ex;
      if (Math.abs(den) < 1e-12) continue;
      const wx = c.x - q0.x, wy = c.y - q0.y;
      const t = (wx * ey - wy * ex) / den, u = (wx * n.y - wy * n.x) / den;
      if (t > 1e-9 && u >= 0 && u <= 1 && t < tMin) tMin = t;
    }
    if (Number.isFinite(tMin)) return { x: q0.x + tMin * n.x, y: q0.y + tMin * n.y };
  }
  return proiectiePePoligon(gol, latG, q).p;
}

/**
 * Urechile unui gol al feliei (ADR 0394, întrebarea 8, b; felia 21.C↑l), în coordonatele elementului. Cu insule direct în gol
 * (`insule`: conturul fiecăreia și locurile urechilor ei), câte una în dreptul fiecărei urechi a unei insule (`inDreptul`).
 * Într-un gol îngust, unde drumul insulei și al golului se suprapun, lemnul rămâne doar unde ambele tăieturi urcă, deci cele
 * două punți trebuie să stea pe aceeași rază; într-unul lat, puntea insulei o ține de lemnul din gol, iar a golului, lemnul din
 * gol de piesă. Pe drumul golului (conturul decalat cu Ø / 2 spre interior), cele prea apropiate pleacă, pe rând, după regula
 * lucrării (`urecheCareNuIncape`). Fără insule, ca pe un contur exterior: la distanțe egale, cele mai multe care încap. Dacă
 * freza nu încape în gol, niciuna (lucrarea refuză oricum golul).
 */
export function urechiGol(
  gol: ElementNod, insule: readonly { readonly el: ElementNod; readonly locuri: readonly P[] }[], m: Matrice, diametru: number, latime: number,
): { x: number; y: number }[] {
  if (gol.forma.tip !== 'cale') return [];
  if (insule.every((i) => i.locuri.length === 0)) return urechiCareIncap(gol, m, diametru, latime, 'interior');
  const vf = gol.forma.varfuri.map((v) => v.p);
  const contur: Contur = { inchis: true, varfuri: gol.forma.varfuri.map((v) => ({ p: aplica(m, v.p), s: v.s })) };
  const o = offsetInchis(contur, -diametru / 2);
  if (!o.ok || o.contururi.length === 0) return [];
  // Lățimea urechii pe contur, în unitățile elementului (matricea e o asemănare: scara, rădăcina determinantului).
  const scara = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  const bucle = o.contururi, P = bucle.map(lungimeBucla), pe = bucle.map((): { s: number; q: { x: number; y: number } }[] => []);
  for (const ins of insule) {
    if (ins.el.forma.tip !== 'cale') continue;
    const vi = ins.el.forma.varfuri.map((v) => v.p);
    for (const u of ins.locuri) {
      const q = inDreptul(vi, vf, u, latime / scara);
      let j0 = -1, s0 = 0, d0 = Infinity;
      for (const [j, b] of bucle.entries()) {
        const x = proiectiePeBucla(b, aplica(m, q));
        if (x && x.d < d0) { j0 = j; s0 = x.s; d0 = x.d; }
      }
      if (j0 >= 0) pe[j0]!.push({ s: s0 >= P[j0]! ? s0 - P[j0]! : s0, q: { x: q.x, y: q.y } });
    }
  }
  const out: { x: number; y: number }[] = [];
  for (const [j, l] of pe.entries()) {
    let ks = [...l].sort((a, b) => a.s - b.s);
    for (let k = urecheCareNuIncape(P[j]!, latime, ks.map((x) => x.s)); k >= 0 && ks.length > 0; k = urecheCareNuIncape(P[j]!, latime, ks.map((x) => x.s))) {
      ks = ks.filter((_, i) => i !== k);
    }
    for (const x of ks) out.push(x.q);
  }
  // Cel mult `PLAFON.urechi` pe element, cât primește ușa documentului (recenzia lui 21.C↑l, constatarea 4): peste el, câte una
  // la rând, la pași egali în listă. Scoaterea doar mărește distanțele, deci regula lucrării rămâne; o insulă rămasă fără punte
  // o spune exportul (piesele desprinse, 21.C↑k).
  if (out.length > PLAFON.urechi) return out.filter((_, k) => Math.floor((k * PLAFON.urechi) / out.length) !== Math.floor(((k - 1) * PLAFON.urechi) / out.length));
  return out;
}

/** Freza conturului: plata degroșării, altfel a finisării (dacă e plată), altfel o plată Ø6. */
function frezaContur(ops: readonly Operatie[]): Scula {
  const plata = (o: Operatie | undefined): Scula | undefined => (o && o.scula.forma === undefined ? o.scula : undefined);
  return structuredClone(plata(ops.find((o) => o.tip === 'degrosare')) ?? plata(ops.find((o) => o.tip === 'finisare'))
    ?? { numar: 1, nume: 'freza plata', diametru: 6 });
}

/** Planul, fără comenzi: feliile (cu grosimea plăcii fiecăreia) sau motivul, pentru previzualizarea ferestrei. */
export function planFeliere(
  doc: Document, idFoaie: string, idInstanta: string, idElement: string, grila: GrilaElement, c: CerereFeliere,
): { readonly ok: true; readonly felii: readonly FeliaPiesei[] } | { readonly ok: false; readonly motiv: MotivFeliere } {
  const r = pregateste(doc, idFoaie, idInstanta, idElement, grila, c);
  return r.ok ? { ok: true, felii: r.felii } : r;
}

type Pregatit = {
  readonly ok: true; readonly kFoaie: number; readonly foaie: Foaie; readonly kInst: number; readonly inst: Foaie['instante'][number];
  readonly kPiesa: number; readonly piesa: Piesa; readonly gasit: { readonly el: ElementNod; readonly m: Matrice }; readonly piele: number;
  readonly m: Matrice; readonly felii: readonly FeliaPiesei[];
};

function pregateste(
  doc: Document, idFoaie: string, idInstanta: string, idElement: string, grila: GrilaElement, c: CerereFeliere,
): Pregatit | { readonly ok: false; readonly motiv: MotivFeliere } {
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
  // Ultima se oprește la vârful din grilă, nu la vârf · s / s: împărțirea poate rotunji sub cea mai înaltă celulă (sus_K ≥ vârf).
  const K = plan.felii.length;
  const felii: FeliaPiesei[] = plan.felii.map((f, k) => ({ jos: f.jos / s, sus: k === K - 1 ? varf : f.sus / s, grosime: f.sus - f.jos }));
  if (felii.some((f) => !(f.grosime > piele))) return { ok: false, motiv: 'subtire' };
  if (doc.foi.length + felii.length > PLAFON.foi) return { ok: false, motiv: 'plafon' };
  return { ok: true, kFoaie, foaie, kInst, inst, kPiesa, piesa, gasit, piele, m, felii };
}

export function comenziFelii(
  doc: Document, idFoaie: string, idInstanta: string, idElement: string, grila: GrilaElement, c: CerereFeliere,
): Feliere {
  const p = pregateste(doc, idFoaie, idInstanta, idElement, grila, c);
  if (!p.ok) return p;
  const { kFoaie, foaie, kInst, inst, kPiesa, piesa, gasit, piele, m, felii } = p;

  const opsModel = piesa.operatii.filter((o) => (o.tip === 'degrosare' || o.tip === 'finisare') && o.noduri.includes(idElement));
  const sculaContur = frezaContur(opsModel), W = latimeUrecheFelie(sculaContur.diametru);
  const idsFoi = new Set(doc.foi.map((f) => f.id)), ocupate = new Set<string>();
  const comenzi: Comanda[] = [], foi: string[] = [], instante: string[] = [];
  const grilaLocala = { nx: grila.nx, ny: grila.ny, celula: grila.celula, z: grila.z, m: IDENTITATE };
  // Găurile de centrare: două, pe diagonala cutiei urmei feliei de jos (care le cuprinde pe celelalte), la a = D + 2 + d / 2 de
  // cutie pe fiecare axă (deci la cel puțin atât de urmă: drumul conturului și marginea găurii rămân la 2 mm), aceleași pe
  // fiecare foaie; găurite cu freza conturului (ADR 0087: cât ea, în centru; până la dublul ei, în elice).
  let gauri: readonly { readonly x: number; readonly y: number }[] = [];
  const dg = c.gauri?.diametru;
  if (c.gauri) {
    if (dg === undefined || !(dg > 0) || !Number.isFinite(dg)) return { ok: false, motiv: 'gauri-diametru' };
    if (dg < sculaContur.diametru - TOLERANTA_GAURA || dg > 2 * sculaContur.diametru) return { ok: false, motiv: 'gauri-freza' };
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const ct of conturFelie(grilaLocala, felii[0]!)) {
      for (const v of ct.varfuri) {
        const q = aplica(m, v.p);
        x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
      }
    }
    const a = sculaContur.diametru + 2 + dg / 2;
    gauri = [{ x: x0 - a, y: y0 - a }, { x: x1 + a, y: y1 + a }];
    const mi = matriceInstanta(inst), r = dg / 2;
    for (const g of gauri) {
      const q = aplica(mi, g);
      if (q.x - r < 0 || q.y - r < 0 || q.x + r > foaie.stoc.latime || q.y + r > foaie.stoc.inaltime) return { ok: false, motiv: 'gauri-foaie' };
    }
  }
  for (const [k, fe] of felii.entries()) {
    let idF = idFoaieNoua(doc);
    for (let n = doc.foi.length + 1; idsFoi.has(idF); n++) idF = `f${n}`;
    idsFoi.add(idF);
    foi.push(idF);
    const idP = idNou(doc, ocupate);
    ocupate.add(idP);
    const idI = idNou(doc, ocupate);
    ocupate.add(idI);
    instante.push(idI);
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
    const grupe = contururi.length > 0 ? grupeRol(doarContur, 'exterior') ?? [] : [];
    // Urechile la locuri alese (ADR 0394, întrebarea 7, a; felia 21.C↑e): degroșarea și finisarea feliei le citesc din document și
    // nu le ating, deci rămân cât le cere conturul, nu doar pielea. Întâi contururile exterioare, apoi golurile (întrebarea 8, b;
    // felia 21.C↑l), cu urechile în dreptul insulelor din ele.
    const el = (id: string): ElementNod => contururi.find((c) => c.id === id)!;
    const poligon = (id: string): Contur => {
      const f = el(id).forma;
      return { inchis: true, varfuri: f.tip === 'cale' ? f.varfuri.map((v) => ({ p: v.p, s: { tip: 'L' as const } })) : [] };
    };
    const varf0 = (id: string): { x: number; y: number } => { const f = el(id).forma; return f.tip === 'cale' ? f.varfuri[0]!.p : { x: NaN, y: NaN }; };
    const locuri = new Map<string, { x: number; y: number }[]>();
    for (const g of grupe) {
      if (g.latura !== 'exterior') continue;
      for (const id of g.noduri) locuri.set(id, urechiCareIncap(el(id), m, sculaContur.diametru, W));
    }
    const exterioare = [...locuri.keys()], goluri = grupe.filter((g) => g.latura === 'interior').flatMap((g) => g.noduri);
    for (const id of goluri) {
      // Insulele direct în gol: exterioarele din el care nu stau într-un alt gol din el.
      const inGol = (x: string, gol: string): boolean => inRegiune(varf0(x), [poligon(gol)]);
      const alteGoluri = goluri.filter((x) => x !== id && inGol(x, id));
      const insule = exterioare.filter((x) => inGol(x, id) && !alteGoluri.some((a) => inGol(x, a)));
      locuri.set(id, urechiGol(el(id), insule.map((x) => ({ el: el(x), locuri: locuri.get(x) ?? [] })), m, sculaContur.diametru, W));
    }
    for (const g of grupe) {
      ops.push({
        id: g.id === 'exterior' ? 'contur' : `contur-${g.id}`, tip: 'profil', noduri: [...g.noduri], scula: structuredClone(sculaContur),
        latura: g.latura, sens: 'urcare', adancime: t, pas: opsModel[0]?.pas ?? 3,
        urechi: g.latura === 'exterior' || g.latura === 'interior'
          ? {
            numar: URECHI_FELIE, latime: W, grosime: Math.min(2, t / 2), mod: 'alese',
            locuri: Object.fromEntries(g.noduri.map((id) => [id, locuri.get(id) ?? []])),
          }
          : null,
        rampa: null, intrari: null, colturi: null,
      });
    }
    const cercuri: ElementNod[] = gauri.map((g, q) => {
      let id = `gaura-${q + 1}`;
      for (let n = 2; ids.has(id); n++) id = `gaura-${q + 1}-${n}`;
      ids.add(id);
      return { tip: 'element', id, matrice: { ...IDENTITATE, e: g.x, f: g.y }, forma: { tip: 'cerc', raza: (dg ?? 0) / 2 } };
    });
    if (cercuri.length > 0) {
      let idOp = 'gauri';
      for (let n = 2; ops.some((o) => o.id === idOp); n++) idOp = `gauri-${n}`;
      ops.push({
        id: idOp, tip: 'gaurire', noduri: cercuri.map((e) => e.id), scula: structuredClone(sculaContur), latura: 'interior', sens: 'urcare',
        adancime: t, pas: opsModel[0]?.pas ?? 3, urechi: null, rampa: null, intrari: null, colturi: null,
      });
    }
    const nume = `${piesa.nume ?? ''} ${k + 1}/${felii.length}`.trim();
    let idG = 'g';
    for (let n = 2; ids.has(idG); n++) idG = `g${n}`;
    const nou: Piesa = { id: idP, nume, radacina: { tip: 'grup', id: idG, matrice: { ...IDENTITATE }, copii: [model, ...contururi, ...cercuri] }, operatii: ops };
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
  return { ok: true, comanda: { tip: 'lot', comenzi }, foi, instante, felii };
}
