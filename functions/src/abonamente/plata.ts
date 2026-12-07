import { createHash } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { abonamentExistent, CALE_CATALOG, catalogDin, type Catalog } from '../../../shared/abonamente.ts';
import { cerereAbonamentDin, type FelPlata, type NivelAfisat, type RaspunsCatalogCont, type RaspunsPlata } from '../../../shared/abonamentCont.ts';
import { COLECTIE_CONTURI } from '../../../shared/conturiPlan.ts';
import { normalizeazaEmail } from '../../../shared/personal.ts';
import { abonamentDinDocument } from '../conturi/drept.ts';
import { logServerError } from '../erori/jurnal.ts';
import type { Instanta } from '../instanta.ts';

/**
 * Callable-ul `abonament` (ADR 0400 §B 4, felia 29.A↑c): catalogul pentru panoul „Abonamentul…” (doar nivelurile vizibile,
 * fără id-urile Stripe), plata și portalul clientului. Prețul îl alege serverul din catalogul instanței (clientul trimite
 * doar nivelul și perioada); clientul Stripe se face o dată (cheia de idempotență a contului) și se ține în
 * `conturi/{uid}.stripe.client`; un cont cu un abonament care încă există în Stripe e trimis în portal, nu la a doua plată.
 * Adresele de întoarcere sunt doar ale aplicației (originea cererii, dacă e una a instanței). Fără Stripe (cheia nepusă, sau
 * pe live până la CAEN, Q5 a): catalogul se arată, plata e „indisponibilă”.
 */

/** Sesiunea Checkout, cu tot ce alege serverul. */
export type CerereCheckout = {
  readonly client: string;
  readonly pret: string;
  /** Pus în `client_reference_id` și în `metadata.uid` al abonamentului (îl citește webhook-ul). */
  readonly uid: string;
  readonly succes: string;
  readonly renuntare: string;
};

export interface PortStripePlata {
  client(uid: string, email: string, cheie: string): Promise<string>;
  /** Modul `subscription`, cu codurile promoționale permise (§G 22); întoarce adresa sesiunii. */
  checkout(c: CerereCheckout, cheie: string): Promise<string>;
  portal(client: string, intoarcere: string): Promise<string>;
}

export interface TokenPlata {
  readonly email?: unknown;
  readonly email_verified?: unknown;
}

/** Originile aplicației pe fiecare instanță; prima e adresa principală. */
const ORIGINI: Readonly<Record<Instanta, { readonly exacte: readonly string[]; readonly tipar: RegExp | null }>> = {
  test: { exacte: ['https://cncvectorstudio-test.firebaseapp.com', 'https://cncvectorstudio-test.web.app'], tipar: /^https:\/\/cncvectorstudio-test--[a-z0-9-]{1,60}\.web\.app$/ },
  live: { exacte: ['https://cncvectorstudio.com', 'https://www.cncvectorstudio.com', 'https://cncvectorstudio.web.app', 'https://cncvectorstudio.firebaseapp.com'], tipar: null },
  local: { exacte: ['http://127.0.0.1:4173'], tipar: /^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/ },
  necunoscuta: { exacte: ['https://cncvectorstudio-test.firebaseapp.com'], tipar: null },
};

export function origineaAplicatiei(origine: string | undefined, instanta: Instanta): string {
  const o = ORIGINI[instanta];
  if (origine !== undefined && (o.exacte.includes(origine) || (o.tipar !== null && o.tipar.test(origine)))) return origine;
  return o.exacte[0]!;
}

const cheie = (x: unknown): string => `cncvs2-${createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 40)}`;

async function catalogul(db: Firestore): Promise<Catalog | null> {
  const k = await db.collection(CALE_CATALOG.colectie).doc(CALE_CATALOG.id).get();
  return k.exists ? catalogDin(k.data()) : null;
}

function nivelurileVizibile(c: Catalog | null): NivelAfisat[] {
  return (c?.niveluri ?? []).filter((n) => n.vizibil).sort((a, b) => a.ordine - b.ordine).map((n) => ({
    id: n.id, nume: n.nume, descriere: n.descriere, capabilitati: n.capabilitati, ordine: n.ordine,
    preturi: { luna: n.preturi.luna.suma, an: n.preturi.an.suma },
  }));
}

export type ContextPlata = {
  readonly stripe: PortStripePlata | null;
  /** Antetul `Origin` al cererii. */
  readonly origine: string | undefined;
  readonly instanta: Instanta;
  readonly acum: Date;
};

const INDISPONIBILA = 'plata nu e pornită încă pe această instanță';

export async function trateazaAbonamentul(
  db: Firestore, uid: string | null, token: TokenPlata | null, data: unknown, ctx: ContextPlata,
): Promise<RaspunsCatalogCont | RaspunsPlata> {
  if (!uid) throw new HttpsError('unauthenticated', 'intră în cont');
  const c = cerereAbonamentDin(data);
  if (c === null) throw new HttpsError('invalid-argument', 'cererea');
  try {
    if (c.actiune === 'catalog') {
      const plata: FelPlata = ctx.stripe === null ? 'indisponibila' : ctx.instanta === 'live' ? 'live' : 'test';
      return { ok: true, niveluri: nivelurileVizibile(await catalogul(db)), plata };
    }
    const baza = origineaAplicatiei(ctx.origine, ctx.instanta);
    const refCont = db.collection(COLECTIE_CONTURI).doc(uid);
    const cont = await refCont.get();
    if (c.actiune === 'portal') {
      const client = cont.get('stripe.client') as unknown;
      if (typeof client !== 'string' || client === '') throw new HttpsError('failed-precondition', 'contul n-are încă un abonament de gestionat');
      if (ctx.stripe === null) throw new HttpsError('unavailable', INDISPONIBILA);
      return { ok: true, fel: 'portal', url: await ctx.stripe.portal(client, `${baza}/`) };
    }
    const email = normalizeazaEmail(token?.email);
    if (!email || token?.email_verified !== true) throw new HttpsError('failed-precondition', 'confirmă întâi adresa de e-mail');
    if (!cont.exists) throw new HttpsError('failed-precondition', 'contul nu e deschis încă');
    const catalog = await catalogul(db);
    const nivel = catalog?.niveluri.find((n) => n.id === c.nivel && n.vizibil) ?? null;
    const pret = nivel?.preturi[c.perioada].stripe ?? null;
    if (nivel === null || pret === null) throw new HttpsError('failed-precondition', 'nivelul nu e de vânzare acum');
    if (ctx.stripe === null) throw new HttpsError('unavailable', INDISPONIBILA);
    const tinut = cont.get('stripe.client') as unknown;
    const ab = abonamentDinDocument(cont.get('abonament'));
    if (typeof tinut === 'string' && tinut !== '' && ab !== null && abonamentExistent(ab)) {
      return { ok: true, fel: 'portal', url: await ctx.stripe.portal(tinut, `${baza}/`) };
    }
    let client = typeof tinut === 'string' && tinut !== '' ? tinut : null;
    if (client === null) {
      // Cheia contului: două cereri deodată primesc același client de la Stripe.
      const nou = await ctx.stripe.client(uid, email, cheie({ client: uid }));
      client = await db.runTransaction(async (tx) => {
        const d = await tx.get(refCont);
        const altul = d.get('stripe.client') as unknown;
        if (typeof altul === 'string' && altul !== '') return altul;
        tx.update(refCont, { 'stripe.client': nou });
        return nou;
      });
    }
    const url = await ctx.stripe.checkout(
      { client, pret, uid, succes: `${baza}/?abonament=platit`, renuntare: `${baza}/?abonament=renuntat` },
      cheie({ checkout: uid, pret, client, minut: Math.floor(ctx.acum.getTime() / 60_000) }),
    );
    return { ok: true, fel: 'checkout', url };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    await logServerError('callable:abonament', e, { uid, actiune: c.actiune }, db, ctx.acum);
    throw new HttpsError('internal', 'acțiunea n-a reușit; eroarea e în jurnal');
  }
}
