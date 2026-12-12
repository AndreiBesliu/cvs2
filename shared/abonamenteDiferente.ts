import { MARGINI_CATALOG, type Catalog, type Perioada } from './abonamente.ts';

/**
 * „Diferit de catalog” (ADR 0400 §G 23, felia 29.A↑f-7), partea pură. Webhook-ul ține, din evenimentele `product.*`,
 * `price.*` și `coupon.*` ale Stripe, o copie mică a fiecărui obiect (`stripeObiecte/{id}`: felul, dacă e activ sau șters,
 * produsul, suma, intervalul, marcajul nostru); fără conturi. Comparația cu catalogul se face când se citește (fila
 * Abonamente), nu la eveniment: serverul face întâi obiectele în Stripe, apoi scrie catalogul, deci la eveniment un obiect
 * făcut de noi poate părea încă străin. Catalogul rămâne sursa: Stripe nu-l suprascrie singur; owner-ul alege „Lasă”
 * sau „Ia-l în catalog” (felia 29.A↑f-8, doar pentru un preț străin: `preluare`).
 *
 * Un obiect făcut de server poartă `metadata.cncvs2` (îl pune portul adevărat, 29.A↑b-3): nu e niciodată „străin”, chiar dacă
 * catalogul nu-l ține (o salvare căzută la jumătate se vede ca „de reluat”, nu ca o diferență).
 */

export const COLECTIE_OBIECTE_STRIPE = 'stripeObiecte';

export type FelObiectStripe = 'produs' | 'pret' | 'cupon';

/** Copia unui obiect Stripe, cum o ține webhook-ul (timpul evenimentului, în ms). */
export type ObiectStripe = {
  readonly id: string;
  readonly fel: FelObiectStripe;
  /** Produsul sau prețul activ, cuponul valid; un obiect șters nu e activ. */
  readonly activ: boolean;
  readonly sters: boolean;
  /** Făcut de serverul nostru (`metadata.cncvs2`). */
  readonly alNostru: boolean;
  /** La preț: produsul lui, suma în cenți, moneda, intervalul (lună, an, altceva). */
  readonly produs: string | null;
  readonly suma: number | null;
  readonly moneda: string | null;
  readonly interval: Perioada | 'altceva' | null;
  /** Clipa evenimentului (`created`), ca o copie mai veche să nu calce peste una mai nouă. */
  readonly la: number;
  /** Owner-ul a ales „Lasă”; o schimbare nouă a obiectului îl scoate. */
  readonly lasat: boolean;
};

const RE_ID = /^[A-Za-z0-9_-]{1,250}$/;
const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Felul obiectului din felul evenimentului (`price.updated` → `pret`); altfel null. */
export function felDinEveniment(fel: string): FelObiectStripe | null {
  const m = /^(product|price|coupon)\.(created|updated|deleted)$/.exec(fel);
  return m === null ? null : m[1] === 'product' ? 'produs' : m[1] === 'price' ? 'pret' : 'cupon';
}

/** Copia din obiectul evenimentului (semnat), cu `created` în secunde; null pentru un obiect care nu se poate citi. */
export function obiectStripeDinEveniment(felEveniment: string, o: unknown, creatS: unknown): Omit<ObiectStripe, 'lasat'> | null {
  const fel = felDinEveniment(felEveniment);
  if (fel === null || !obiect(o) || typeof o['id'] !== 'string' || !RE_ID.test(o['id'])) return null;
  if (typeof creatS !== 'number' || !Number.isFinite(creatS)) return null;
  const sters = felEveniment.endsWith('.deleted') || o['deleted'] === true;
  const activ = !sters && (fel === 'cupon' ? o['valid'] !== false : o['active'] !== false);
  const meta = o['metadata'];
  const alNostru = obiect(meta) && typeof meta['cncvs2'] === 'string' && meta['cncvs2'] !== '';
  let produs: string | null = null;
  let suma: number | null = null;
  let moneda: string | null = null;
  let interval: ObiectStripe['interval'] = null;
  if (fel === 'pret') {
    const p = o['product'];
    produs = typeof p === 'string' && RE_ID.test(p) ? p : obiect(p) && typeof p['id'] === 'string' && RE_ID.test(p['id']) ? p['id'] : null;
    const s = o['unit_amount'];
    suma = typeof s === 'number' && Number.isSafeInteger(s) && s >= 0 ? s : null;
    moneda = typeof o['currency'] === 'string' ? o['currency'] : null;
    const r = o['recurring'];
    const i = obiect(r) ? r['interval'] : null;
    interval = i === 'month' ? 'luna' : i === 'year' ? 'an' : r === null || r === undefined ? null : 'altceva';
  }
  return { id: o['id'], fel, activ, sters, alNostru, produs, suma, moneda, interval, la: creatS * 1000 };
}

/** Ce nu se potrivește cu catalogul, pe feluri (fiecare cu ce trebuie arătat). */
export type Diferenta =
  /** Un preț activ pe un produs al nostru, pe care catalogul nu-l ține (făcut de mână în Stripe). */
  | { readonly fel: 'pret-strain'; readonly id: string; readonly nivel: string; readonly suma: number | null; readonly moneda: string | null; readonly interval: ObiectStripe['interval'] }
  /** Prețul unui nivel din catalog, arhivat sau șters în Stripe: nimeni nu mai poate plăti pe el. */
  | { readonly fel: 'pret-oprit'; readonly id: string; readonly nivel: string; readonly perioada: Perioada }
  /** Produsul unui nivel din catalog, arhivat sau șters în Stripe. */
  | { readonly fel: 'produs-oprit'; readonly id: string; readonly nivel: string }
  /** Un cupon valid pe care catalogul nu-l ține (făcut de mână în Stripe). */
  | { readonly fel: 'cupon-strain'; readonly id: string }
  /** Cuponul unei reduceri din catalog, șters sau invalid în Stripe. */
  | { readonly fel: 'cupon-oprit'; readonly id: string; readonly reducere: string };

/** Diferențele de acum, în ordinea copiilor (cele lăsate de owner nu apar). */
export function diferente(c: Catalog | null, obiecte: readonly ObiectStripe[]): Diferenta[] {
  const niveluri = c?.niveluri ?? [];
  const reduceri = c?.reduceri ?? [];
  const nivelProdus = new Map(niveluri.filter((n) => n.stripeProdus !== null).map((n) => [n.stripeProdus!, n.id]));
  const pretCatalog = new Map<string, { readonly nivel: string; readonly perioada: Perioada }>();
  for (const n of niveluri) for (const p of ['luna', 'an'] as const) if (n.preturi[p].stripe !== null) pretCatalog.set(n.preturi[p].stripe!, { nivel: n.id, perioada: p });
  const cuponCatalog = new Map(reduceri.filter((r) => r.stripeCupon !== null).map((r) => [r.stripeCupon!, r.id]));
  const d: Diferenta[] = [];
  for (const o of obiecte) {
    if (o.lasat) continue;
    if (o.fel === 'pret') {
      const din = pretCatalog.get(o.id);
      if (din !== undefined) { if (!o.activ) d.push({ fel: 'pret-oprit', id: o.id, nivel: din.nivel, perioada: din.perioada }); continue; }
      const nivel = o.produs === null ? undefined : nivelProdus.get(o.produs);
      if (nivel !== undefined && o.activ && !o.alNostru) d.push({ fel: 'pret-strain', id: o.id, nivel, suma: o.suma, moneda: o.moneda, interval: o.interval });
    } else if (o.fel === 'produs') {
      const nivel = nivelProdus.get(o.id);
      if (nivel !== undefined && !o.activ) d.push({ fel: 'produs-oprit', id: o.id, nivel });
    } else {
      const reducere = cuponCatalog.get(o.id);
      if (reducere !== undefined) { if (!o.activ) d.push({ fel: 'cupon-oprit', id: o.id, reducere }); continue; }
      if (o.activ && !o.alNostru) d.push({ fel: 'cupon-strain', id: o.id });
    }
  }
  return d;
}

/** Copia ținută, citită cu îngăduință; o formă stricată e null (sărită). */
export function obiectStripeTinut(id: string, x: unknown): ObiectStripe | null {
  if (!obiect(x) || !RE_ID.test(id)) return null;
  const { fel, activ, sters, alNostru, produs, suma, moneda, interval, la, lasat } = x;
  if (fel !== 'produs' && fel !== 'pret' && fel !== 'cupon') return null;
  if (typeof activ !== 'boolean' || typeof sters !== 'boolean' || typeof alNostru !== 'boolean' || typeof la !== 'number') return null;
  const sirSauNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);
  return {
    id, fel, activ, sters, alNostru, produs: sirSauNull(produs), suma: typeof suma === 'number' ? suma : null, moneda: sirSauNull(moneda),
    interval: interval === 'luna' || interval === 'an' || interval === 'altceva' ? interval : null, la, lasat: lasat === true,
  };
}

/* ── „Ia-l în catalog” (felia 29.A↑f-8) ──────────────────────────────────────────────────────────────────────────── */

/** Un preț din Stripe luat ca prețul unui nivel pe o perioadă (suma lui, în cenți EUR). */
export type PretPreluat = { readonly fel: 'bun'; readonly nivel: string; readonly perioada: Perioada; readonly pret: string; readonly suma: number };

/** De ce nu se poate lua: alt fel de diferență, alt interval decât lunar sau anual, altă monedă, suma, un nivel plecat. */
export type MotivPreluare = 'fel' | 'interval' | 'moneda' | 'suma' | 'nivel';

/**
 * Ce s-ar lua în catalog dintr-o diferență. Doar un preț străin (făcut de mână în Stripe pe produsul unui nivel) se poate lua:
 * devine prețul nivelului pe perioada lui, cu suma lui, iar prețul de până acum se arhivează în Stripe (abonații lui rămân pe
 * el, Q8 a). Restul (un obiect al nostru oprit, un cupon făcut în Stripe) nu: un preț oprit se reface schimbând suma în
 * catalog, un cupon intră în catalog ca reducere, cu codul ei.
 */
export function preluare(c: Catalog | null, d: Diferenta): PretPreluat | { readonly fel: 'refuz'; readonly motiv: MotivPreluare } {
  if (d.fel !== 'pret-strain') return { fel: 'refuz', motiv: 'fel' };
  if (d.interval !== 'luna' && d.interval !== 'an') return { fel: 'refuz', motiv: 'interval' };
  if (d.moneda === null || d.moneda.toLowerCase() !== 'eur') return { fel: 'refuz', motiv: 'moneda' };
  const m = MARGINI_CATALOG.pret;
  if (d.suma === null || !Number.isSafeInteger(d.suma) || d.suma < m.min || d.suma > m.max) return { fel: 'refuz', motiv: 'suma' };
  if (c === null || !c.niveluri.some((n) => n.id === d.nivel)) return { fel: 'refuz', motiv: 'nivel' };
  return { fel: 'bun', nivel: d.nivel, perioada: d.interval, pret: d.id, suma: d.suma };
}

/** Catalogul de scris: același, cu suma prețului luat pe locul lui (id-urile Stripe le pune serverul la pregătire). */
export function cerutCuPreluare(c: Catalog, p: PretPreluat): Catalog {
  return {
    ...c,
    niveluri: c.niveluri.map((n) => (n.id !== p.nivel ? n : { ...n, preturi: { ...n.preturi, [p.perioada]: { ...n.preturi[p.perioada], suma: p.suma } } })),
  };
}
