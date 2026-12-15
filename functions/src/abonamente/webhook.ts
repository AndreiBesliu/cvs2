import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { abonamentExistent, CALE_CATALOG, catalogDin, type Perioada } from '../../../shared/abonamente.ts';
import { COLECTIE_CONTURI } from '../../../shared/conturiPlan.ts';
import { contextDrept, contPlanDin, dreptulContului } from '../conturi/drept.ts';
import { logServerError } from '../erori/jurnal.ts';
import { drepturiIn } from '../personal/drepturi.ts';
import { CALE_DIAGNOZA_STRIPE, RARIRE_REFUZ_MS, REFUZ_RARIT, type MotivRefuz } from '../../../shared/stripeDiagnoza.ts';
import { COLECTIE_OBIECTE_STRIPE, felDinEveniment, obiectStripeDinEveniment } from '../../../shared/abonamenteDiferente.ts';
import { COLECTIE_PLATI, PASTRARE_PLATA_MS, plataDinEveniment } from '../../../shared/plati.ts';
import { reducereDinCupon } from '../../../shared/reducereCont.ts';
import { verificaSemnatura } from './semnatura.ts';

/**
 * Webhook-ul Stripe (ADR 0400 §B 5, felia 29.A↑c). Pe fiecare eveniment care privește un abonament: semnătura pe corpul brut,
 * evenimentul văzut o singură dată (`stripeEvenimente/{id}`, cu TTL), abonamentul citit din Stripe (nu din eveniment, deci
 * ordinea în care sosesc nu contează), nivelul după produsul din catalogul instanței și perioada după intervalul prețului
 * (un abonat pe un preț vechi, arhivat, Q8 a, rămâne recunoscut), apoi `conturi/{uid}.abonament` și dreptul, ca la
 * deschiderea contului. Ce nu vine din catalogul nostru (alt produs) se refuză fără nicio scriere în cont. Fără secret sau
 * fără cheia Stripe: 503 și nimic ținut, deci Stripe reia evenimentul după ce owner-ul le pune (29.A↑b-3).
 */

/** Abonamentul, cum îl citește portul din Stripe (adaptorul adevărat ține de versiunea API-ului, în 29.A↑b-3). */
export type AbonamentStripe = {
  readonly id: string;
  readonly client: string;
  /** `metadata.uid`, pus la Checkout; null dacă lipsește. */
  readonly uid: string | null;
  /** Starea Stripe, neschimbată (`active`, `past_due`…). */
  readonly stare: string;
  /** Produsul prețului abonamentului. */
  readonly produs: string;
  /** Intervalul prețului (lună, an); null pentru altceva. */
  readonly perioada: Perioada | null;
  /**
   * Capetele perioadei curente, **în secunde** (Unix), cum le dă Stripe (`current_period_start` / `current_period_end`; din
   * API-ul 2025, pe item-ul abonamentului). Webhook-ul le înmulțește cu 1 000: un adaptor care ar da milisecunde ar scrie
   * anul 58 000, unul care le-ar împărți ar scrie 1970 (recenzia lui 29.A↑c).
   */
  readonly perioadaDeS: number;
  readonly perioadaPanaS: number;
  readonly anulatLaCapat: boolean;
  /**
   * Cuponul reducerii de pe abonament (`discounts`, felia 29.A↑f-6); lipsă sau `null`: fără reducere. Webhook-ul ține în cont
   * reducerea din catalog a cuponului (`abonament.reducere`), sau `REDUCERE_ALTA` pentru un cupon din afara lui.
   */
  readonly cupon?: string | null;
};

export interface PortStripeWebhook {
  abonament(id: string): Promise<AbonamentStripe | null>;
  /**
   * Abonamentele clientului, oricare le-ar fi starea (`subscriptions.list` cu `status: 'all'`). Cerute doar când abonamentul
   * ținut în cont se încheie, ca un altul încă viu (o dublură „înghițită”) să-i ia locul (recenzia lui 29.A↑c-3).
   */
  abonamenteleClientului(client: string): Promise<readonly AbonamentStripe[]>;
}

export const COLECTIE_EVENIMENTE = 'stripeEvenimente';
/** Cât se țin evenimentele văzute: Stripe reîncearcă până la 3 zile. */
const PASTRARE_EVENIMENT_MS = 30 * 86_400_000;

const FELURI = new Set([
  'checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted',
  'invoice.paid', 'invoice.payment_failed',
]);

export type Rezultat = 'scris' | 'ignorat' | 'obiect' | 'fara-abonament' | 'produs-necunoscut' | 'fara-cont' | 'client-diferit' | 'alt-abonament' | 'abonament-dublu' | 'inlocuit';

/** Ultima scriere a fiecărui refuz nesemnat, pe instanță (rărirea, ADR 0400 §E 14). */
const refuzuriScrise = new Map<MotivRefuz, number>();
/** Doar pentru probe: rărirea de la zero. */
export function uitaRarirea(): void {
  refuzuriScrise.clear();
}

/** Rezultatele după semnătură care sunt refuzuri, pentru diagnoză. */
const REZULTAT_REFUZ: Partial<Record<Rezultat | 'fara-stripe', MotivRefuz>> = {
  'fara-stripe': 'fara-stripe', 'produs-necunoscut': 'produs-necunoscut', 'fara-cont': 'fara-cont',
  'client-diferit': 'client-diferit', 'abonament-dublu': 'abonament-dublu',
};

/**
 * Diagnoza Stripe (`stripeDiagnoza/webhook`, ADR 0400 §E 14, felia 29.A↑f-3): ultimul eveniment cu semnătura bună și clipa
 * ultimului refuz pe motiv; fără conturi și fără id-uri Stripe. Un refuz nesemnat se scrie cel mult o dată pe minut pe
 * instanță. O scriere căzută nu schimbă răspunsul către Stripe.
 */
async function noteaza(db: Firestore, acum: number, o: { readonly ultimul?: { readonly fel: string; readonly rezultat: string; readonly live: boolean }; readonly refuz?: MotivRefuz }): Promise<void> {
  const date: Record<string, unknown> = {};
  if (o.ultimul) date['ultimul'] = { ...o.ultimul, la: Timestamp.fromMillis(acum) };
  if (o.refuz !== undefined) {
    const inainte = refuzuriScrise.get(o.refuz);
    const rarit = REFUZ_RARIT.has(o.refuz) && inainte !== undefined && acum - inainte < RARIRE_REFUZ_MS;
    if (!rarit) {
      if (REFUZ_RARIT.has(o.refuz)) refuzuriScrise.set(o.refuz, acum);
      date['refuzuri'] = { [o.refuz]: { la: Timestamp.fromMillis(acum) } };
    }
  }
  if (Object.keys(date).length === 0) return;
  await db.collection(CALE_DIAGNOZA_STRIPE.colectie).doc(CALE_DIAGNOZA_STRIPE.id).set(date, { merge: true }).catch(() => undefined);
}

type Raspuns = { readonly status: number; readonly corp: string };
const raspuns = (status: number, o: Record<string, unknown>): Raspuns => ({ status, corp: JSON.stringify(o) });

const obiect = (x: unknown): Record<string, unknown> | null => (typeof x === 'object' && x !== null && !Array.isArray(x) ? x as Record<string, unknown> : null);
const sir = (x: unknown): string | null => (typeof x === 'string' && x !== '' ? x : null);
const RE_EVENIMENT = /^evt_[A-Za-z0-9]{1,250}$/;
const RE_UID = /^[A-Za-z0-9]{1,128}$/;

/** Id-ul abonamentului pe care îl privește evenimentul și omul spus de el (Checkout), sau null dacă nu privește unul. */
function abonamentulEvenimentului(fel: string, o: Record<string, unknown>): { readonly id: string; readonly uid: string | null } | null {
  switch (fel) {
    case 'checkout.session.completed': {
      const id = o['mode'] === 'subscription' ? sir(o['subscription']) : null;
      const uid = sir(o['client_reference_id']);
      return id === null ? null : { id, uid: uid !== null && RE_UID.test(uid) ? uid : null };
    }
    case 'invoice.paid':
    case 'invoice.payment_failed': {
      // Înainte de API-ul din 2025, `subscription` pe factură; după, `parent.subscription_details.subscription`.
      const id = sir(o['subscription']) ?? sir(obiect(obiect(o['parent'])?.['subscription_details'])?.['subscription']);
      return id === null ? null : { id, uid: null };
    }
    default: {
      const id = sir(o['id']);
      return id === null ? null : { id, uid: null };
    }
  }
}

async function omulClientului(db: Firestore, client: string): Promise<string | null> {
  const q = await db.collection(COLECTIE_CONTURI).where('stripe.client', '==', client).limit(2).get();
  return q.size === 1 ? q.docs[0]!.id : null;
}

/**
 * Copia facturii (ADR 0400 §E 13, felia 29.A↑f-9), cu contul clientului dacă e al nostru; o copie mai nouă rămâne. O scriere
 * căzută ajunge în jurnal și nu oprește abonamentul (lista plăților e o vedere, nu dreptul cuiva).
 */
async function tinePlata(db: Firestore, plata: NonNullable<ReturnType<typeof plataDinEveniment>>, acum: Date): Promise<void> {
  try {
    const uid = plata.client === null ? null : await omulClientului(db, plata.client);
    const ref = db.collection(COLECTIE_PLATI).doc(plata.id);
    await db.runTransaction(async (tx) => {
      const la: unknown = (await tx.get(ref)).get('la');
      if (typeof la === 'number' && la > plata.la) return;
      tx.set(ref, {
        fel: plata.fel, suma: plata.suma, moneda: plata.moneda, la: plata.la, live: plata.live, uid,
        expiraLa: Timestamp.fromMillis(plata.la + PASTRARE_PLATA_MS),
      });
    });
  } catch (e) {
    await logServerError('webhook:stripe/plata', e, { uid: null, factura: plata.id }, db, acum);
  }
}

export async function trateazaWebhook(
  db: Firestore,
  cerere: { readonly corp: Buffer; readonly antet: string | undefined },
  ctx: { readonly secret: string | null; readonly stripe: PortStripeWebhook | null; readonly acum: Date },
): Promise<Raspuns> {
  const acum = ctx.acum.getTime();
  if (ctx.secret === null || ctx.secret === '') {
    await noteaza(db, acum, { refuz: 'neconfigurat' });
    return raspuns(503, { ok: false, motiv: 'neconfigurat' });
  }
  const sem = verificaSemnatura(cerere.corp, cerere.antet, ctx.secret, acum);
  if (!sem.ok) {
    await noteaza(db, acum, { refuz: 'semnatura' });
    return raspuns(400, { ok: false, motiv: sem.motiv });
  }
  let ev: Record<string, unknown> | null;
  try {
    ev = obiect(JSON.parse(cerere.corp.toString('utf8')));
  } catch {
    ev = null;
  }
  const idEv = sir(ev?.['id']);
  const fel = sir(ev?.['type']);
  const o = obiect(obiect(ev?.['data'])?.['object']);
  if (idEv === null || !RE_EVENIMENT.test(idEv) || fel === null || o === null) {
    await noteaza(db, acum, { refuz: 'eveniment' });
    return raspuns(400, { ok: false, motiv: 'eveniment' });
  }
  const live = ev?.['livemode'] === true;
  const ultim = async (rezultat: Rezultat | 'deja' | 'fara-stripe'): Promise<void> => {
    const refuz = rezultat === 'deja' ? undefined : REZULTAT_REFUZ[rezultat];
    await noteaza(db, acum, { ultimul: { fel, rezultat, live }, ...(refuz === undefined ? {} : { refuz }) });
  };
  const refEv = db.collection(COLECTIE_EVENIMENTE).doc(idEv);
  if ((await refEv.get()).exists) {
    await ultim('deja');
    return raspuns(200, { ok: true, rezultat: 'deja' });
  }

  const tine = async (rezultat: Rezultat, uid: string | null, abonament: string | null): Promise<Raspuns> => {
    await refEv.create({
      fel, rezultat, uid, abonament, la: Timestamp.fromMillis(acum), expiraLa: Timestamp.fromMillis(acum + PASTRARE_EVENIMENT_MS),
    }).catch((e: unknown) => {
      // Același eveniment ținut între timp de altă livrare: nimic de făcut.
      if ((e as { code?: unknown }).code !== 6) throw e;
    });
    await ultim(rezultat);
    return raspuns(200, { ok: true, rezultat });
  };

  // Produsele, prețurile, cupoanele (ADR 0400 §G 23, felia 29.A↑f-7): doar copia lor, fără conturi; comparația cu catalogul
  // se face la citire, deci un obiect făcut de noi înaintea scrierii catalogului nu pare străin.
  if (felDinEveniment(fel) !== null) {
    const copie = obiectStripeDinEveniment(fel, o, ev?.['created']);
    if (copie === null) return tine('ignorat', null, null);
    const refO = db.collection(COLECTIE_OBIECTE_STRIPE).doc(copie.id);
    await db.runTransaction(async (tx) => {
      const la: unknown = (await tx.get(refO)).get('la');
      // O copie mai nouă rămâne (Stripe nu trimite evenimentele în ordine); la aceeași clipă, cea venită acum.
      if (typeof la === 'number' && la > copie.la) return;
      tx.set(refO, { ...copie, lasat: false });
    });
    return tine('obiect', null, null);
  }

  // Factura plătită sau eșuată (felia 29.A↑f-9): copia ei, fără Stripe, înaintea abonamentului (care cere cheia).
  const plata = plataDinEveniment(fel, o, ev?.['created'], live);
  if (plata !== null) await tinePlata(db, plata, ctx.acum);

  const tinta = FELURI.has(fel) ? abonamentulEvenimentului(fel, o) : null;
  if (tinta === null) return tine('ignorat', null, null);
  if (ctx.stripe === null) {
    await ultim('fara-stripe');
    return raspuns(503, { ok: false, motiv: 'fara-stripe' });
  }
  const a = await ctx.stripe.abonament(tinta.id);
  if (a === null) return tine('fara-abonament', null, tinta.id);

  const kat = await db.collection(CALE_CATALOG.colectie).doc(CALE_CATALOG.id).get();
  const catalog = kat.exists ? catalogDin(kat.data()) : null;
  const nivel = catalog?.niveluri.find((n) => n.stripeProdus !== null && n.stripeProdus === a.produs) ?? null;
  if (nivel === null || a.perioada === null) {
    await logServerError('webhook:stripe/produs', new Error(`abonamentul ${a.id} are un produs din afara catalogului: ${a.produs}`), { uid: null, abonament: a.id }, db, ctx.acum);
    return tine('produs-necunoscut', null, a.id);
  }
  const uid = tinta.uid ?? (a.uid !== null && RE_UID.test(a.uid) ? a.uid : null) ?? await omulClientului(db, a.client);
  if (uid === null) return tine('fara-cont', null, a.id);

  // Abonamentul ținut în cont, altul decât acesta: starea lui de acum, din Stripe (nu cea din cont, care poate fi rămasă în urmă).
  const ref = db.collection(COLECTIE_CONTURI).doc(uid);
  const tinutInainte = sir((await ref.get()).get('stripe.abonament'));
  const tinutAcum = tinutInainte !== null && tinutInainte !== a.id ? await ctx.stripe.abonament(tinutInainte) : null;
  // Cel ținut se încheie: un alt abonament încă viu al clientului (o dublură ținută ca „abonament-dublu”, ale cărei evenimente
  // Stripe nu le mai trimite) îi ia locul acum, altfel omul ar plăti fără drept până la următorul lui eveniment.
  // Întâi cel cu drept acum (activ, în probă), apoi cel cu plata întârziată (are grația), apoi restul care încă există; între
  // ei, capătul perioadei cel mai târziu, apoi id-ul (aceeași alegere la orice ordine a listei din Stripe).
  const treaptaDrept = (x: AbonamentStripe) => (x.stare === 'active' || x.stare === 'trialing' ? 0 : x.stare === 'past_due' ? 1 : 2);
  const nivelul = (x: AbonamentStripe) => catalog?.niveluri.find((n) => n.stripeProdus !== null && n.stripeProdus === x.produs) ?? null;
  const inlocuitor = tinutInainte === a.id && !abonamentExistent(a)
    ? (await ctx.stripe.abonamenteleClientului(a.client))
      .filter((x) => x.id !== a.id && x.client === a.client && abonamentExistent(x) && x.perioada !== null && nivelul(x) !== null)
      .sort((x, y) => treaptaDrept(x) - treaptaDrept(y) || y.perioadaPanaS - x.perioadaPanaS || (x.id < y.id ? -1 : 1))[0] ?? null
    : null;

  let scrisAbonament = a.id;
  const rezultat = await db.runTransaction(async (tx): Promise<Rezultat | 'deja'> => {
    if ((await tx.get(refEv)).exists) return 'deja';
    const c = await tx.get(ref);
    const drepturi = await drepturiIn(tx, db, uid);
    const context = await contextDrept(tx, db);
    let r: Rezultat;
    scrisAbonament = a.id;
    if (!c.exists) r = 'fara-cont';
    else {
      const client = sir(c.get('stripe.client'));
      const tinut = sir(c.get('stripe.abonament'));
      const stareTinuta = sir(obiect(c.get('abonament'))?.['stare']);
      const tinutExistent = tinut === tinutInainte
        ? tinutAcum !== null && abonamentExistent(tinutAcum)
        : stareTinuta !== null && abonamentExistent({ stare: stareTinuta });
      const altul = tinut !== null && tinut !== a.id && tinutExistent;
      const nouExistent = abonamentExistent(a);
      if (client !== null && client !== a.client) r = 'client-diferit';
      else if (altul && !nouExistent) r = 'alt-abonament';
      // Două abonamente vii ale aceluiași cont (§B 4 nu dă a doua plată, dar o cursă a Stripe poate): contul rămâne pe cel
      // ținut, fără să sară între ele, iar owner-ul află din jurnalul erorilor.
      else if (altul) r = 'abonament-dublu';
      else {
        // Înlocuitorul, doar dacă cel ținut e tot cel văzut înaintea tranzacției.
        const inloc = inlocuitor !== null && tinut === a.id ? inlocuitor : null;
        const s = inloc ?? a;
        const abonament = {
          nivel: (inloc === null ? nivel : nivelul(inloc)!).id, perioada: s.perioada!, stare: s.stare,
          perioadaDe: Timestamp.fromMillis(s.perioadaDeS * 1000), perioadaPana: Timestamp.fromMillis(s.perioadaPanaS * 1000),
          anulatLaCapat: s.anulatLaCapat,
        };
        const reducere = reducereDinCupon(catalog, s.cupon);
        const drept = dreptulContului({ ...contPlanDin(c), abonament }, drepturi.owner || drepturi.permisiuni.size > 0, context, acum);
        // Câmp cu câmp: `abonament.revizieVazuta` (ADR 0400 §G 21a) rămâne.
        tx.update(ref, {
          'abonament.nivel': abonament.nivel, 'abonament.perioada': abonament.perioada, 'abonament.stare': abonament.stare,
          'abonament.perioadaDe': abonament.perioadaDe, 'abonament.perioadaPana': abonament.perioadaPana,
          'abonament.anulatLaCapat': abonament.anulatLaCapat, 'abonament.reducere': reducere, 'stripe.client': s.client, 'stripe.abonament': s.id, drept,
        });
        r = inloc === null ? 'scris' : 'inlocuit';
        scrisAbonament = s.id;
      }
    }
    tx.create(refEv, {
      fel, rezultat: r, uid, abonament: scrisAbonament, la: Timestamp.fromMillis(acum), expiraLa: Timestamp.fromMillis(acum + PASTRARE_EVENIMENT_MS),
    });
    return r;
  });
  if (rezultat === 'abonament-dublu') {
    await logServerError('webhook:stripe/dublu', new Error(`contul ${uid} are două abonamente vii: ${tinutInainte ?? '?'} și ${a.id}`), { uid, abonament: a.id }, db, ctx.acum);
  }
  await ultim(rezultat);
  return raspuns(200, { ok: true, rezultat });
}
