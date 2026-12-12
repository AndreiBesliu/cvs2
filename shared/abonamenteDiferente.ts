import type { Catalog, Perioada } from './abonamente.ts';

/**
 * „Diferit de catalog” (ADR 0400 §G 23, felia 29.A↑f-7), partea pură. Webhook-ul ține, din evenimentele `product.*`,
 * `price.*` și `coupon.*` ale Stripe, o copie mică a fiecărui obiect (`stripeObiecte/{id}`: felul, dacă e activ sau șters,
 * produsul, suma, intervalul, marcajul nostru); fără conturi. Comparația cu catalogul se face când se citește (fila
 * Abonamente), nu la eveniment: serverul face întâi obiectele în Stripe, apoi scrie catalogul, deci la eveniment un obiect
 * făcut de noi poate părea încă străin. Catalogul rămâne sursa: Stripe nu-l suprascrie singur; owner-ul alege „Lasă”
 * (felia aceasta) sau „Ia-l în catalog” (următoarea).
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
