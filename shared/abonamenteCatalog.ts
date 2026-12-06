import { problemeCatalog, PERIOADE, type Catalog, type Nivel, type Perioada, type ProblemaCatalog, type Reducere } from './abonamente.ts';
import type { Capabilitate } from './capabilitati.ts';

/**
 * Catalogul abonamentelor scris din admin (ADR 0400 §G), partea pură a serverului: din catalogul din bază și cel cerut,
 * catalogul de scris (id-urile Stripe puse doar de server, revizia nivelurilor, versiunea următoare) și pașii de făcut în
 * Stripe. În Stripe un preț nu se schimbă: un preț nou ia locul celui vechi, care se arhivează. Un cupon nu se schimbă nici
 * el: alte condiții fac un cupon și un cod nou, iar codul vechi se oprește. Un nivel cu abonați nu se șterge (se ascunde),
 * iar o schimbare a capabilităților lui cere confirmarea, cu numărul abonaților (Q9). Fără importuri din `src/`.
 */

export type PasStripe =
  | { readonly fel: 'produs'; readonly nivel: string }
  | { readonly fel: 'produs-la-zi'; readonly nivel: string }
  | { readonly fel: 'produs-arhivat'; readonly nivel: string; readonly produs: string; readonly preturi: readonly string[] }
  | { readonly fel: 'pret'; readonly nivel: string; readonly perioada: Perioada; readonly suma: number; readonly vechi: string | null }
  | { readonly fel: 'reducere'; readonly reducere: string; readonly vechiCod: string | null }
  | { readonly fel: 'cod-activ'; readonly reducere: string; readonly cod: string; readonly activ: boolean };

export type Confirmare = {
  readonly nivel: string;
  readonly abonati: number;
  readonly adaugate: readonly Capabilitate[];
  readonly scoase: readonly Capabilitate[];
};

export type Pregatire =
  | { readonly fel: 'bun'; readonly catalog: Catalog; readonly pasi: readonly PasStripe[]; readonly confirmari: readonly Confirmare[] }
  | { readonly fel: 'confirma'; readonly confirmari: readonly Confirmare[] }
  | { readonly fel: 'refuz'; readonly motiv: 'catalog'; readonly probleme: readonly ProblemaCatalog[] }
  | { readonly fel: 'refuz'; readonly motiv: 'nivel-cu-abonati'; readonly nivel: string };

const textDiferit = (a: Nivel, b: Nivel): boolean =>
  a.nume.ro !== b.nume.ro || a.nume.en !== b.nume.en || a.descriere.ro !== b.descriere.ro || a.descriere.en !== b.descriere.en
  || a.vizibil !== b.vizibil;

/** Condițiile unei reduceri, fără starea ei și fără id-urile Stripe: altele cer un cupon nou. */
function conditii(r: Reducere): string {
  return JSON.stringify([r.cod, r.fel, r.valoare, r.durata, [...r.niveluri].sort(), r.pana, r.maxFolosiri]);
}

function nivelPregatit(vechi: Nivel | undefined, cerut: Nivel, abonati: number, pasi: PasStripe[], confirmari: Confirmare[]): Nivel {
  const produs = vechi?.stripeProdus ?? null;
  if (produs === null) pasi.push({ fel: 'produs', nivel: cerut.id });
  else if (vechi && textDiferit(vechi, cerut)) pasi.push({ fel: 'produs-la-zi', nivel: cerut.id });
  const preturi = { ...cerut.preturi };
  for (const per of PERIOADE) {
    const v = vechi?.preturi[per];
    const acelasi = v !== undefined && v.stripe !== null && v.suma === cerut.preturi[per].suma;
    preturi[per] = { suma: cerut.preturi[per].suma, stripe: acelasi ? v.stripe : null };
    if (!acelasi) pasi.push({ fel: 'pret', nivel: cerut.id, perioada: per, suma: cerut.preturi[per].suma, vechi: v?.stripe ?? null });
  }
  const inainte = new Set(vechi?.capabilitati ?? []);
  const acum = new Set(cerut.capabilitati);
  const adaugate = cerut.capabilitati.filter((c) => !inainte.has(c));
  const scoase = (vechi?.capabilitati ?? []).filter((c) => !acum.has(c));
  const schimbat = vechi !== undefined && (adaugate.length > 0 || scoase.length > 0);
  if (schimbat && abonati > 0) confirmari.push({ nivel: cerut.id, abonati, adaugate, scoase });
  return { ...cerut, stripeProdus: produs, preturi, revizie: (vechi?.revizie ?? 0) + (schimbat ? 1 : 0) };
}

function reducerePregatita(vechi: Reducere | undefined, cerut: Reducere, pasi: PasStripe[]): Reducere {
  if (vechi && vechi.stripeCod !== null && conditii(vechi) === conditii(cerut)) {
    if (vechi.activa !== cerut.activa) pasi.push({ fel: 'cod-activ', reducere: cerut.id, cod: vechi.stripeCod, activ: cerut.activa });
    return { ...cerut, stripeCupon: vechi.stripeCupon, stripeCod: vechi.stripeCod };
  }
  pasi.push({ fel: 'reducere', reducere: cerut.id, vechiCod: vechi?.stripeCod ?? null });
  return { ...cerut, stripeCupon: null, stripeCod: null };
}

/**
 * Ce face serverul cu catalogul cerut. `abonati` dă, pe nivel, câți au un abonament în vigoare pe el; `confirmat` e
 * confirmarea dată în admin după ce a văzut numerele.
 */
export function pregatesteCatalog(vechi: Catalog | null, cerut: Catalog, abonati: Readonly<Record<string, number>>, confirmat = false): Pregatire {
  const probleme = problemeCatalog(cerut);
  if (probleme.length > 0) return { fel: 'refuz', motiv: 'catalog', probleme };
  const ids = new Set(cerut.niveluri.map((n) => n.id));
  const pasi: PasStripe[] = [];
  for (const n of vechi?.niveluri ?? []) {
    if (ids.has(n.id)) continue;
    if ((abonati[n.id] ?? 0) > 0) return { fel: 'refuz', motiv: 'nivel-cu-abonati', nivel: n.id };
    if (n.stripeProdus !== null) {
      const preturi = PERIOADE.map((p) => n.preturi[p].stripe).filter((x): x is string => x !== null);
      pasi.push({ fel: 'produs-arhivat', nivel: n.id, produs: n.stripeProdus, preturi });
    }
  }
  const confirmari: Confirmare[] = [];
  const niveluri = cerut.niveluri.map((n) => nivelPregatit(vechi?.niveluri.find((v) => v.id === n.id), n, abonati[n.id] ?? 0, pasi, confirmari));
  if (confirmari.length > 0 && !confirmat) return { fel: 'confirma', confirmari };
  const reduceri = cerut.reduceri.map((r) => reducerePregatita(vechi?.reduceri.find((v) => v.id === r.id), r, pasi));
  const idRed = new Set(cerut.reduceri.map((r) => r.id));
  for (const r of vechi?.reduceri ?? []) {
    if (!idRed.has(r.id) && r.stripeCod !== null && r.activa) pasi.push({ fel: 'cod-activ', reducere: r.id, cod: r.stripeCod, activ: false });
  }
  return { fel: 'bun', catalog: { versiune: (vechi?.versiune ?? 0) + 1, niveluri, reduceri }, pasi, confirmari };
}

/* ── Contractul callable-ului `administreazaAbonamentele` (§G, 18) ────────────────────────────────────────────────────────────────── */

/** Cum stă catalogul față de Stripe: dus acolo, scris fără Stripe (fără cheie, sau pe live până la CAEN, Q5 a). */
export type StareStripe = 'sincronizat' | 'fara-stripe';

export type CerereAbonamente =
  | { readonly actiune: 'citeste' }
  | { readonly actiune: 'scrie'; readonly catalog: Catalog; readonly vazuta: number; readonly confirmat: boolean };

export type RaspunsCatalog = {
  readonly ok: true;
  readonly catalog: Catalog | null;
  /** Câți au un abonament în vigoare pe fiecare nivel. */
  readonly abonati: Readonly<Record<string, number>>;
  readonly stripe: StareStripe;
};

export type RaspunsScrieCatalog =
  | { readonly ok: true; readonly schimbat: boolean; readonly catalog: Catalog; readonly stripe: StareStripe }
  | { readonly ok: false; readonly confirmari: readonly Confirmare[] };

const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Cererea citită; forma catalogului o judecă `pregatesteCatalog` (cu greșelile lui). */
export function cerereAbonamenteDin(x: unknown): CerereAbonamente | null {
  if (!obiect(x)) return null;
  if (x['actiune'] === 'citeste') return { actiune: 'citeste' };
  const v = x['vazuta'];
  if (x['actiune'] !== 'scrie' || !obiect(x['catalog']) || typeof v !== 'number' || !Number.isInteger(v) || v < 0) return null;
  return { actiune: 'scrie', catalog: x['catalog'] as Catalog, vazuta: v, confirmat: x['confirmat'] === true };
}
