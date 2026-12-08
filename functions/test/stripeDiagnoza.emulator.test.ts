import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import { ZI_MS } from '../../shared/conturi.ts';
import { CALE_DIAGNOZA_STRIPE, diagnozaStripeDin } from '../../shared/stripeDiagnoza.ts';
import { trateazaWebhook, uitaRarirea, type AbonamentStripe, type PortStripeWebhook } from '../src/abonamente/webhook.ts';

/**
 * Diagnoza Stripe (ADR 0400 §E 14, felia 29.A↑f-3) pe emulatorul Firestore: webhook-ul ține în `stripeDiagnoza/webhook` ultimul
 * eveniment cu semnătura bună (clipa, felul, rezultatul, modul din `livemode`) și clipa ultimului refuz pe motiv; refuzurile
 * dinaintea semnăturii, rărite la o scriere pe minut; nimic din conturi sau din Stripe în document.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 11, 8, 12, 0));
const t = T0.getTime();
const SECRET = 'whsec_proba_diagnoza';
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
  async abonamenteleClientului(_client: string) { return [...this.abonamente.values()]; }
}
const sub = (o: Partial<AbonamentStripe> = {}): AbonamentStripe => ({
  id: 'sub_1', client: 'cus_om', uid: null, stare: 'active', produs: 'prod_pro', perioada: 'an',
  perioadaDeS: (t - ZI_MS) / 1000, perioadaPanaS: (t + 300 * ZI_MS) / 1000, anulatLaCapat: false, ...o,
});
const semnat = (corp: string, laMs = t): string => {
  const ts = Math.floor(laMs / 1000);
  return `t=${ts},v1=${createHmac('sha256', SECRET).update(`${ts}.${corp}`).digest('hex')}`;
};
const checkout = (id: string, live = false) => JSON.stringify({
  id, type: 'checkout.session.completed', livemode: live,
  data: { object: { mode: 'subscription', client_reference_id: 'om', customer: 'cus_om', subscription: 'sub_1' } },
});
const trimite = (corp: string, s: StripeFals | null, o: { antet?: string; secret?: string | null; acum?: number } = {}) =>
  trateazaWebhook(db, { corp: Buffer.from(corp), antet: o.antet ?? semnat(corp, o.acum ?? t) }, {
    secret: o.secret === undefined ? SECRET : o.secret, stripe: s, acum: new Date(o.acum ?? t),
  });
const diagnoza = async () => diagnozaStripeDin((await db.collection(CALE_DIAGNOZA_STRIPE.colectie).doc(CALE_DIAGNOZA_STRIPE.id).get()).data());

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  uitaRarirea();
  await db.doc('abonamente/catalog').set(CATALOG);
  await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', probaPana: Timestamp.fromMillis(t - ZI_MS), stripe: { client: 'cus_om' } });
});

test('un eveniment cu semnătura bună: ultimul, cu clipa, felul, rezultatul și modul de test; fără conturi în document', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  assert.equal((await trimite(checkout('evt_d1'), s)).status, 200);
  const d = await diagnoza();
  assert.deepEqual(d.ultimul, { la: t, fel: 'checkout.session.completed', rezultat: 'scris', live: false });
  assert.deepEqual(d.refuzuri, {});
  const brut = JSON.stringify((await db.collection(CALE_DIAGNOZA_STRIPE.colectie).doc(CALE_DIAGNOZA_STRIPE.id).get()).data());
  assert.ok(!brut.includes('cus_om') && !brut.includes('sub_1') && !brut.includes('"om"'), brut);
  // Același eveniment din nou: „deja”, tot ultimul.
  assert.equal((await trimite(checkout('evt_d1'), s, { acum: t + 5_000 })).status, 200);
  assert.deepEqual((await diagnoza()).ultimul, { la: t + 5_000, fel: 'checkout.session.completed', rezultat: 'deja', live: false });
});

test('un eveniment live (cheia live pusă): ultimul spune live', async () => {
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub());
  await trimite(checkout('evt_d2', true), s);
  assert.equal((await diagnoza()).ultimul?.live, true);
});

test('semnătura greșită: refuzul ținut, rărit la o scriere pe minut; ultimul eveniment nu se schimbă', async () => {
  const corp = checkout('evt_d3');
  const rau = semnat(corp).replace(/.$/, (c) => (c === '0' ? '1' : '0'));
  assert.equal((await trimite(corp, null, { antet: rau })).status, 400);
  assert.equal((await diagnoza()).refuzuri.semnatura, t);
  assert.equal((await trimite(corp, null, { antet: '', acum: t + 30_000 })).status, 400);
  assert.equal((await diagnoza()).refuzuri.semnatura, t, 'a doua în același minut nu scrie');
  assert.equal((await trimite(corp, null, { antet: '', acum: t + 61_000 })).status, 400);
  assert.equal((await diagnoza()).refuzuri.semnatura, t + 61_000);
  assert.equal((await diagnoza()).ultimul, null);
});

test('fără secret (neconfigurat) și un corp care nu e eveniment: refuzurile lor', async () => {
  assert.equal((await trimite(checkout('evt_d4'), null, { secret: null })).status, 503);
  assert.equal((await trimite('nu e json', null, { antet: semnat('nu e json') })).status, 400);
  const d = await diagnoza();
  assert.equal(d.refuzuri.neconfigurat, t);
  assert.equal(d.refuzuri.eveniment, t);
});

test('după semnătură: fără Stripe, un produs din afara catalogului, fără cont; fiecare refuz scris, cu ultimul eveniment', async () => {
  assert.equal((await trimite(checkout('evt_d5'), null)).status, 503);
  assert.equal((await diagnoza()).refuzuri['fara-stripe'], t);
  const s = new StripeFals();
  s.abonamente.set('sub_1', sub({ produs: 'prod_strain' }));
  await trimite(checkout('evt_d6'), s, { acum: t + 1_000 });
  let d = await diagnoza();
  assert.equal(d.refuzuri['produs-necunoscut'], t + 1_000);
  assert.deepEqual(d.ultimul, { la: t + 1_000, fel: 'checkout.session.completed', rezultat: 'produs-necunoscut', live: false });
  // Un refuz după semnătură nu e rărit: al doilea, în același minut, se scrie.
  s.abonamente.set('sub_1', sub({ produs: 'prod_strain' }));
  await trimite(checkout('evt_d7'), s, { acum: t + 2_000 });
  assert.equal((await diagnoza()).refuzuri['produs-necunoscut'], t + 2_000);
  await db.doc('conturi/om').delete();
  s.abonamente.set('sub_1', sub());
  await trimite(checkout('evt_d8'), s, { acum: t + 3_000 });
  d = await diagnoza();
  assert.equal(d.refuzuri['fara-cont'], t + 3_000);
});
