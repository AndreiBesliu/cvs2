import { CAPABILITATI, esteCapabilitate, type Capabilitate } from './capabilitati.ts';
import { capabilitatiPlan, dreptDin, RE_NIVEL, ZI_MS, type Drept, type Plan } from './conturi.ts';
import { planEfectiv } from './conturiPlan.ts';

/**
 * Abonamentele (ADR 0400), comune serverului, paginii `/admin` și panoului din editor: forma catalogului (nivelurile, prețurile,
 * reducerile) și judecata lui, catalogul de pornire, valabilitatea unui abonament Stripe cu grația și planul efectiv cu
 * abonamentul. Catalogul stă în Firestore (`abonamente/catalog`), scris din admin (owner-ul și cine are
 * `abonamente.administreaza`, Q11 b) și dus în Stripe de server (§G); aici e doar forma lui. Nu e în pachetul de pornire și nu importă nimic din `src/`.
 */

export const PERIOADE = ['luna', 'an'] as const;
export type Perioada = (typeof PERIOADE)[number];

/** Grația la plata eșuată, în zile (ADR 0400, Q4: o zi, setabilă din admin, ca `zileGratie` în `setari/conturi`). */
export const GRATIE_IMPLICITA = 1;
export const MARGINI_GRATIE = { min: 0, max: 30 } as const;

/** Catalogul instanței (§G, 17), scris doar de server; închis clientului de regulile implicite. */
export const CALE_CATALOG = { colectie: 'abonamente', id: 'catalog' } as const;

/** Grația din documentul setărilor conturilor: întreagă, din margini; altfel implicitul. */
export function zileGratieDin(setari: unknown): number {
  const v = typeof setari === 'object' && setari !== null ? (setari as Record<string, unknown>)['zileGratie'] : undefined;
  return typeof v === 'number' && Number.isInteger(v) && v >= MARGINI_GRATIE.min && v <= MARGINI_GRATIE.max ? v : GRATIE_IMPLICITA;
}

/** Marginile catalogului: sumele în cenți EUR, numărul nivelurilor și al reducerilor, textele. */
export const MARGINI_CATALOG = {
  pret: { min: 100, max: 100_000 },
  niveluri: 12,
  reduceri: 50,
  nume: 40,
  descriere: 300,
  procent: { min: 1, max: 100 },
  suma: { min: 1, max: 100_000 },
  luni: { min: 1, max: 36 },
  folosiri: { min: 1, max: 100_000 },
} as const;

export type Text2 = { readonly ro: string; readonly en: string };
/** Un preț al nivelului: suma în cenți EUR și id-ul lui din Stripe (null până îl face serverul). */
export type PretNivel = { readonly suma: number; readonly stripe: string | null };

export type Nivel = {
  readonly id: string;
  readonly nume: Text2;
  readonly descriere: Text2;
  /** Din catalogul din cod (`shared/capabilitati.ts`): un nivel nou nu aduce cod nou (ADR 0400 §G, 21). */
  readonly capabilitati: readonly Capabilitate[];
  readonly ordine: number;
  /** Ascuns: nu mai e de ales, dar abonații lui rămân pe el (Q9 a). */
  readonly vizibil: boolean;
  readonly preturi: { readonly [P in Perioada]: PretNivel };
  readonly stripeProdus: string | null;
  /** Crește la fiecare schimbare a capabilităților; abonații o văd ca „planul tău oferă acum altceva” (§G, 21a). */
  readonly revizie: number;
};

export type DurataReducere = { readonly fel: 'o-data' } | { readonly fel: 'totdeauna' } | { readonly fel: 'luni'; readonly luni: number };

export type Reducere = {
  readonly id: string;
  /** Codul promoțional, scris de om în Checkout: majuscule și cifre. */
  readonly cod: string;
  readonly fel: 'procent' | 'suma';
  /** Procentul (1–100) sau suma în cenți EUR. */
  readonly valoare: number;
  readonly durata: DurataReducere;
  /** Nivelurile pe care merge; gol: pe toate. */
  readonly niveluri: readonly string[];
  /** Până când se poate folosi (ms), sau fără sfârșit. */
  readonly pana: number | null;
  readonly maxFolosiri: number | null;
  readonly activa: boolean;
  readonly stripeCupon: string | null;
  readonly stripeCod: string | null;
};

export type Catalog = { readonly versiune: number; readonly niveluri: readonly Nivel[]; readonly reduceri: readonly Reducere[] };

const text = (ro: string, en: string): Text2 => ({ ro, en });
const pret = (luna: number, an: number): Nivel['preturi'] => ({ luna: { suma: luna, stripe: null }, an: { suma: an, stripe: null } });
const HOBBY: readonly Capabilitate[] = ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina'];
const PRO: readonly Capabilitate[] = [...HOBBY, 'cloud', '3d', 'planse', 'posturi-atelier'];

/** Catalogul de pornire (Q1 a, Q2 a): pus o dată din admin, apoi schimbat acolo. */
export const CATALOG_PORNIRE: Catalog = {
  versiune: 0,
  niveluri: [
    {
      id: 'hobby', nume: text('Hobby', 'Hobby'),
      descriere: text('Desenul, CAM-ul 2D, G-code pentru familia GRBL, senderul, câte o foaie pe export.',
        'Drawing, 2D CAM, G-code for the GRBL family, the sender, one sheet per export.'),
      capabilitati: HOBBY, ordine: 1, vizibil: true, preturi: pret(999, 9999), stripeProdus: null, revizie: 0,
    },
    {
      id: 'pro', nume: text('Pro', 'Pro'),
      descriere: text('Tot ce are Hobby, plus relieful și 3D din modele, mai multe foi, biblioteca în cont și posturile atelierelor.',
        'Everything in Hobby, plus relief and 3D from models, several sheets, the library in your account and the workshop posts.'),
      capabilitati: PRO, ordine: 2, vizibil: true, preturi: pret(1999, 19900), stripeProdus: null, revizie: 0,
    },
    {
      id: 'atelier', nume: text('Atelier', 'Workshop'),
      descriere: text('Tot ce are Pro, pentru un atelier de producție.', 'Everything in Pro, for a production workshop.'),
      capabilitati: [...CAPABILITATI], ordine: 3, vizibil: true, preturi: pret(4999, 49900), stripeProdus: null, revizie: 0,
    },
  ],
  reduceri: [],
};

/* ── Judecata catalogului (§G, 18): fiecare greșeală are codul ei, citit de admin lângă câmp ────────────────────────── */

export type ProblemaCatalog =
  | 'forma' | 'niveluri-multe' | 'nivel-id' | 'nivel-dublu' | 'nivel-nume' | 'nivel-descriere' | 'nivel-capabilitati'
  | 'nivel-pret' | 'nivel-stripe' | 'reduceri-multe' | 'reducere-id' | 'reducere-cod' | 'reducere-dubla' | 'reducere-valoare'
  | 'reducere-durata' | 'reducere-niveluri' | 'reducere-limite' | 'reducere-stripe';

const RE_ID = RE_NIVEL;
const RE_COD = /^[A-Z0-9]{3,20}$/;
const RE_CONTROL = /[\u0000-\u001f\u007f]/;

type Obiect = Record<string, unknown>;
const obiect = (x: unknown): x is Obiect => typeof x === 'object' && x !== null && !Array.isArray(x);
const intreg = (x: unknown, min: number, max: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
const stripeId = (x: unknown, prefix: string) => x === null || (typeof x === 'string' && new RegExp(`^${prefix}_[A-Za-z0-9]{1,250}$`).test(x));

function textBun(x: unknown, max: number, gol: boolean): boolean {
  if (!obiect(x)) return false;
  return [x['ro'], x['en']].every((v) => typeof v === 'string' && !RE_CONTROL.test(v) && v === v.trim()
    && (gol || v !== '') && [...v].length <= max);
}

function problemeNivel(n: unknown, p: Set<ProblemaCatalog>): void {
  if (!obiect(n)) { p.add('forma'); return; }
  if (typeof n['id'] !== 'string' || !RE_ID.test(n['id'])) p.add('nivel-id');
  if (!textBun(n['nume'], MARGINI_CATALOG.nume, false)) p.add('nivel-nume');
  if (!textBun(n['descriere'], MARGINI_CATALOG.descriere, true)) p.add('nivel-descriere');
  const c = n['capabilitati'];
  if (!Array.isArray(c) || c.length === 0 || new Set(c).size !== c.length || !c.every((x) => typeof x === 'string' && esteCapabilitate(x))) {
    p.add('nivel-capabilitati');
  }
  if (!intreg(n['ordine'], 0, 1000) || typeof n['vizibil'] !== 'boolean' || !intreg(n['revizie'], 0, Number.MAX_SAFE_INTEGER)) p.add('forma');
  if (!stripeId(n['stripeProdus'], 'prod')) p.add('nivel-stripe');
  const pr = n['preturi'];
  if (!obiect(pr)) { p.add('nivel-pret'); return; }
  for (const per of PERIOADE) {
    const x = pr[per];
    if (!obiect(x) || !intreg(x['suma'], MARGINI_CATALOG.pret.min, MARGINI_CATALOG.pret.max)) p.add('nivel-pret');
    else if (!stripeId(x['stripe'], 'price')) p.add('nivel-stripe');
  }
}

function durataBuna(d: unknown): boolean {
  if (!obiect(d)) return false;
  if (d['fel'] === 'o-data' || d['fel'] === 'totdeauna') return true;
  return d['fel'] === 'luni' && intreg(d['luni'], MARGINI_CATALOG.luni.min, MARGINI_CATALOG.luni.max);
}

function problemeReducere(r: unknown, niveluri: ReadonlySet<string>, p: Set<ProblemaCatalog>): void {
  if (!obiect(r)) { p.add('forma'); return; }
  if (typeof r['id'] !== 'string' || !RE_ID.test(r['id'])) p.add('reducere-id');
  if (typeof r['cod'] !== 'string' || !RE_COD.test(r['cod'])) p.add('reducere-cod');
  const m = r['fel'] === 'procent' ? MARGINI_CATALOG.procent : r['fel'] === 'suma' ? MARGINI_CATALOG.suma : null;
  if (m === null) p.add('forma');
  else if (!intreg(r['valoare'], m.min, m.max)) p.add('reducere-valoare');
  if (!durataBuna(r['durata'])) p.add('reducere-durata');
  const n = r['niveluri'];
  if (!Array.isArray(n) || !n.every((x) => typeof x === 'string' && niveluri.has(x)) || new Set(n).size !== n.length) p.add('reducere-niveluri');
  const pana = r['pana'];
  const max = r['maxFolosiri'];
  if (!(pana === null || intreg(pana, 0, Number.MAX_SAFE_INTEGER))
    || !(max === null || intreg(max, MARGINI_CATALOG.folosiri.min, MARGINI_CATALOG.folosiri.max))) p.add('reducere-limite');
  if (typeof r['activa'] !== 'boolean') p.add('forma');
  if (!stripeId(r['stripeCupon'], 'coupon') && !(typeof r['stripeCupon'] === 'string' && /^[A-Za-z0-9_-]{1,200}$/.test(r['stripeCupon']))) {
    p.add('reducere-stripe');
  }
  if (!stripeId(r['stripeCod'], 'promo')) p.add('reducere-stripe');
}

/** Greșelile unui catalog, fiecare o dată; gol: bun. */
export function problemeCatalog(x: unknown): ProblemaCatalog[] {
  const p = new Set<ProblemaCatalog>();
  if (!obiect(x) || !intreg(x['versiune'], 0, Number.MAX_SAFE_INTEGER) || !Array.isArray(x['niveluri']) || !Array.isArray(x['reduceri'])) {
    return ['forma'];
  }
  const niveluri = x['niveluri'];
  const reduceri = x['reduceri'];
  if (niveluri.length > MARGINI_CATALOG.niveluri) p.add('niveluri-multe');
  if (reduceri.length > MARGINI_CATALOG.reduceri) p.add('reduceri-multe');
  for (const n of niveluri) problemeNivel(n, p);
  const ids = niveluri.map((n) => (obiect(n) ? n['id'] : null));
  if (new Set(ids).size !== ids.length) p.add('nivel-dublu');
  const idNiveluri = new Set(ids.filter((i): i is string => typeof i === 'string'));
  for (const r of reduceri) problemeReducere(r, idNiveluri, p);
  const coduri = reduceri.map((r) => (obiect(r) && typeof r['cod'] === 'string' ? r['cod'] : null));
  const idRed = reduceri.map((r) => (obiect(r) ? r['id'] : null));
  if (new Set(coduri).size !== coduri.length || new Set(idRed).size !== idRed.length) p.add('reducere-dubla');
  return [...p];
}

const ORDINE_CAP = new Map<string, number>(CAPABILITATI.map((c, i) => [c, i]));
const durataCurata = (d: DurataReducere): DurataReducere => (d.fel === 'luni' ? { fel: 'luni', luni: d.luni } : { fel: d.fel });

/**
 * Lista albă a unui catalog bun: doar câmpurile știute (un câmp necunoscut trimis din admin nu ajunge în catalog, în istoric
 * sau în audit), cu capabilitățile în ordinea catalogului din cod și nivelurile reducerilor sortate, deci aceeași listă în
 * altă ordine e același catalog.
 */
export function catalogCurat(c: Catalog): Catalog {
  return {
    versiune: c.versiune,
    niveluri: c.niveluri.map((n) => ({
      id: n.id, nume: { ro: n.nume.ro, en: n.nume.en }, descriere: { ro: n.descriere.ro, en: n.descriere.en },
      capabilitati: [...n.capabilitati].sort((a, b) => ORDINE_CAP.get(a)! - ORDINE_CAP.get(b)!), ordine: n.ordine, vizibil: n.vizibil,
      preturi: { luna: { suma: n.preturi.luna.suma, stripe: n.preturi.luna.stripe }, an: { suma: n.preturi.an.suma, stripe: n.preturi.an.stripe } },
      stripeProdus: n.stripeProdus, revizie: n.revizie,
    })),
    reduceri: c.reduceri.map((r) => ({
      id: r.id, cod: r.cod, fel: r.fel, valoare: r.valoare, durata: durataCurata(r.durata), niveluri: [...r.niveluri].sort(),
      pana: r.pana, maxFolosiri: r.maxFolosiri, activa: r.activa, stripeCupon: r.stripeCupon, stripeCod: r.stripeCod,
    })),
  };
}

/** Catalogul citit, dacă e bun (doar câmpurile știute); altfel null (serverul nu cade pe un catalog stricat: nu vinde nimic). */
export function catalogDin(x: unknown): Catalog | null {
  return problemeCatalog(x).length === 0 ? catalogCurat(x as Catalog) : null;
}

/* ── Abonamentul și planul efectiv (§C) ────────────────────────────────────────────────────────────────────────────── */

/** Stările unui abonament Stripe; altă valoare se poartă ca un abonament care nu e în vigoare. */
export type StareStripe =
  | 'active' | 'trialing' | 'past_due' | 'canceled' | 'unpaid' | 'incomplete' | 'incomplete_expired' | 'paused' | 'altceva';

/** Abonamentul ținut în `conturi/{uid}.abonament`, scris doar de webhook (§B, 5). Timpii în ms. */
export type Abonament = {
  readonly nivel: string;
  readonly perioada: Perioada;
  readonly stare: StareStripe;
  /** Începutul perioadei curente (la plata eșuată, al perioadei neplătite). */
  readonly perioadaDe: number;
  readonly perioadaPana: number;
  readonly anulatLaCapat: boolean;
};

const STARI: readonly StareStripe[] = ['active', 'trialing', 'past_due', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused'];

/** Abonamentul citit din document (timpii deja în ms); o stare necunoscută devine `altceva` (nu ține); altfel null. */
export function abonamentDin(x: unknown): Abonament | null {
  if (!obiect(x)) return null;
  const { nivel, perioada, stare, perioadaDe, perioadaPana, anulatLaCapat } = x;
  const timp = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (typeof nivel !== 'string' || !RE_NIVEL.test(nivel) || !(PERIOADE as readonly unknown[]).includes(perioada)) return null;
  if (!timp(perioadaDe) || !timp(perioadaPana) || typeof anulatLaCapat !== 'boolean' || typeof stare !== 'string') return null;
  return {
    nivel, perioada: perioada as Perioada, stare: (STARI as readonly string[]).includes(stare) ? stare as StareStripe : 'altceva',
    perioadaDe, perioadaPana, anulatLaCapat,
  };
}

/**
 * Până când ține abonamentul (ms), sau null dacă nu e în vigoare. Activ sau în probă: până la capătul perioadei, plus grația
 * (o reînnoire întârziată nu taie dreptul), sau exact până la capăt dacă e anulat la capăt. Cu plata eșuată: grația, de la
 * începutul perioadei neplătite (ancorată acolo, nu la primul eșec; `docs/PORTARE.md` §4). Restul stărilor: nu.
 */
export function sfarsitAbonament(a: Abonament, zileGratie: number): number | null {
  const g = zileGratie * ZI_MS;
  switch (a.stare) {
    case 'active':
    case 'trialing':
      return a.anulatLaCapat ? a.perioadaPana : a.perioadaPana + g;
    case 'past_due':
      return a.perioadaDe + g;
    default:
      return null;
  }
}

export function abonamentInVigoare(a: Abonament, zileGratie: number, acum: number): boolean {
  const s = sfarsitAbonament(a, zileGratie);
  return s !== null && acum < s;
}

/**
 * Abonamentul încă există în Stripe (poate reveni la plată): orice stare în afară de anulat și de expirat neplătit, chiar fără
 * drept acum (plata eșuată după grație, neplătit, în pauză). Un nivel cu astfel de abonați nu se șterge, iar schimbarea lui le
 * cere confirmarea (ADR 0400 §G 21): altfel, când plata reușește, abonatul plătește un nivel care nu mai e în catalog.
 */
export function abonamentExistent(a: { readonly stare: string }): boolean {
  return a.stare !== 'canceled' && a.stare !== 'incomplete_expired';
}

export type IntrarePlan = {
  /** Planul ținut în `conturi/{uid}.plan`. */
  readonly tinut: unknown;
  readonly probaPana: number | null;
  readonly personal: boolean;
  readonly abonament: Abonament | null;
  readonly catalog: Catalog;
  readonly zileGratie: number;
  readonly acum: number;
};

export type PlanCalculat = {
  readonly plan: Plan;
  /** Nivelul abonamentului, doar la `abonament`. */
  readonly nivel: string | null;
  readonly capabilitati: readonly Capabilitate[];
  /** Sfârșitul probei sau al abonamentului (`Drept.pana`). */
  readonly pana: number | null;
};

/**
 * Planul efectiv, pe server (§C, 7): personal > dezactivat > abonament în vigoare > gratuit > proba > expirat. Capabilitățile
 * unui abonament sunt ale nivelului din catalog, și ascuns; un nivel care nu mai e în catalog nu dă nimic.
 */
export function planCuAbonament(i: IntrarePlan): PlanCalculat {
  const fara = planEfectiv(i.tinut, i.probaPana, i.personal, i.acum);
  if (fara !== 'personal' && fara !== 'dezactivat' && i.abonament !== null && abonamentInVigoare(i.abonament, i.zileGratie, i.acum)) {
    const nivel = i.catalog.niveluri.find((n) => n.id === i.abonament?.nivel);
    if (nivel) return { plan: 'abonament', nivel: nivel.id, capabilitati: [...nivel.capabilitati], pana: sfarsitAbonament(i.abonament, i.zileGratie) };
  }
  return { plan: fara, nivel: null, capabilitati: capabilitatiPlan(fara), pana: fara === 'proba' ? i.probaPana : null };
}

/** Dreptul dat aplicației din planul calculat (cu nivelul, la un abonament). */
export function dreptCalculat(p: PlanCalculat, zileOffline: number, acum: number): Drept {
  return dreptDin(p.plan, p.pana, zileOffline, acum, p.nivel === null ? undefined : { id: p.nivel, capabilitati: p.capabilitati });
}
