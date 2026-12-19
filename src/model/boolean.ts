/**
 * Booleanul formelor (ADR 0067; pe oricâte forme, ADR 0186), partea pură: unirea, scăderea și intersecția formelor închise
 * alese, fiecare cu un singur contur. Contururile sunt cele pe care le-ar tăia CAM-ul (în lume; cubicele ca biarce la
 * toleranța proiectului), iar operația vine din cavalier (prin fațada `geom/offset.ts`), câte două contururi deodată:
 * liniile și arcele rămân exacte, cercurile rămân cercuri. Scăderea scoate din PRIMA formă aleasă toate celelalte. Rezultatul
 * înlocuiește formele care au contat: fiecare regiune devine o piesă nouă (un singur contur: o cale; cu găuri: un grup, ca la
 * import, cu operația exterioară pe contur și cea interioară pe găuri). Se calculează în workerul CAM (ADR 0186 §3).
 */
import { conturFaraCubice } from '../geom/biarce.ts';
import type { Contur } from '../geom/conturBaza.ts';
import { booleanContururi, type OperatieBoolean } from '../geom/offset.ts';
import { inRegiune } from '../geom/distanta.ts';
import { TOLERANTA_PROIECT } from '../geom/toleranta.ts';
import type { Document, FormaDoc, VarfDoc } from './document.ts';
import { conturElement, esteContur } from './forme.ts';
import { elementeFoaie } from './lume.ts';

export type { OperatieBoolean };

/**
 * De ce booleanul nu se poate face. `relief`: o formă aleasă e un relief (ADR 0310), nu un contur. `multe`: peste
 * `FORME_BOOLEAN_MAXIM`. `complicat`: o parte ar rămâne o insulă într-o gaură (`golMinus`), sau
 * scăderea ar face o gaură într-un gol (`regiuneMinus`); găurile care se suprapun la unire se unesc (10.7↑a-2). ADR 0186 §2:
 * se face în doi pași.
 */
export type MotivBoolean = 'doua' | 'compusa' | 'deschisa' | 'disjuncte' | 'nimic-comun' | 'gol' | 'esuat' | 'relief' | 'multe' | 'complicat';

/** Câte forme primește booleanul deodată (fiecare pas e un boolean de două contururi; cel mult ~N² pași la unire). */
export const FORME_BOOLEAN_MAXIM = 200;

/** O formă nouă a rezultatului: conturul exterior, găurile (în aceleași coordonate) și locul instanței (mm ai foii). */
export type FormaBoolean = { readonly forma: FormaDoc; readonly gauri: readonly FormaDoc[]; readonly x: number; readonly y: number };

/** Rezultatul booleanului: formele noi și instanțele de șters, sau motivul refuzului. */
export type RezultatBoolean = { readonly forme: readonly FormaBoolean[]; readonly sterse: readonly string[] } | MotivBoolean;

/** Pură: calea unui contur, cu originea în `o` (linii, arce; cubicele nu mai sunt). */
function caleDin(k: Contur, o: { readonly x: number; readonly y: number }): FormaDoc {
  const rel = (q: { readonly x: number; readonly y: number }) => ({ x: q.x - o.x, y: q.y - o.y });
  return {
    tip: 'cale', inchis: true,
    varfuri: k.varfuri.map((v): VarfDoc => ({
      p: rel(v.p), s: v.s.tip === 'A' ? { tip: 'A', bulge: v.s.bulge } : v.s.tip === 'C' ? { tip: 'C', c1: rel(v.s.c1), c2: rel(v.s.c2) } : { tip: 'L' },
    })),
  };
}

/** O regiune: conturul exterior și găurile, toate închise, în lume. */
type Regiune = { readonly exterior: Contur; readonly gauri: readonly Contur[] };

/** Eșecul unui pas; în afara funcțiilor pure, devine motivul. */
class Refuz extends Error {
  readonly motiv: MotivBoolean;
  constructor(motiv: MotivBoolean) { super(motiv); this.motiv = motiv; }
}

/** Pasul de bază: booleanul a două contururi simple; motorul refuzat = `esuat`. */
function pas(a: Contur, b: Contur, op: OperatieBoolean): { readonly regiuni: readonly Regiune[]; readonly relatie: string } {
  const r = booleanContururi(a, b, op);
  if (!r.ok) throw new Refuz('esuat');
  return r;
}

/** Interiorul lui `a` și al lui `b` au ceva comun (sau se ating): unirea lor nu e doar alăturarea. */
const seAting = (a: Contur, b: Contur): boolean => pas(a, b, 'reuniune').relatie !== 'disjuncte';

/** `a` stă în întregime în `b` (scăderea lui `b` din `a` nu lasă nimic). */
const cuprins = (a: Contur, b: Contur): boolean => pas(a, b, 'diferenta').regiuni.length === 0;

/** Un punct al conturului, pentru a afla în ce regiune stă (contururile nu se taie între ele). */
const punct = (c: Contur) => c.varfuri[0]!.p;

/**
 * O gaură (un gol, contur simplu) minus un contur: bucățile golului care rămân. Dacă `c` ar sta ca o insulă în gaură, golul
 * ar avea el însuși o gaură: refuzat (`complicat`).
 */
function golMinus(h: Contur, c: Contur): Contur[] {
  const d = pas(h, c, 'diferenta');
  if (d.relatie === 'disjuncte') return [h];
  if (d.regiuni.some((g) => g.gauri.length > 0)) throw new Refuz('complicat');
  return d.regiuni.map((g) => g.exterior);
}

/**
 * Regiunea minus un contur simplu (scăderea, ADR 0186 §2): golurile pe care `c` le atinge se unesc întâi cu el (într-un singur
 * gol), apoi golul se scoate din exterior; golurile neatinse rămân în bucata care le cuprinde. Un `c` care nu atinge
 * exteriorul, sau stă întreg într-o gaură, nu schimbă nimic (`atins: false`).
 */
function regiuneMinus(r: Regiune, c: Contur): { readonly bucati: readonly Regiune[]; readonly atins: boolean } {
  if (!seAting(r.exterior, c) || r.gauri.some((h) => cuprins(c, h))) return { bucati: [r], atins: false };
  let m = c;
  let rest = [...r.gauri];
  for (let schimbat = true; schimbat;) {
    schimbat = false;
    const ramase: Contur[] = [];
    for (const h of rest) {
      if (!seAting(m, h)) { ramase.push(h); continue; }
      const u = pas(m, h, 'reuniune');
      if (u.regiuni.length !== 1 || u.regiuni[0]!.gauri.length > 0) throw new Refuz('complicat');
      m = u.regiuni[0]!.exterior;
      schimbat = true;
    }
    rest = ramase;
  }
  const d = pas(r.exterior, m, 'diferenta');
  if (d.regiuni.length === 0) return { bucati: [], atins: true };
  const bucati = d.regiuni.map((g) => ({ exterior: g.exterior, gauri: [...g.gauri] }));
  for (const h of rest) {
    const gazda = bucati.find((b) => inRegiune(punct(h), [b.exterior]));
    if (!gazda) throw new Refuz('esuat');
    gazda.gauri.push(h);
  }
  return { bucati, atins: true };
}

/** Scăderea (ADR 0186 §2): din piesă (prima formă aleasă) se scot, pe rând, toate celelalte; ține minte care au atins-o. */
function scade(piesa: Contur, altele: readonly Contur[]): { readonly regiuni: readonly Regiune[]; readonly atinse: readonly boolean[] } {
  let regiuni: Regiune[] = [{ exterior: piesa, gauri: [] }];
  const atinse = altele.map((c) => {
    let atins = false;
    regiuni = regiuni.flatMap((r) => { const x = regiuneMinus(r, c); atins ||= x.atins; return [...x.bucati]; });
    return atins;
  });
  return { regiuni, atinse };
}

/**
 * Intersecția (ADR 0186 §2): partea comună tuturor, pas cu pas. Intersecția a două regiuni fără găuri n-are găuri (complementul
 * ei e unirea a două mulțimi nemărginite, conexe, deci e conex), așa că fiecare pas taie doar exteriorul unor bucăți fără găuri;
 * un pas al motorului care ar întoarce totuși o gaură e un eșec.
 */
function intersecteaza(contururi: readonly Contur[]): Regiune[] {
  let bucati: Contur[] = [contururi[0]!];
  for (const c of contururi.slice(1)) {
    bucati = bucati.flatMap((b) => pas(b, c, 'intersectie').regiuni.map((g) => {
      if (g.gauri.length > 0) throw new Refuz('esuat');
      return g.exterior;
    }));
    if (bucati.length === 0) return [];
  }
  return bucati.map((exterior) => ({ exterior, gauri: [] }));
}

/** O componentă a unirii: regiunea și formele (indicii lor) care au intrat în ea. */
type Componenta = { exterior: Contur; gauri: Contur[]; readonly forme: number[] };

/**
 * Unirea (ADR 0186 §2): fiecare contur se alătură componentelor pe care le atinge (nu și celor în a căror gaură stă întreg);
 * găurile vechi pierd ce acoperă noua parte, partea comună a două găuri rămâne gaură, iar găurile noi vin din unirea
 * exterioarelor. O insulă care ar rămâne într-o gaură se refuză (`complicat`).
 */
function uneste(contururi: readonly Contur[]): Componenta[] {
  let comp: Componenta[] = [];
  contururi.forEach((c, i) => {
    const atinse: Componenta[] = [];
    const neatinse: Componenta[] = [];
    for (const k of comp) {
      const inGaura = k.gauri.some((h) => cuprins(c, h));
      (!inGaura && seAting(k.exterior, c) ? atinse : neatinse).push(k);
    }
    let noua: Componenta = { exterior: c, gauri: [], forme: [i] };
    for (const k of atinse) {
      const u = pas(noua.exterior, k.exterior, 'reuniune');
      if (u.regiuni.length !== 1) throw new Refuz('esuat');
      // O gaură a unirii e ce nu acoperă niciuna: din fiecare gaură, partea din afara exteriorului celeilalte componente, plus
      // partea comună a două găuri (una dintr-o componentă, una din cealaltă; și când una stă întreagă în cealaltă: recenzia
      // 10.7↑a), o singură dată. Partea comună a două contururi simple n-are găuri (ca la intersecție).
      const comune = noua.gauri.flatMap((h) => k.gauri.flatMap((g) => (seAting(h, g) ? pas(h, g, 'intersectie').regiuni : []).map((r) => {
        if (r.gauri.length > 0) throw new Refuz('esuat');
        return r.exterior;
      })));
      const gauri = [
        ...noua.gauri.flatMap((h) => golMinus(h, k.exterior)),
        ...k.gauri.flatMap((h) => golMinus(h, noua.exterior)),
        ...comune,
        ...u.regiuni[0]!.gauri,
      ];
      noua = { exterior: u.regiuni[0]!.exterior, gauri, forme: [...noua.forme, ...k.forme] };
    }
    // O componentă rămasă întreagă într-o gaură nouă rămâne o regiune separată (o insulă), neschimbată.
    comp = [...neatinse, noua];
  });
  return comp;
}

/**
 * Pură: booleanul formelor alese (`selectie`, în ordinea alegerii), sau motivul: mai puțin de două, peste plafon, una are mai
 * multe contururi sau e deschisă, niciuna nu le atinge pe celelalte (unirea și scăderea n-ar schimba nimic), nu au nimic comun
 * (intersecția), nu rămâne nimic (scăderea), un caz pe care pașii nu-l pot ține (`complicat`), sau motorul a refuzat. Întoarce
 * formele noi și instanțele de șters: doar cele care au contat (la unire, componentele cu cel puțin două forme; la scădere,
 * piesa și formele care au atins-o; la intersecție, toate).
 */
export function booleanSelectie(doc: Document, indexFoaie: number, selectie: readonly string[], op: OperatieBoolean): RezultatBoolean {
  const foaie = doc.foi[indexFoaie];
  const ids = [...new Set(selectie)].filter((id) => foaie?.instante.some((i) => i.id === id));
  if (ids.length < 2) return 'doua';
  if (ids.length > FORME_BOOLEAN_MAXIM) return 'multe';
  const elemente = elementeFoaie(doc, indexFoaie);
  const contururi: Contur[] = [];
  for (const id of ids) {
    const ale = elemente.filter((e) => e.instanta === id);
    if (ale.length !== 1) return ale.some((e) => !esteContur(e)) ? 'relief' : 'compusa';
    const e0 = ale[0]!;
    if (!esteContur(e0)) return 'relief';
    const c = conturElement(e0);
    if (!c.inchis) return 'deschisa';
    const f = c.varfuri.some((v) => v.s.tip === 'C') ? conturFaraCubice(c, TOLERANTA_PROIECT) : { ok: true as const, contur: c };
    if (!f.ok) return 'esuat';
    contururi.push(f.contur);
  }
  try {
    let regiuni: readonly Regiune[];
    let sterse: readonly string[];
    if (op === 'reuniune') {
      const comp = uneste(contururi).filter((k) => k.forme.length > 1);
      if (comp.length === 0) return 'disjuncte';
      regiuni = comp;
      sterse = comp.flatMap((k) => k.forme).sort((a, b) => a - b).map((i) => ids[i]!);
    } else if (op === 'diferenta') {
      const r = scade(contururi[0]!, contururi.slice(1));
      if (!r.atinse.some(Boolean)) return 'disjuncte';
      if (r.regiuni.length === 0) return 'gol';
      regiuni = r.regiuni;
      sterse = [ids[0]!, ...ids.slice(1).filter((_, k) => r.atinse[k])];
    } else {
      regiuni = intersecteaza(contururi);
      if (regiuni.length === 0) return 'nimic-comun';
      sterse = ids;
    }
    const forme = regiuni.map((g): FormaBoolean => {
      const o = punct(g.exterior);
      return { forma: caleDin(g.exterior, o), gauri: g.gauri.map((h) => caleDin(h, o)), x: o.x, y: o.y };
    });
    return { forme, sterse };
  } catch (e) {
    if (e instanceof Refuz) return e.motiv;
    throw e;
  }
}
