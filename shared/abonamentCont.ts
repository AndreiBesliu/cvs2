import type { Capabilitate } from './capabilitati.ts';
import type { Abonament, Perioada, Text2 } from './abonamente.ts';
import { RE_NIVEL } from './conturi.ts';

/**
 * Contractul callable-ului `abonament` (ADR 0400 §B 4, felia 29.A↑c), comun serverului și panoului „Abonamentul…” din editor
 * (29.A↑e): catalogul de arătat, plata (Checkout) și portalul clientului. Clientul trimite doar nivelul și perioada: prețul
 * îl alege serverul, din catalogul instanței (defectul ediției întâi închis prin construcție). Doar tipuri și judecata
 * cererii; nu importă nimic greu.
 */

export type CerereAbonament =
  | { readonly actiune: 'catalog' }
  | { readonly actiune: 'plateste'; readonly nivel: string; readonly perioada: Perioada }
  | { readonly actiune: 'portal' };

/** Un nivel cum îl vede omul: fără id-urile Stripe. Prețurile în cenți EUR. */
export type NivelAfisat = {
  readonly id: string;
  readonly nume: Text2;
  readonly descriere: Text2;
  readonly capabilitati: readonly Capabilitate[];
  readonly ordine: number;
  readonly preturi: { readonly [P in Perioada]: number };
};

/** `test`: plata merge, cu cardurile de test; `live`: plata adevărată; `indisponibila`: „Plata vine în curând” (Q5 a). */
export type FelPlata = 'test' | 'live' | 'indisponibila';

export type RaspunsCatalogCont = {
  readonly ok: true;
  readonly niveluri: readonly NivelAfisat[];
  readonly plata: FelPlata;
  /**
   * Abonamentul contului, cum îl ține webhook-ul (nivelul, perioada, starea Stripe, capetele perioadei, anularea la capăt),
   * pentru panou: plata eșuată, data reînnoirii sau a sfârșitului (felia 29.A↑e). Fără id-urile Stripe; null fără unul.
   */
  readonly abonament: Abonament | null;
  /** Contul are un client Stripe și Stripe e pornit: „Gestionează plata și facturile” deschide portalul. */
  readonly portal: boolean;
};

/** Adresa la care merge omul: sesiunea Checkout sau, pentru un cont care are deja un abonament, portalul. */
export type RaspunsPlata = { readonly ok: true; readonly fel: 'checkout' | 'portal'; readonly url: string };

const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function cerereAbonamentDin(x: unknown): CerereAbonament | null {
  if (!obiect(x)) return null;
  switch (x['actiune']) {
    case 'catalog': return { actiune: 'catalog' };
    case 'portal': return { actiune: 'portal' };
    case 'plateste': {
      const { nivel, perioada } = x;
      if (typeof nivel !== 'string' || !RE_NIVEL.test(nivel) || (perioada !== 'luna' && perioada !== 'an')) return null;
      return { actiune: 'plateste', nivel, perioada };
    }
    default: return null;
  }
}
