/**
 * Straturile unui relief (ADR 0310 §1, §7; ADR 0320, felia 18.1↑j): editarea listei, pură. În document, straturile stau de
 * jos în sus (compusul pornește de la primul); „sus” mută un strat spre capătul listei, deasupra în compus. Fiecare schimbare
 * dă o formă nouă, cu forma veche neatinsă (jurnalul o pune la loc, cu hărțile ei: dalele rămân în bază după amprentă), sau
 * null când nu e nimic de făcut ori nu se poate (un strat care nu există, ultimul strat, plafonul de straturi).
 */
import { PLAFON, STRATURI_RELIEF_MAXIM, type Document, type Foaie, type FormaRelief, type ModRelief, type Nod, type RetetaStrat, type StratRelief } from './document.ts';

/** Ce se schimbă la un strat: ochiul, numele (gol = fără nume, arătat după id) și modul. */
export type SchimbareStrat = { readonly vizibil?: boolean; readonly nume?: string; readonly mod?: ModRelief };

/** Numele curățat: fără spațiile de la capete, tăiat la plafonul numelor; gol = fără nume. */
function numeCurat(nume: string): string | undefined {
  const n = nume.trim().slice(0, PLAFON.numeLungime);
  return n === '' ? undefined : n;
}

/** Stratul cu numele dat (sau fără nume), cu restul câmpurilor lui (și cele necunoscute) neatinse. */
function cuNume(s: StratRelief, nume: string | undefined): StratRelief {
  const { nume: _vechi, ...rest } = s;
  return nume === undefined ? rest : { ...rest, nume };
}

/** Stratul `id` cu schimbarea dată, sau null (nu există, ori nimic nu se schimbă). */
export function cuStrat(f: FormaRelief, id: string, sch: SchimbareStrat): FormaRelief | null {
  const k = f.straturi.findIndex((s) => s.id === id);
  const s = f.straturi[k];
  if (!s) return null;
  let nou: StratRelief = s;
  if (sch.vizibil !== undefined && sch.vizibil !== s.vizibil) nou = { ...nou, vizibil: sch.vizibil };
  if (sch.mod !== undefined && sch.mod !== s.mod) nou = { ...nou, mod: sch.mod };
  if (sch.nume !== undefined) {
    const n = numeCurat(sch.nume);
    if (n !== s.nume) nou = cuNume(nou, n);
  }
  if (nou === s) return null;
  return { ...f, straturi: f.straturi.map((x, i) => (i === k ? nou : x)) };
}

/** Stratul `id` mutat cu o poziție: `sus` deasupra celui de după el, `jos` sub cel dinainte; la margine, null. */
export function mutaStrat(f: FormaRelief, id: string, directie: 'sus' | 'jos'): FormaRelief | null {
  const k = f.straturi.findIndex((s) => s.id === id);
  if (k < 0) return null;
  const j = directie === 'sus' ? k + 1 : k - 1;
  if (j < 0 || j >= f.straturi.length) return null;
  const straturi = [...f.straturi];
  [straturi[k], straturi[j]] = [straturi[j]!, straturi[k]!];
  return { ...f, straturi };
}

/** Fără stratul `id`; ultimul strat nu pleacă (un relief are cel puțin unul): null. */
export function stergeStrat(f: FormaRelief, id: string): FormaRelief | null {
  if (f.straturi.length <= 1 || !f.straturi.some((s) => s.id === id)) return null;
  return { ...f, straturi: f.straturi.filter((s) => s.id !== id) };
}

/** Cel mai mic id liber de forma `sN` (N de la 1). */
export function idStratNou(f: FormaRelief): string {
  const folosite = new Set(f.straturi.map((s) => s.id));
  let n = 1;
  while (folosite.has(`s${n}`)) n++;
  return `s${n}`;
}

/**
 * Un strat nou, deasupra tuturor: harta lui (amprenta), numele, modul (implicit „adună”), vizibilitatea (implicit, vizibil) și
 * rețeta, dacă e un strat din formă (ADR 0325 §1); peste plafon, null.
 */
export function cuStratNou(
  f: FormaRelief, nou: { readonly dale: string; readonly nume: string; readonly mod?: ModRelief; readonly vizibil?: boolean; readonly reteta?: RetetaStrat },
): FormaRelief | null {
  if (f.straturi.length >= STRATURI_RELIEF_MAXIM) return null;
  const n = numeCurat(nou.nume);
  const s: StratRelief = {
    id: idStratNou(f), ...(n !== undefined ? { nume: n } : {}), mod: nou.mod ?? 'aduna', vizibil: nou.vizibil ?? true, dale: nou.dale,
    ...(nou.reteta ? { reteta: nou.reteta } : {}),
  };
  return { ...f, straturi: [...f.straturi, s] };
}

/**
 * Stratul `id` refăcut din rețeta lui schimbată (ADR 0325 §1, felia 19.1↑c): harta nouă și rețeta nouă, cu restul (numele,
 * modul, ochiul, câmpurile necunoscute) neatins; un strat fără rețetă sau lipsă, ori nimic schimbat, null.
 */
export function cuRetetaNoua(f: FormaRelief, id: string, dale: string, reteta: RetetaStrat): FormaRelief | null {
  const k = f.straturi.findIndex((s) => s.id === id), s = f.straturi[k];
  if (!s?.reteta) return null;
  if (s.dale === dale && JSON.stringify(s.reteta) === JSON.stringify(reteta)) return null;
  const straturi = [...f.straturi];
  straturi[k] = { ...s, dale, reteta };
  return { ...f, straturi };
}

/**
 * Stratul `id` cu harta nouă dată de o operație (ADR 0325 §2, §4, răspunsul 2a; Zero și Zero Rest, felia 19.1↑d): o operație
 * coace stratul, deci își pierde rețeta și `conservativ` (v47: valorile nu mai sunt maximul suprafeței pe celulă); restul
 * (numele, modul, ochiul, câmpurile necunoscute) rămâne. Aceeași hartă: nimic de
 * schimbat, null (și rețeta rămâne); stratul lipsă, null.
 */
export function cuStratCopt(f: FormaRelief, id: string, dale: string): FormaRelief | null {
  const k = f.straturi.findIndex((s) => s.id === id), s = f.straturi[k];
  if (!s || s.dale === dale) return null;
  const { reteta: _r, conservativ: _c, ...rest } = s;
  const straturi = [...f.straturi];
  straturi[k] = { ...rest, dale };
  return { ...f, straturi };
}

/** Câte straturi sunt ascunse: nu intră în compus, deci nici în ce se taie (ADR 0310 §1). */
export function straturiAscunse(f: FormaRelief): number {
  return f.straturi.reduce((n, s) => n + (s.vizibil ? 0 : 1), 0);
}

/**
 * Relieful ales (ADR 0320): elementul-relief al singurei instanțe alese pe foaie, dacă piesa ei are exact unul (altfel nu se
 * știe pe care se pune un strat nou), cu numele lui (al elementului, apoi al piesei, apoi id-ul elementului).
 */
export function reliefAles(doc: Document, alese: readonly string[], foaie: Foaie | undefined): { readonly nod: string; readonly forma: FormaRelief; readonly nume: string } | null {
  if (alese.length !== 1 || !foaie) return null;
  const i = foaie.instante.find((x) => x.id === alese[0]);
  const p = i ? doc.piese.find((x) => x.id === i.piesa) : undefined;
  if (!p) return null;
  const gasite: Array<{ readonly id: string; readonly nume: string | undefined; readonly forma: FormaRelief }> = [];
  const cauta = (n: Nod): void => {
    if (n.tip === 'grup') for (const c of n.copii) cauta(c);
    else if (n.forma.tip === 'relief') gasite.push({ id: n.id, nume: n.nume, forma: n.forma });
  };
  cauta(p.radacina);
  const g = gasite.length === 1 ? gasite[0] : undefined;
  return g ? { nod: g.id, forma: g.forma, nume: g.nume ?? p.nume ?? g.id } : null;
}

/**
 * Cum se citește grila CAM a unui relief (documentul v47, ADR 0350, felia 20.1↑k; linia 3D). Un strat `conservativ` ține
 * maximul suprafeței pe celulă (un relief făcut dintr-un model), deci se citește ca modelul, pe celulă, fără interpolare:
 * - `conservativ`: un singur strat vizibil, conservativ, pe „Adună”: compusul e chiar stratul, ca programul modelului;
 * - `interpolat`: niciun strat conservativ vizibil: citirea de azi (ADR 0312), octet cu octet;
 * - `refuz`: orice altă așezare cu un strat conservativ vizibil. Interpolarea l-ar coborî sub model (proba pe programul tăiat:
 *   până la ~1 mm, pe pereții abrupți), iar un amestec citit pe celulă nu mai e marginea de sus a suprafeței: un strat fără
 *   câmp nu e un maxim (`amestec`); două straturi conservative (`multe`) sau alt mod decât „Adună” (`mod`) nu păstrează
 *   maximul pe celulele acoperite doar în parte. Amestecurile, mai târziu, doar la cererea owner-ului, cu oracolul lor.
 * Aceeași decizie o iau lucrarea (`reliefElement`, deci și feliile laserului și zonele) și panoul straturilor.
 */
export type CitireRelief =
  | { readonly fel: 'interpolat' | 'conservativ' }
  | { readonly fel: 'refuz'; readonly cod: 'amestec' | 'multe' | 'mod'; readonly cons: readonly string[]; readonly fara: readonly string[] };

export function citireRelief(forma: FormaRelief): CitireRelief {
  const vizibile = forma.straturi.filter((st) => st.vizibil), cons = vizibile.filter((st) => st.conservativ === true);
  if (cons.length === 0) return { fel: 'interpolat' };
  if (vizibile.length === 1 && cons[0]!.mod === 'aduna') return { fel: 'conservativ' };
  const nume = (st: StratRelief): string => st.nume ?? st.id;
  const fara = vizibile.filter((st) => st.conservativ !== true);
  const cod = fara.length > 0 ? 'amestec' : cons.length > 1 ? 'multe' : 'mod';
  return { fel: 'refuz', cod, cons: cons.map(nume), fara: fara.map(nume) };
}

/** Motivul refuzului citirii, pentru lucrare (în română, ca motivele lucrării). */
export function motivCitire(r: Extract<CitireRelief, { fel: 'refuz' }>): string {
  const lista = (xs: readonly string[]): string => xs.map((x) => `„${x}”`).join(', ');
  if (r.cod === 'amestec') return `relieful făcut din model (${lista(r.cons)}) se taie ca modelul doar singur: ascunde sau șterge straturile fără câmpul modelului (${lista(r.fara)})`;
  if (r.cod === 'multe') return `un relief făcut din model se taie ca modelul doar cu un singur strat vizibil, nu cu ${r.cons.length} (${lista(r.cons)})`;
  return `stratul ${lista(r.cons)}, făcut din model, se taie ca modelul doar pe „Adună”: pune-l înapoi pe „Adună”`;
}
