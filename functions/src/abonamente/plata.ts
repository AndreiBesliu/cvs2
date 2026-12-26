import { createHash } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import type { DetaliiRefuz, RefuzAbonament } from '../../../shared/refuzuri.ts';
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
/** Codul refuzului, în `details` (ADR 0156). */
const codRefuz = (refuz: RefuzAbonament): DetaliiRefuz<RefuzAbonament> => ({ refuz });

export type CerereCheckout = {
  readonly client: string;
  readonly pret: string;
  /** Pus în `client_reference_id` și în `metadata.uid` al abonamentului (îl citește webhook-ul). */
  readonly uid: string;
  readonly succes: string;
  readonly renuntare: string;
};

/** O sesiune Checkout: id-ul, adresa ei și prețul pe care îl plătește. */
export type SesiuneCheckout = { readonly id: string; readonly url: string; readonly pret: string };

export interface PortStripePlata {
  client(uid: string, email: string, cheie: string): Promise<string>;
  /** Modul `subscription`, cu codurile promoționale permise (§G 22). */
  checkout(c: CerereCheckout, cheie: string): Promise<SesiuneCheckout>;
  portal(client: string, intoarcere: string): Promise<string>;
  /** Câte abonamente ale clientului nu s-au încheiat în Stripe (orice stare afară de `canceled` și `incomplete_expired`). */
  abonamenteVii(client: string): Promise<number>;
  /** Sesiunea Checkout încă deschisă (`status: open`) a clientului, dacă e una. */
  sesiuneDeschisa(client: string): Promise<SesiuneCheckout | null>;
  /** Închide o sesiune deschisă (`expire`): nu se mai poate plăti. */
  expiraSesiunea(id: string): Promise<void>;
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

/** Cât se socotește pe drum spre Stripe o sesiune cerută, încă nevăzută deschisă. */
const PE_DRUM_MS = 60_000;

const numarSerie = (x: unknown): number => (typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : 0);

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
      const [catalog, cont] = await Promise.all([catalogul(db), db.collection(COLECTIE_CONTURI).doc(uid).get()]);
      const client = cont.get('stripe.client') as unknown;
      return {
        ok: true, niveluri: nivelurileVizibile(catalog), plata, abonament: abonamentDinDocument(cont.get('abonament')),
        portal: ctx.stripe !== null && typeof client === 'string' && client !== '',
      };
    }
    const baza = origineaAplicatiei(ctx.origine, ctx.instanta);
    const refCont = db.collection(COLECTIE_CONTURI).doc(uid);
    const cont = await refCont.get();
    if (c.actiune === 'portal') {
      const client = cont.get('stripe.client') as unknown;
      if (typeof client !== 'string' || client === '') throw new HttpsError('failed-precondition', 'contul n-are încă un abonament de gestionat', codRefuz('fara-abonament'));
      if (ctx.stripe === null) throw new HttpsError('unavailable', INDISPONIBILA, codRefuz('plata-indisponibila'));
      return { ok: true, fel: 'portal', url: await ctx.stripe.portal(client, `${baza}/`) };
    }
    const email = normalizeazaEmail(token?.email);
    if (!email || token?.email_verified !== true) throw new HttpsError('failed-precondition', 'confirmă întâi adresa de e-mail', codRefuz('email-neconfirmat'));
    if (!cont.exists) throw new HttpsError('failed-precondition', 'contul nu e deschis încă', codRefuz('cont-neconfirmat'));
    const catalog = await catalogul(db);
    const nivel = catalog?.niveluri.find((n) => n.id === c.nivel && n.vizibil) ?? null;
    const pret = nivel?.preturi[c.perioada].stripe ?? null;
    if (nivel === null || pret === null) throw new HttpsError('failed-precondition', 'nivelul nu e de vânzare acum', codRefuz('nivel-indisponibil'));
    if (ctx.stripe === null) throw new HttpsError('unavailable', INDISPONIBILA, codRefuz('plata-indisponibila'));
    const tinut = cont.get('stripe.client') as unknown;
    const ab = abonamentDinDocument(cont.get('abonament'));
    const portal = async (client: string): Promise<RaspunsPlata> => ({ ok: true, fel: 'portal', url: await ctx.stripe!.portal(client, `${baza}/`) });
    if (typeof tinut === 'string' && tinut !== '' && ab !== null && abonamentExistent(ab)) return portal(tinut);
    let client = typeof tinut === 'string' && tinut !== '' ? tinut : null;
    if (client === null) {
      // Cheia contului: două cereri deodată primesc același client de la Stripe.
      const nou = await ctx.stripe.client(uid, email, cheie({ client: uid, email }));
      client = await db.runTransaction(async (tx) => {
        const d = await tx.get(refCont);
        const altul = d.get('stripe.client') as unknown;
        if (typeof altul === 'string' && altul !== '') return altul;
        tx.update(refCont, { 'stripe.client': nou });
        return nou;
      });
    }
    // A doua plată nu se dă (§B 4), nici cât abonamentul plătit încă n-a ajuns în cont prin webhook: întâi ce spune Stripe.
    if (await ctx.stripe.abonamenteVii(client) > 0) return portal(client);
    // Sesiunea deschisă acum: același preț, aceeași sesiune; alt preț, închisă (cererea nouă e cea de pe urmă).
    let inchisa = false;
    const deschisaAcum = async (): Promise<RaspunsPlata | 'niciuna'> => {
      const d = await ctx.stripe!.sesiuneDeschisa(client);
      if (d !== null && d.pret === pret) return { ok: true, fel: 'checkout', url: d.url };
      if (d !== null) {
        await ctx.stripe!.expiraSesiunea(d.id);
        inchisa = true;
      }
      return 'niciuna';
    };
    const intai = await deschisaAcum();
    if (intai !== 'niciuna') return intai;
    // Seria sesiunilor contului: o crește doar cine a văzut-o neschimbată și își lasă cererea lângă ea. O cerere care găsește
    // seria crescută între timp (altă fereastră, chiar acum) ia aceeași cheie dacă cere același lucru, deci de la Stripe
    // aceeași sesiune; dacă cere altceva, e refuzată: două sesiuni deschise ar însemna două plăți.
    const cerere: CerereCheckout = { client, pret, uid, succes: `${baza}/?abonament=platit`, renuntare: `${baza}/?abonament=renuntat` };
    const amprenta = cheie({ checkout: cerere });
    let vazuta = numarSerie(cont.get('stripe.serieCheckout'));
    // Seria a cărei sesiune, întoarsă de Stripe, am căutat-o deschisă după ce s-a întors și n-am găsit-o: încheiată.
    let verificata = -1;
    let serie: number | null = null;
    for (let incercare = 0; ; incercare++) {
      const r = await db.runTransaction(async (tx): Promise<number | null | { reverifica: number }> => {
        const d = await tx.get(refCont);
        const acum = numarSerie(d.get('stripe.serieCheckout'));
        const aceeasi = d.get('stripe.cerereCheckout') === amprenta;
        const la = d.get('stripe.cerereCheckoutLa') as unknown;
        const intoarsa = acum > 0 && numarSerie(d.get('stripe.sesiuneCheckoutSerie')) === acum;
        // Sesiunea seriei de acum e pe drum spre Stripe: cerută de curând, încă neîntoarsă și nevăzută deschisă.
        const peDrum = acum > 0 && !intoarsa && !inchisa && typeof la === 'number' && ctx.acum.getTime() - la < PE_DRUM_MS;
        if (acum !== vazuta || peDrum) return aceeasi ? acum : null;
        // Întoarsă, dar căutarea noastră în Stripe poate fi fost dinaintea ei (un dublu clic): ne uităm din nou, după ea.
        if (intoarsa && verificata !== acum) return { reverifica: acum };
        tx.update(refCont, { 'stripe.serieCheckout': vazuta + 1, 'stripe.cerereCheckout': amprenta, 'stripe.cerereCheckoutLa': ctx.acum.getTime() });
        return vazuta + 1;
      });
      if (r === null || typeof r === 'number') {
        serie = r;
        break;
      }
      // A doua tranzacție nu mai cere reverificarea: `verificata` e acum seria văzută, iar sesiunea ei întoarsă rămâne întoarsă
      // cât seria nu se schimbă; o serie schimbată întoarce un număr sau null. O a doua cerere ar fi o invariantă încălcată.
      if (incercare > 0) throw new Error(`seria ${r.reverifica} cere a doua reverificare`);
      if (await ctx.stripe.abonamenteVii(client) > 0) return portal(client);
      const dupa = await deschisaAcum();
      if (dupa !== 'niciuna') return dupa;
      vazuta = r.reverifica;
      verificata = r.reverifica;
    }
    if (serie === null) throw new HttpsError('aborted', 'o plată tocmai a început în altă fereastră; încearcă din nou', codRefuz('alta-fereastra'));
    const s = await ctx.stripe.checkout(cerere, cheie({ checkout: cerere, serie }));
    await db.runTransaction(async (tx) => {
      if (numarSerie((await tx.get(refCont)).get('stripe.serieCheckout')) === serie) tx.update(refCont, { 'stripe.sesiuneCheckoutSerie': serie });
    });
    return { ok: true, fel: 'checkout', url: s.url };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    await logServerError('callable:abonament', e, { uid, actiune: c.actiune }, db, ctx.acum);
    throw new HttpsError('internal', 'acțiunea n-a reușit; eroarea e în jurnal');
  }
}
