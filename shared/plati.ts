/**
 * Plățile eșuate și ultimele plăți (ADR 0400 §E 13, felia 29.A↑f-9), partea pură, comună webhook-ului și filei Venituri.
 * Webhook-ul ține din evenimentele `invoice.paid` și `invoice.payment_failed` o copie mică a fiecărei facturi
 * (`stripePlati/{factura}`): felul (plătită sau eșuată), suma în cenți, moneda, clipa evenimentului, modul (test sau live) și
 * contul clientului, dacă e al nostru. Fără să citească Stripe (factura vine în evenimentul semnat). O factură eșuată, plătită
 * apoi la o reîncercare, devine „plătită”: lista eșuatelor arată doar facturile care sunt încă neplătite. O copie mai veche nu
 * calcă peste una mai nouă (Stripe nu trimite evenimentele în ordine). Fiecare copie se șterge singură după 13 luni (TTL),
 * fiindcă poartă contul omului.
 */

export const COLECTIE_PLATI = 'stripePlati';

/** Cât se ține o copie: un an și o lună, ca un an întreg de facturi să se vadă (TTL, `expiraLa`). */
export const PASTRARE_PLATA_MS = 400 * 86_400_000;

/** Câte rânduri are fiecare listă în fila Venituri. */
export const PLATI_ARATATE = 20;

export type FelPlata = 'platita' | 'esuata';

export type PlataStripe = {
  /** Id-ul facturii (`in_…`). */
  readonly id: string;
  readonly fel: FelPlata;
  /** Suma plătită (factura plătită) sau datorată (factura eșuată), în cenți. */
  readonly suma: number;
  readonly moneda: string;
  /** Clipa evenimentului, în ms. */
  readonly la: number;
  readonly live: boolean;
  /** Contul clientului (uid), dacă e unul de-al nostru; altfel null. */
  readonly uid: string | null;
};

const RE_FACTURA = /^in_[A-Za-z0-9]{1,250}$/;
const RE_MONEDA = /^[a-z]{3}$/;
const RE_UID = /^[A-Za-z0-9]{1,128}$/;
const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const natural = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;

/** Felul plății din felul evenimentului; altceva, null. */
export function felPlataDin(felEveniment: string): FelPlata | null {
  return felEveniment === 'invoice.paid' ? 'platita' : felEveniment === 'invoice.payment_failed' ? 'esuata' : null;
}

/**
 * Copia facturii din evenimentul semnat, fără cont (îl caută webhook-ul după `client`): clipa din `created` al evenimentului
 * (în secunde), altfel din cel al facturii; null pentru o factură care nu se poate citi.
 */
export function plataDinEveniment(
  felEveniment: string, o: unknown, creatEvS: unknown, live: boolean,
): (Omit<PlataStripe, 'uid'> & { readonly client: string | null }) | null {
  const fel = felPlataDin(felEveniment);
  if (fel === null || !obiect(o) || typeof o['id'] !== 'string' || !RE_FACTURA.test(o['id'])) return null;
  const s = fel === 'platita' ? o['amount_paid'] : o['amount_due'];
  const moneda = typeof o['currency'] === 'string' ? o['currency'].toLowerCase() : '';
  const creatS = typeof creatEvS === 'number' && Number.isFinite(creatEvS) ? creatEvS : o['created'];
  if (!natural(s) || !RE_MONEDA.test(moneda) || typeof creatS !== 'number' || !Number.isFinite(creatS) || creatS <= 0) return null;
  const c = o['customer'];
  const client = typeof c === 'string' && c !== '' ? c : obiect(c) && typeof c['id'] === 'string' ? c['id'] : null;
  return { id: o['id'], fel, suma: s, moneda, la: Math.round(creatS * 1000), live, client };
}

/** Copia ținută, citită cu îngăduință; o formă stricată e null (sărită). */
export function plataTinuta(id: string, x: unknown): PlataStripe | null {
  if (!obiect(x) || !RE_FACTURA.test(id)) return null;
  const { fel, suma, moneda, la, live, uid } = x;
  if (fel !== 'platita' && fel !== 'esuata') return null;
  if (!natural(suma) || typeof moneda !== 'string' || !RE_MONEDA.test(moneda) || !natural(la) || typeof live !== 'boolean') return null;
  return { id, fel, suma, moneda, la, live, uid: typeof uid === 'string' && RE_UID.test(uid) ? uid : null };
}

/** Factura în panoul Stripe, în modul ei. */
export function linkFactura(p: Pick<PlataStripe, 'id' | 'live'>): string {
  return `https://dashboard.stripe.com/${p.live ? '' : 'test/'}invoices/${p.id}`;
}
