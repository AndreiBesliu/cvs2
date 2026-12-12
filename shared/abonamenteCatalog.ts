import { catalogCurat, problemeCatalog, PERIOADE, type Catalog, type Nivel, type Perioada, type ProblemaCatalog, type Reducere } from './abonamente.ts';
import type { Capabilitate } from './capabilitati.ts';
import { RE_NIVEL } from './conturi.ts';
import type { Diferenta, PretPreluat } from './abonamenteDiferente.ts';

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
  /** Un preț vechi rămas de arhivat după o cădere, fără prețul nou care să-l înlocuiască. */
  | { readonly fel: 'pret-arhivat'; readonly pret: string }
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

function nivelPregatit(
  vechi: Nivel | undefined, cerut: Nivel, abonati: number, pasi: PasStripe[], confirmari: Confirmare[], preluate: readonly PretPreluat[],
): Nivel {
  const produs = vechi?.stripeProdus ?? null;
  if (produs === null) pasi.push({ fel: 'produs', nivel: cerut.id });
  else if (vechi && textDiferit(vechi, cerut)) pasi.push({ fel: 'produs-la-zi', nivel: cerut.id });
  const preturi = { ...cerut.preturi };
  for (const per of PERIOADE) {
    const v = vechi?.preturi[per];
    // Un preț luat din Stripe („Ia-l în catalog”): e prețul locului, iar cel de până acum se arhivează, fără un preț nou.
    const luat = preluate.find((p) => p.nivel === cerut.id && p.perioada === per && p.suma === cerut.preturi[per].suma);
    if (luat !== undefined) {
      preturi[per] = { suma: luat.suma, stripe: luat.pret };
      if (v?.stripe != null && v.stripe !== luat.pret) pasi.push({ fel: 'pret-arhivat', pret: v.stripe });
      continue;
    }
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
 * Ce face serverul cu catalogul cerut. `abonati` dă, pe nivel, câți au pe el un abonament care încă există în Stripe;
 * `confirmat` e confirmarea dată în admin după ce a văzut numerele; `preluate`, prețurile luate din Stripe („Ia-l în catalog”,
 * felia 29.A↑f-8), fiecare pe locul și suma lui.
 */
export function pregatesteCatalog(
  vechi: Catalog | null, cerutBrut: Catalog, abonati: Readonly<Record<string, number>>, confirmat = false, preluate: readonly PretPreluat[] = [],
): Pregatire {
  const probleme = problemeCatalog(cerutBrut);
  if (probleme.length > 0) return { fel: 'refuz', motiv: 'catalog', probleme };
  const cerut = catalogCurat(cerutBrut);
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
  const niveluri = cerut.niveluri.map((n) => nivelPregatit(vechi?.niveluri.find((v) => v.id === n.id), n, abonati[n.id] ?? 0, pasi, confirmari, preluate));
  if (confirmari.length > 0 && !confirmat) return { fel: 'confirma', confirmari };
  const reduceri = cerut.reduceri.map((r) => reducerePregatita(vechi?.reduceri.find((v) => v.id === r.id), r, pasi));
  const idRed = new Set(cerut.reduceri.map((r) => r.id));
  for (const r of vechi?.reduceri ?? []) {
    if (!idRed.has(r.id) && r.stripeCod !== null && r.activa) pasi.push({ fel: 'cod-activ', reducere: r.id, cod: r.stripeCod, activ: false });
  }
  return { fel: 'bun', catalog: { versiune: (vechi?.versiune ?? 0) + 1, niveluri, reduceri }, pasi, confirmari };
}

/* ── Pașii rămași după o cădere (§G 19) ───────────────────────────────────────────────────────────────────────────── */

/**
 * Pașii care poartă ceva ce catalogul nu mai spune: prețul vechi de arhivat, codul vechi de oprit, produsul de adus la zi sau
 * de arhivat, codul de pornit sau oprit. Ceilalți (produsul, prețul și reducerea noi, fără nimic vechi) se refac singuri din
 * id-urile care lipsesc din catalog.
 */
export function pasiDePastrat(pasi: readonly PasStripe[]): PasStripe[] {
  return pasi.filter((p) => (p.fel === 'pret' ? p.vechi !== null : p.fel === 'reducere' ? p.vechiCod !== null : p.fel !== 'produs'));
}

/**
 * Pașii de făcut: cei rămași de data trecută, apoi cei noi. Prețul vechi rămas se mută pe prețul nou al aceluiași loc (sau în
 * arhivarea produsului, dacă nivelul a plecat); codul vechi al unei reduceri, pe reducerea nouă (sau se oprește, dacă reducerea
 * a plecat); un pas rămas pe care cel nou îl face oricum (același produs, același cod) cade.
 */
export function combinaPasi(ramasi: readonly PasStripe[], noi: readonly PasStripe[]): PasStripe[] {
  const rez = [...noi];
  const inainte: PasStripe[] = [];
  const idx = (f: (p: PasStripe) => boolean) => rez.findIndex(f);
  for (const r of ramasi) {
    switch (r.fel) {
      case 'produs':
        break;
      case 'pret': {
        if (r.vechi === null) break;
        const i = idx((p) => p.fel === 'pret' && p.nivel === r.nivel && p.perioada === r.perioada);
        const p = rez[i];
        if (p?.fel === 'pret') {
          if (p.vechi === null) rez[i] = { ...p, vechi: r.vechi };
          else if (p.vechi !== r.vechi) inainte.push({ fel: 'pret-arhivat', pret: r.vechi });
          break;
        }
        const a = idx((x) => x.fel === 'produs-arhivat' && x.nivel === r.nivel);
        const ar = rez[a];
        if (ar?.fel === 'produs-arhivat') rez[a] = { ...ar, preturi: [...new Set([...ar.preturi, r.vechi])] };
        else inainte.push({ fel: 'pret-arhivat', pret: r.vechi });
        break;
      }
      case 'pret-arhivat':
        if (!rez.some((x) => x.fel === 'produs-arhivat' && x.preturi.includes(r.pret))) inainte.push(r);
        break;
      case 'reducere': {
        if (r.vechiCod === null) break;
        const i = idx((p) => p.fel === 'reducere' && p.reducere === r.reducere);
        const p = rez[i];
        if (p?.fel === 'reducere' && p.vechiCod === null) rez[i] = { ...p, vechiCod: r.vechiCod };
        else if (!(p?.fel === 'reducere' && p.vechiCod === r.vechiCod)) inainte.push({ fel: 'cod-activ', reducere: r.reducere, cod: r.vechiCod, activ: false });
        break;
      }
      case 'cod-activ':
        if (!rez.some((x) => (x.fel === 'cod-activ' && x.cod === r.cod) || (x.fel === 'reducere' && x.vechiCod === r.cod))) inainte.push(r);
        break;
      case 'produs-la-zi':
        if (!rez.some((x) => (x.fel === 'produs-la-zi' || x.fel === 'produs-arhivat') && x.nivel === r.nivel)) inainte.push(r);
        break;
      case 'produs-arhivat':
        if (!rez.some((x) => x.fel === 'produs-arhivat' && x.produs === r.produs)) inainte.push(r);
        break;
    }
  }
  return [...inainte, ...rez];
}

/** Cum stă catalogul față de Stripe, din catalog și din pașii rămași (nu din existența portului). */
export function stareSincronizare(catalog: Catalog | null, ramasi: readonly PasStripe[]): StareSincronizare {
  if (catalog === null) return ramasi.length > 0 ? 'de-reluat' : 'fara-stripe';
  const ids = [
    ...catalog.niveluri.flatMap((n) => [n.stripeProdus, ...PERIOADE.map((p) => n.preturi[p].stripe)]),
    ...catalog.reduceri.flatMap((r) => [r.stripeCupon, r.stripeCod]),
  ];
  if (ramasi.length > 0) return 'de-reluat';
  if (ids.every((x) => x !== null)) return 'sincronizat';
  return ids.every((x) => x === null) ? 'fara-stripe' : 'de-reluat';
}

const sir = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200;
const sirSauNull = (x: unknown): x is string | null => x === null || sir(x);

/** Pașii ținuți, citiți cu îngăduință: un pas de altă formă se sare (cel mult 500). */
export function pasiDin(x: unknown): PasStripe[] {
  if (!Array.isArray(x)) return [];
  const r: PasStripe[] = [];
  for (const p of x.slice(0, 500)) {
    if (typeof p !== 'object' || p === null) continue;
    const o = p as Record<string, unknown>;
    const nivel = o['nivel'];
    switch (o['fel']) {
      case 'produs':
      case 'produs-la-zi':
        if (sir(nivel)) r.push({ fel: o['fel'], nivel });
        break;
      case 'produs-arhivat':
        if (sir(nivel) && sir(o['produs']) && Array.isArray(o['preturi']) && o['preturi'].every(sir)) {
          r.push({ fel: 'produs-arhivat', nivel, produs: o['produs'], preturi: o['preturi'] as string[] });
        }
        break;
      case 'pret': {
        const per = o['perioada'];
        if (sir(nivel) && (PERIOADE as readonly unknown[]).includes(per) && typeof o['suma'] === 'number' && sirSauNull(o['vechi'])) {
          r.push({ fel: 'pret', nivel, perioada: per as Perioada, suma: o['suma'], vechi: o['vechi'] });
        }
        break;
      }
      case 'pret-arhivat':
        if (sir(o['pret'])) r.push({ fel: 'pret-arhivat', pret: o['pret'] });
        break;
      case 'reducere':
        if (sir(o['reducere']) && sirSauNull(o['vechiCod'])) r.push({ fel: 'reducere', reducere: o['reducere'], vechiCod: o['vechiCod'] });
        break;
      case 'cod-activ':
        if (sir(o['reducere']) && sir(o['cod']) && typeof o['activ'] === 'boolean') r.push({ fel: 'cod-activ', reducere: o['reducere'], cod: o['cod'], activ: o['activ'] });
        break;
    }
  }
  return r;
}

/** JSON cu cheile în ordine (Firestore nu păstrează ordinea cheilor): pentru compararea cataloagelor și cheile pașilor. */
export function stabil(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(stabil).join(',')}]`;
  if (typeof x === 'object' && x !== null) {
    return `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${stabil((x as Record<string, unknown>)[k])}`).join(',')}}`;
  }
  return JSON.stringify(x);
}

/* ── Contractul callable-ului `administreazaAbonamentele` (§G, 18) ────────────────────────────────────────────────────────────────── */

/**
 * Cum stă catalogul față de Stripe: dus acolo întreg; de reluat (o cădere la jumătate, sau o schimbare scrisă fără port peste
 * un catalog care are deja id-uri); scris fără Stripe (fără cheie, sau pe live până la CAEN, Q5 a, și fără niciun id).
 */
export type StareSincronizare = 'sincronizat' | 'de-reluat' | 'fara-stripe';

export type CerereAbonamente =
  | { readonly actiune: 'citeste' }
  | { readonly actiune: 'scrie'; readonly catalog: Catalog; readonly vazuta: number; readonly confirmat: boolean }
  /** Reducerea pusă pe abonamentul unui cont, sau scoasă (`null`), §G 22, felia 29.A↑f-6. */
  | { readonly actiune: 'reducere-cont'; readonly cont: string; readonly reducere: string | null }
  /** „Lasă” pe un obiect Stripe diferit de catalog (§G 23, felia 29.A↑f-7): nu se mai arată până la o schimbare nouă a lui. */
  | { readonly actiune: 'lasa-diferenta'; readonly id: string }
  /** Prețul străin din Stripe luat ca prețul nivelului (§G 23, felia 29.A↑f-8), pe versiunea văzută; răspunsul e al scrierii. */
  | { readonly actiune: 'ia-diferenta'; readonly id: string; readonly vazuta: number };

/** Obiectul a fost lăsat; `false` dacă nu mai era ținut (nimic de lăsat). */
export type RaspunsLasaDiferenta = { readonly ok: true; readonly lasat: boolean };

/**
 * Reducerea a plecat în Stripe; contul o arată după evenimentul abonamentului (webhook-ul scrie `abonament.reducere`), deci
 * răspunsul nu spune ce ține contul.
 */
export type RaspunsReducereCont = { readonly ok: true; readonly trimisa: true };

export type RaspunsCatalog = {
  readonly ok: true;
  readonly catalog: Catalog | null;
  /** Câți au un abonament care încă există în Stripe pe fiecare nivel (și fără drept acum: plata poate reveni). */
  readonly abonati: Readonly<Record<string, number>>;
  readonly stripe: StareSincronizare;
  /** Ce n-a mers la ultima scriere în Stripe (cât catalogul e de reluat). */
  readonly eroare?: string;
  /** Ultimele versiuni publicate, cea mai nouă întâi (fila Abonamente, 29.A↑d). */
  readonly istoric: readonly VersiuneCatalog[];
  /** Ce e în Stripe și nu se potrivește cu catalogul (§G 23, felia 29.A↑f-7), fără cele lăsate. */
  readonly diferente: readonly Diferenta[];
};

/** O versiune publicată a catalogului: când (ms), cine (uid) și starea față de Stripe la scriere. */
export type VersiuneCatalog = {
  readonly versiune: number;
  readonly cand: number;
  readonly cine: string;
  readonly stripe: StareSincronizare;
  readonly ramasi: number;
};

/** Câte versiuni arată fila Abonamente. */
export const VERSIUNI_ARATATE = 20;

export type RaspunsScrieCatalog =
  | { readonly ok: true; readonly schimbat: boolean; readonly catalog: Catalog; readonly stripe: StareSincronizare; readonly eroare?: string }
  | { readonly ok: false; readonly confirmari: readonly Confirmare[] };

/** Id-ul unui obiect Stripe (ca în `stripeObiecte`). */
const RE_ID_STRIPE = /^[A-Za-z0-9_-]{1,250}$/;

/** Uid-ul unui cont Firebase (ca în webhook). */
const RE_UID_CONT = /^[A-Za-z0-9]{1,128}$/;

const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Cererea citită; forma catalogului o judecă `pregatesteCatalog` (cu greșelile lui). */
export function cerereAbonamenteDin(x: unknown): CerereAbonamente | null {
  if (!obiect(x)) return null;
  if (x['actiune'] === 'citeste') return { actiune: 'citeste' };
  if (x['actiune'] === 'lasa-diferenta') {
    const id = x['id'];
    return typeof id === 'string' && RE_ID_STRIPE.test(id) ? { actiune: 'lasa-diferenta', id } : null;
  }
  if (x['actiune'] === 'ia-diferenta') {
    const { id, vazuta } = x;
    if (typeof id !== 'string' || !RE_ID_STRIPE.test(id) || typeof vazuta !== 'number' || !Number.isInteger(vazuta) || vazuta < 0) return null;
    return { actiune: 'ia-diferenta', id, vazuta };
  }
  if (x['actiune'] === 'reducere-cont') {
    const { cont, reducere } = x;
    if (typeof cont !== 'string' || !RE_UID_CONT.test(cont)) return null;
    if (reducere !== null && (typeof reducere !== 'string' || !RE_NIVEL.test(reducere))) return null;
    return { actiune: 'reducere-cont', cont, reducere };
  }
  const v = x['vazuta'];
  if (x['actiune'] !== 'scrie' || !obiect(x['catalog']) || typeof v !== 'number' || !Number.isInteger(v) || v < 0) return null;
  return { actiune: 'scrie', catalog: x['catalog'] as Catalog, vazuta: v, confirmat: x['confirmat'] === true };
}
