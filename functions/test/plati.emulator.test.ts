import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import { ZI_MS } from '../../shared/conturi.ts';
import { COLECTIE_PLATI, PASTRARE_PLATA_MS } from '../../shared/plati.ts';
import { COLECTIE_EVENIMENTE, trateazaWebhook, type AbonamentStripe, type PortStripeWebhook } from '../src/abonamente/webhook.ts';

/**
 * Plățile eșuate și ultimele plăți (ADR 0400 §E 13, felia 29.A↑f-9) pe emulatorul Firestore: webhook-ul ține din
 * `invoice.paid` și `invoice.payment_failed` copia facturii (`stripePlati`), cu contul clientului dacă e al nostru, fără să
 * citească Stripe pentru ea (și fără cheia Stripe); o factură eșuată, plătită apoi, devine plătită; o copie mai veche nu calcă
 * peste una mai nouă; abonamentul din cont se scrie ca înainte.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 11, 14, 10, 0));
const t = T0.getTime();
const S = Math.floor(t / 1000);
const SECRET = 'whsec_proba_plati';

const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 1,
  niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
    ...n, stripeProdus: `prod_${n.id}`,
    preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}luna` }, an: { ...n.preturi.an, stripe: `price_${n.id}an` } },
  })),
};

class StripeFals implements PortStripeWebhook {
  readonly abonamente = new Map<string, AbonamentStripe>();
  async abonament(id: string) { return this.abonamente.get(id) ?? null; }
  async abonamenteleClientului() { return [...this.abonamente.values()]; }
}
const sub = (o: Partial<AbonamentStripe> = {}): AbonamentStripe => ({
  id: 'sub_1', client: 'cus_om', uid: null, stare: 'active', produs: 'prod_pro', perioada: 'luna',
  perioadaDeS: (t - ZI_MS) / 1000, perioadaPanaS: (t + 29 * ZI_MS) / 1000, anulatLaCapat: false, ...o,
});

const semnat = (corp: string): string => `t=${S},v1=${createHmac('sha256', SECRET).update(`${S}.${corp}`).digest('hex')}`;
const trimite = (id: string, type: string, object: Record<string, unknown>, o: { creat?: number; live?: boolean; stripe?: StripeFals | null } = {}) => {
  const corp = JSON.stringify({ id, type, created: o.creat ?? S, livemode: o.live ?? false, data: { object } });
  return trateazaWebhook(db, { corp: Buffer.from(corp), antet: semnat(corp) }, { secret: SECRET, stripe: o.stripe === undefined ? new StripeFals() : o.stripe, acum: T0 });
};
const factura = (o: Record<string, unknown> = {}) => ({
  id: 'in_1', object: 'invoice', amount_paid: 1999, amount_due: 1999, currency: 'eur', customer: 'cus_om', subscription: 'sub_1', ...o,
});
const copia = async (id = 'in_1') => (await db.collection(COLECTIE_PLATI).doc(id).get()).data();

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await db.doc('abonamente/catalog').set(CATALOG);
  await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', stripe: { client: 'cus_om' } });
});

test('o factură plătită: copia, cu contul clientului, clipa evenimentului și TTL-ul; abonamentul din cont, ca înainte', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  const r = await trimite('evt_p1', 'invoice.paid', factura({ amount_due: 0 }), { stripe: s });
  assert.equal(r.status, 200);
  assert.deepEqual(await copia(), {
    fel: 'platita', suma: 1999, moneda: 'eur', la: S * 1000, live: false, uid: 'om',
    expiraLa: Timestamp.fromMillis(S * 1000 + PASTRARE_PLATA_MS),
  });
  assert.equal((await db.doc('conturi/om').get()).get('abonament.nivel'), 'pro', 'contul se scrie ca înainte');
  assert.equal((await db.collection(COLECTIE_EVENIMENTE).doc('evt_p1').get()).get('rezultat'), 'scris');
});

test('o factură eșuată, apoi plătită la reîncercare: devine plătită; un eveniment mai vechi, venit după, nu o întoarce', async () => {
  await trimite('evt_e1', 'invoice.payment_failed', factura({ amount_paid: 0, amount_due: 4999 }), { creat: S - 100 });
  assert.equal((await copia())?.['fel'], 'esuata');
  assert.equal((await copia())?.['suma'], 4999);
  await trimite('evt_p2', 'invoice.paid', factura({ amount_paid: 4999 }), { creat: S });
  assert.equal((await copia())?.['fel'], 'platita');
  await trimite('evt_e0', 'invoice.payment_failed', factura({ amount_paid: 0, amount_due: 4999 }), { creat: S - 200 });
  assert.equal((await copia())?.['fel'], 'platita', 'eșecul mai vechi, venit după plată, nu o face eșuată');
  assert.equal((await copia())?.['la'], S * 1000);
});

test('fără cheia Stripe: copia se ține (factura e în eveniment), iar evenimentul se reia (503) pentru abonament', async () => {
  const r = await trimite('evt_p1', 'invoice.paid', factura(), { stripe: null, live: true });
  assert.equal(r.status, 503);
  assert.equal((await copia())?.['live'], true);
  assert.equal((await copia())?.['uid'], 'om');
  assert.equal((await db.collection(COLECTIE_EVENIMENTE).doc('evt_p1').get()).exists, false);
});

test('un client care nu e al nostru: copia fără cont; o factură stricată: nicio copie, abonamentul tot se judecă', async () => {
  await trimite('evt_p1', 'invoice.paid', factura({ id: 'in_2', customer: 'cus_altul' }));
  assert.equal((await copia('in_2'))?.['uid'], null);
  await trimite('evt_p2', 'invoice.paid', factura({ id: 'in_3', customer: null }));
  assert.equal((await copia('in_3'))?.['uid'], null);
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  const r = await trimite('evt_p3', 'invoice.paid', factura({ id: 'nu-e-factura' }), { stripe: s });
  assert.equal(r.status, 200);
  assert.equal((await db.collection(COLECTIE_PLATI).get()).size, 2);
  assert.equal((await db.doc('conturi/om').get()).get('abonament.nivel'), 'pro');
});
