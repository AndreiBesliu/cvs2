import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import { ZI_MS } from '../../shared/conturi.ts';
import { COLECTIE_EVENIMENTE, trateazaWebhook, type AbonamentStripe, type PortStripeWebhook } from '../src/abonamente/webhook.ts';

/**
 * Webhook-ul Stripe (ADR 0400 §B 5, felia 29.A↑c) pe emulatorul Firestore, cu un Stripe fals pentru citirea abonamentului:
 * semnătura pe corpul brut (fără secret: 503, ca Stripe să reia după ce owner-ul îl pune); același eveniment o singură dată;
 * abonamentul citit din Stripe la fiecare eveniment (nu din eveniment), deci ordinea nu contează; nivelul după produsul din
 * catalog, perioada după interval; un produs din afara catalogului e refuzat, fără nicio scriere în cont; un abonament vechi
 * nu calcă peste unul nou; dreptul recalculat ca la deschiderea contului.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 11, 7, 12, 0));
const t = T0.getTime();
const SECRET = 'whsec_proba_webhook';

/** Catalogul cu id-urile Stripe puse (cum le lasă 29.A↑b). */
const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 1,
  niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
    ...n, stripeProdus: `prod_${n.id}`,
    preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}luna` }, an: { ...n.preturi.an, stripe: `price_${n.id}an` } },
  })),
};

class StripeFals implements PortStripeWebhook {
  readonly abonamente = new Map<string, AbonamentStripe>();
  citiri = 0;
  async abonament(id: string) {
    this.citiri++;
    return this.abonamente.get(id) ?? null;
  }
  /** Toate abonamentele, fără filtrul clientului: ca un adaptor greșit, deci webhook-ul le judecă singur clientul. */
  async abonamenteleClientului(_client: string) {
    this.citiri++;
    return [...this.abonamente.values()];
  }
}

/** Capetele perioadei în secunde, ca Stripe (`ms` le dă în milisecunde, pentru lizibilitate). */
const sub = (o: Partial<AbonamentStripe> & { readonly de?: number; readonly pana?: number } = {}): AbonamentStripe => {
  const { de = t - ZI_MS, pana = t + 364 * ZI_MS, ...rest } = o;
  return {
    id: 'sub_1', client: 'cus_om', uid: null, stare: 'active', produs: 'prod_pro', perioada: 'an',
    perioadaDeS: de / 1000, perioadaPanaS: pana / 1000, anulatLaCapat: false, ...rest,
  };
};

const semnat = (corp: string, laMs = t): string => {
  const ts = Math.floor(laMs / 1000);
  return `t=${ts},v1=${createHmac('sha256', SECRET).update(`${ts}.${corp}`).digest('hex')}`;
};
const eveniment = (id: string, type: string, object: Record<string, unknown>): string => JSON.stringify({ id, type, data: { object } });
const trimite = (corp: string, s: StripeFals | null, o: { antet?: string; secret?: string | null; acum?: Date } = {}) =>
  trateazaWebhook(db, { corp: Buffer.from(corp), antet: o.antet ?? semnat(corp) }, {
    secret: o.secret === undefined ? SECRET : o.secret, stripe: s, acum: o.acum ?? T0,
  });
const checkout = (id = 'evt_c1', uid = 'om', subId = 'sub_1') =>
  eveniment(id, 'checkout.session.completed', { mode: 'subscription', client_reference_id: uid, customer: 'cus_om', subscription: subId });

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await db.doc('abonamente/catalog').set(CATALOG);
  await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', probaPana: Timestamp.fromMillis(t - ZI_MS), stripe: { client: 'cus_om' } });
});

const cont = async (uid = 'om') => (await db.doc(`conturi/${uid}`).get()).data() ?? {};
const evenimentTinut = async (id: string) => (await db.collection(COLECTIE_EVENIMENTE).doc(id).get()).data();

test('fără secret: 503 (Stripe reia după ce owner-ul pune secretul); semnătura greșită, veche sau lipsă: 400; nimic scris', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  const corp = checkout();
  assert.equal((await trimite(corp, s, { secret: null })).status, 503);
  assert.equal((await trimite(corp, s, { antet: semnat(corp).replace(/.$/, (c) => (c === '0' ? '1' : '0')) })).status, 400);
  assert.equal((await trimite(corp, s, { antet: semnat(corp, t - 10 * 60_000) })).status, 400);
  assert.equal((await trimite(corp, s, { antet: '' })).status, 400);
  assert.equal((await trimite(`${corp} `, s, { antet: semnat(corp) })).status, 400, 'corpul schimbat după semnare');
  assert.equal((await trimite('nu e json', s, { antet: semnat('nu e json') })).status, 400);
  const strain = eveniment('abc', 'checkout.session.completed', { mode: 'subscription', client_reference_id: 'om', subscription: 'sub_1' });
  assert.equal((await trimite(strain, s)).status, 400, 'un id de eveniment care nu e al Stripe');
  assert.equal(s.citiri, 0);
  assert.equal((await cont())['abonament'], undefined);
  assert.equal((await db.collection(COLECTIE_EVENIMENTE).get()).size, 0);
});

test('plata reușită (checkout): abonamentul citit din Stripe, scris în cont, cu dreptul nivelului; evenimentul ținut', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  const r = await trimite(checkout(), s);
  assert.equal(r.status, 200);
  const c = await cont();
  assert.deepEqual(c['abonament'], {
    nivel: 'pro', perioada: 'an', stare: 'active', perioadaDe: Timestamp.fromMillis(t - ZI_MS), perioadaPana: Timestamp.fromMillis(t + 364 * ZI_MS), anulatLaCapat: false,
    reducere: null,
  });
  assert.deepEqual(c['stripe'], { client: 'cus_om', abonament: 'sub_1' });
  assert.equal(c['drept'].plan, 'abonament');
  assert.equal(c['drept'].nivel, 'pro');
  assert.deepEqual(c['drept'].capabilitati, CATALOG.niveluri[1]!.capabilitati);
  assert.equal(c['drept'].pana, t + 365 * ZI_MS, 'capătul perioadei plus o zi de grație');
  const e = await evenimentTinut('evt_c1');
  assert.equal(e?.['rezultat'], 'scris');
  assert.equal(e?.['uid'], 'om');
  assert.ok(e?.['expiraLa'] instanceof Timestamp);
});

test('același eveniment de două ori: a doua oară nu citește și nu schimbă nimic', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  await trimite(checkout(), s);
  s.abonamente.set('sub_1', sub({ stare: 'canceled' }));
  const r = await trimite(checkout(), s);
  assert.equal(r.status, 200);
  assert.match(r.corp, /deja/);
  assert.equal(s.citiri, 1);
  assert.equal((await cont())['abonament'].stare, 'active');
});

test('ordinea inversă: un eveniment vechi venit după anulare scrie starea de acum din Stripe, nu pe a lui', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  await trimite(checkout(), s);
  s.abonamente.set('sub_1', sub({ stare: 'canceled' }));
  await trimite(eveniment('evt_d', 'customer.subscription.deleted', { id: 'sub_1', customer: 'cus_om' }), s);
  // „updated” trimis de Stripe înaintea anulării, ajuns după ea, cu starea veche în corp.
  await trimite(eveniment('evt_u', 'customer.subscription.updated', { id: 'sub_1', customer: 'cus_om', status: 'active' }), s);
  const c = await cont();
  assert.equal(c['abonament'].stare, 'canceled');
  assert.equal(c['drept'].plan, 'expirat', 'proba trecută, abonamentul anulat');
});

test('omul găsit după clientul Stripe când evenimentul nu-l spune; plata eșuată ține grația de la începutul perioadei', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub({ stare: 'past_due', de: t - 12 * 3600_000 }));
  const r = await trimite(eveniment('evt_f', 'invoice.payment_failed', { customer: 'cus_om', subscription: 'sub_1' }), s);
  assert.equal(r.status, 200);
  const c = await cont();
  assert.equal(c['abonament'].stare, 'past_due');
  assert.equal(c['drept'].plan, 'abonament');
  assert.equal(c['drept'].pana, t - 12 * 3600_000 + ZI_MS);
  // Factura nouă, cu abonamentul în `parent` (API-ul Stripe de după 2025).
  s.abonamente.set('sub_1', sub());
  await trimite(eveniment('evt_p', 'invoice.paid', { customer: 'cus_om', parent: { subscription_details: { subscription: 'sub_1' } } }), s);
  assert.equal((await cont())['abonament'].stare, 'active');
});

test('un produs din afara catalogului: refuzat, nimic în cont; evenimentul ținut ca refuzat (Stripe nu-l mai trimite)', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub({ produs: 'prod_strain' }));
  const r = await trimite(checkout(), s);
  assert.equal(r.status, 200);
  assert.equal((await cont())['abonament'], undefined);
  assert.equal((await evenimentTinut('evt_c1'))?.['rezultat'], 'produs-necunoscut');
  // Fără catalog: la fel.
  await db.doc('abonamente/catalog').delete();
  s.abonamente.set('sub_2', sub({ id: 'sub_2' }));
  await trimite(checkout('evt_c2', 'om', 'sub_2'), s);
  assert.equal((await cont())['abonament'], undefined);
  assert.equal((await evenimentTinut('evt_c2'))?.['rezultat'], 'produs-necunoscut');
});

test('un abonament vechi, anulat, nu calcă peste cel nou; unul nou îl înlocuiește pe cel ținut doar când acela nu mai e viu în Stripe', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_nou', sub({ id: 'sub_nou', produs: 'prod_atelier', perioada: 'luna' }));
  await trimite(checkout('evt_n', 'om', 'sub_nou'), s);
  s.abonamente.set('sub_vechi', sub({ id: 'sub_vechi', stare: 'canceled' }));
  const r = await trimite(eveniment('evt_v', 'customer.subscription.deleted', { id: 'sub_vechi', customer: 'cus_om' }), s);
  assert.equal(r.status, 200);
  let c = await cont();
  assert.equal(c['stripe'].abonament, 'sub_nou');
  assert.equal(c['abonament'].nivel, 'atelier');
  assert.equal((await evenimentTinut('evt_v'))?.['rezultat'], 'alt-abonament');
  // Contul încă spune „sub_nou, activ”, dar în Stripe e anulat (evenimentul anulării n-a sosit încă): sub_3 îl înlocuiește.
  s.abonamente.set('sub_nou', sub({ id: 'sub_nou', produs: 'prod_atelier', perioada: 'luna', stare: 'canceled' }));
  s.abonamente.set('sub_3', sub({ id: 'sub_3', produs: 'prod_hobby' }));
  await trimite(checkout('evt_3', 'om', 'sub_3'), s);
  c = await cont();
  assert.equal(c['stripe'].abonament, 'sub_3');
  assert.equal(c['abonament'].nivel, 'hobby');
});

test('fără Stripe (cheia nu e pusă): 503 și evenimentul neținut, ca Stripe să-l reia; un fel de eveniment străin: ignorat', async () => {
  const corp = checkout();
  assert.equal((await trimite(corp, null)).status, 503);
  assert.equal(await evenimentTinut('evt_c1'), undefined);
  const s = new StripeFals();
  const r = await trimite(eveniment('evt_x', 'product.created', { id: 'prod_x' }), s);
  assert.equal(r.status, 200);
  assert.equal((await evenimentTinut('evt_x'))?.['rezultat'], 'ignorat');
  assert.equal(s.citiri, 0);
});

test('fără cont sau cu alt client Stripe în cont: nimic scris, evenimentul ținut cu motivul', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub({ client: 'cus_altul' }));
  await trimite(checkout('evt_a'), s);
  assert.equal((await cont())['abonament'], undefined);
  assert.equal((await evenimentTinut('evt_a'))?.['rezultat'], 'client-diferit');
  s.abonamente.set('sub_2', sub({ id: 'sub_2', client: 'cus_nimeni' }));
  await trimite(eveniment('evt_b', 'customer.subscription.updated', { id: 'sub_2', customer: 'cus_nimeni' }), s);
  assert.equal((await evenimentTinut('evt_b'))?.['rezultat'], 'fara-cont');
  s.abonamente.set('sub_3', sub({ id: 'sub_3', client: 'cus_x' }));
  await trimite(checkout('evt_c', 'nimeni', 'sub_3'), s);
  assert.equal((await evenimentTinut('evt_c'))?.['rezultat'], 'fara-cont');
});

test('funcția pe emulatorul de funcții: GET 405; POST fără secretul din Secret Manager (pus în 29.A↑b-3): 503, nimic ținut', async () => {
  const adresa = `http://127.0.0.1:5005/${PROIECT}/europe-central2/stripeWebhook`;
  assert.equal((await fetch(adresa)).status, 405);
  const corp = checkout();
  const r = await fetch(adresa, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Stripe-Signature': semnat(corp, Date.now()) }, body: corp });
  assert.equal(r.status, 503);
  assert.deepEqual(await r.json(), { ok: false, motiv: 'neconfigurat' });
  assert.equal((await db.collection(COLECTIE_EVENIMENTE).get()).size, 0);
});

test('două livrări deodată ale aceluiași eveniment: amândouă 200, una scrie, cealaltă e „deja”, fără eroare', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  const corp = checkout();
  const r = await Promise.all([trimite(corp, s), trimite(corp, s), trimite(corp, s)]);
  assert.deepEqual(r.map((x) => x.status), [200, 200, 200]);
  assert.equal(r.filter((x) => /"scris"/.test(x.corp)).length, 1);
  assert.equal((await cont())['abonament'].nivel, 'pro');
});

test('un preț cu alt interval decât luna sau anul: refuzat ca din afara catalogului', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub({ perioada: null }));
  await trimite(checkout(), s);
  assert.equal((await cont())['abonament'], undefined);
  assert.equal((await evenimentTinut('evt_c1'))?.['rezultat'], 'produs-necunoscut');
});

test('perioada vine de la Stripe în secunde: în cont, momentul exact (nici 1970, nici anul 58 000)', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub({ perioadaDeS: 1_796_000_000, perioadaPanaS: 1_798_592_000 }));
  await trimite(checkout(), s);
  const c = await cont();
  assert.equal((c['abonament'].perioadaDe as Timestamp).toMillis(), 1_796_000_000_000);
  assert.equal((c['abonament'].perioadaPana as Timestamp).toMillis(), 1_798_592_000_000);
  assert.equal(new Date(c['drept'].pana as number).getUTCFullYear(), 2026);
});

test('două abonamente vii ale aceluiași cont: contul rămâne pe cel ținut, fără să sară; dublura e în jurnalul erorilor', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_A', sub({ id: 'sub_A' }));
  s.abonamente.set('sub_B', sub({ id: 'sub_B', produs: 'prod_hobby', perioada: 'luna' }));
  await trimite(checkout('evt_a', 'om', 'sub_A'), s);
  await trimite(checkout('evt_b', 'om', 'sub_B'), s);
  await trimite(eveniment('evt_a2', 'invoice.paid', { customer: 'cus_om', subscription: 'sub_A' }), s);
  await trimite(eveniment('evt_b2', 'customer.subscription.updated', { id: 'sub_B', customer: 'cus_om' }), s);
  const c = await cont();
  assert.equal(c['stripe'].abonament, 'sub_A');
  assert.equal(c['abonament'].nivel, 'pro');
  assert.equal((await evenimentTinut('evt_b'))?.['rezultat'], 'abonament-dublu');
  assert.equal((await evenimentTinut('evt_b2'))?.['rezultat'], 'abonament-dublu');
  const erori = await db.collection('errorLogs').get();
  assert.ok(erori.docs.some((d) => JSON.stringify(d.data()).includes('sub_B')), 'dublura e în jurnal');
  // sub_A anulat (owner-ul o rezolvă): chiar evenimentul încheierii lui sub_A pune în cont abonamentul încă viu, sub_B; nu se
  // așteaptă un eveniment al lui sub_B (cele de până acum au fost ținute ca „dublu”, deci Stripe nu le mai trimite).
  s.abonamente.set('sub_A', sub({ id: 'sub_A', stare: 'canceled' }));
  const r = await trimite(eveniment('evt_a3', 'customer.subscription.deleted', { id: 'sub_A', customer: 'cus_om' }), s);
  assert.match(r.corp, /"inlocuit"/);
  const dupa = await cont();
  assert.equal(dupa['stripe'].abonament, 'sub_B');
  assert.equal(dupa['abonament'].nivel, 'hobby');
  assert.equal(dupa['abonament'].stare, 'active');
  assert.equal(dupa['drept'].plan, 'abonament');
  assert.equal(dupa['drept'].nivel, 'hobby');
  assert.equal((await evenimentTinut('evt_a3'))?.['abonament'], 'sub_B');
});

test('înlocuitorul se alege întâi după drept (activ, în probă), apoi după capătul perioadei: nu cel neplătit cu perioada mai lungă', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_A', sub({ id: 'sub_A' }));
  await trimite(checkout('evt_a', 'om', 'sub_A'), s);
  s.abonamente.set('sub_A', sub({ id: 'sub_A', stare: 'canceled' }));
  // Neplătit, cu perioada cea mai lungă: există în Stripe, dar n-are drept.
  s.abonamente.set('sub_U', sub({ id: 'sub_U', stare: 'unpaid', perioadaPanaS: 1_900_000_000 }));
  s.abonamente.set('sub_P', sub({ id: 'sub_P', stare: 'past_due', perioadaPanaS: 1_890_000_000 }));
  // Cu drept: cel în probă se termină mai devreme decât cel activ, deci câștigă cel activ.
  s.abonamente.set('sub_T', sub({ id: 'sub_T', stare: 'trialing', perioadaPanaS: 1_799_000_000 }));
  s.abonamente.set('sub_B', sub({ id: 'sub_B', produs: 'prod_hobby', perioada: 'luna', perioadaPanaS: 1_800_000_000 }));
  const r = await trimite(eveniment('evt_a2', 'customer.subscription.deleted', { id: 'sub_A', customer: 'cus_om' }), s);
  assert.match(r.corp, /"inlocuit"/);
  assert.equal((await cont())['stripe'].abonament, 'sub_B');
  // Fără niciunul cu drept: tot unul care există, cel cu plata întârziată înaintea celui neplătit (are grația).
  s.abonamente.set('sub_B', sub({ id: 'sub_B', stare: 'canceled' }));
  s.abonamente.set('sub_T', sub({ id: 'sub_T', stare: 'canceled' }));
  const r2 = await trimite(eveniment('evt_b2', 'customer.subscription.deleted', { id: 'sub_B', customer: 'cus_om' }), s);
  assert.match(r2.corp, /"inlocuit"/);
  assert.equal((await cont())['stripe'].abonament, 'sub_P');
});

test('cel ținut se încheie, fără alt abonament viu (sau doar cu unul din afara catalogului): contul trece pe încheiat', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_A', sub({ id: 'sub_A' }));
  await trimite(checkout('evt_a', 'om', 'sub_A'), s);
  s.abonamente.set('sub_A', sub({ id: 'sub_A', stare: 'canceled' }));
  s.abonamente.set('sub_X', sub({ id: 'sub_X', produs: 'prod_strain' }));
  s.abonamente.set('sub_V', sub({ id: 'sub_V', stare: 'incomplete_expired' }));
  s.abonamente.set('sub_Z', sub({ id: 'sub_Z', client: 'cus_altul' }));
  const r = await trimite(eveniment('evt_a2', 'customer.subscription.deleted', { id: 'sub_A', customer: 'cus_om' }), s);
  assert.match(r.corp, /"scris"/);
  const c = await cont();
  assert.equal(c['stripe'].abonament, 'sub_A');
  assert.equal(c['abonament'].stare, 'canceled');
});

test('alt abonament nu se caută decât la încheierea celui ținut: nici pentru cel ținut încă viu, nici pentru unul vechi încheiat', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_A', sub({ id: 'sub_A' }));
  s.abonamente.set('sub_vechi', sub({ id: 'sub_vechi', stare: 'canceled' }));
  await trimite(checkout('evt_a', 'om', 'sub_A'), s);
  let inainte = s.citiri;
  await trimite(eveniment('evt_a2', 'invoice.paid', { customer: 'cus_om', subscription: 'sub_A' }), s);
  assert.equal(s.citiri - inainte, 1, 'cel ținut, viu: doar el');
  inainte = s.citiri;
  const r = await trimite(eveniment('evt_v', 'customer.subscription.deleted', { id: 'sub_vechi', customer: 'cus_om' }), s);
  assert.match(r.corp, /"alt-abonament"/);
  assert.equal(s.citiri - inainte, 2, 'unul vechi: el și cel ținut, fără lista clientului');
});

test('reducerea de pe abonament (felia 29.A↑f-6): cuponul unei reduceri din catalog se ține ca id-ul ei; unul străin, „?”; scoasă, nimic', async () => {
  const cu: Catalog = {
    ...CATALOG,
    reduceri: [{
      id: 'atelier20', cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'luni', luni: 3 }, niveluri: [], pana: null,
      maxFolosiri: null, activa: true, stripeCupon: 'cupon_a20', stripeCod: 'promo_a20',
    }],
  };
  await db.doc('abonamente/catalog').set(cu);
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub({ cupon: 'cupon_a20' }));
  await trimite(checkout(), s);
  assert.equal((await cont())['abonament'].reducere, 'atelier20');
  s.abonamente.set('sub_1', sub({ cupon: 'cupon_de_mana' }));
  await trimite(eveniment('evt_u1', 'customer.subscription.updated', { id: 'sub_1', customer: 'cus_om' }), s);
  assert.equal((await cont())['abonament'].reducere, '?');
  s.abonamente.set('sub_1', sub({ cupon: null }));
  await trimite(eveniment('evt_u2', 'customer.subscription.updated', { id: 'sub_1', customer: 'cus_om' }), s);
  assert.equal((await cont())['abonament'].reducere, null);
  // Câmpul cerut de un port care nu-l dă deloc (lipsă, nu null): tot fără reducere, nu o reducere rămasă de dinainte.
  s.abonamente.set('sub_1', sub({ cupon: 'cupon_a20' }));
  await trimite(eveniment('evt_u3', 'customer.subscription.updated', { id: 'sub_1', customer: 'cus_om' }), s);
  s.abonamente.set('sub_1', sub());
  await trimite(eveniment('evt_u4', 'customer.subscription.updated', { id: 'sub_1', customer: 'cus_om' }), s);
  assert.equal((await cont())['abonament'].reducere, null);
});
