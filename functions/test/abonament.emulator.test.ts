import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import type { RaspunsCatalogCont, RaspunsPlata } from '../../shared/abonamentCont.ts';
import { ZI_MS } from '../../shared/conturi.ts';
import { trateazaAbonamentul, type CerereCheckout, type PortStripePlata } from '../src/abonamente/plata.ts';

/**
 * Callable-ul `abonament` (ADR 0400 §B 4, felia 29.A↑c) pe emulatorul Firestore, cu un Stripe fals: catalogul pentru panou
 * (doar nivelurile vizibile, fără id-urile Stripe); plata cu prețul ales de server din catalog (clientul trimite doar nivelul
 * și perioada), clientul Stripe făcut o dată și ținut în cont; un cont cu abonament e trimis în portal; adresele de
 * întoarcere doar ale aplicației; fără Stripe (cheia lipsă, sau pe live până la CAEN) plata e „indisponibilă”.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 11, 7, 12, 0));
const t = T0.getTime();

const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 1,
  niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
    ...n, stripeProdus: `prod_${n.id}`, vizibil: n.id !== 'atelier',
    preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}luna` }, an: { ...n.preturi.an, stripe: `price_${n.id}an` } },
  })),
};

class StripeFals implements PortStripePlata {
  readonly apeluri: string[] = [];
  readonly chei = new Map<string, string>();
  private n = 0;
  async client(uid: string, email: string, cheie: string) {
    const v = this.chei.get(cheie);
    if (v) return v;
    this.apeluri.push(`client ${uid} ${email}`);
    const id = `cus_${++this.n}`;
    this.chei.set(cheie, id);
    return id;
  }
  async checkout(c: CerereCheckout, cheie: string) {
    this.apeluri.push(`checkout ${c.client} ${c.pret} ${c.uid} ${c.succes} ${c.renuntare} ${cheie.length > 0}`);
    return `https://checkout.stripe.com/c/pay/cs_${++this.n}`;
  }
  async portal(client: string, intoarcere: string) {
    this.apeluri.push(`portal ${client} ${intoarcere}`);
    return `https://billing.stripe.com/p/session/bps_${++this.n}`;
  }
}

const TOKEN = { email: 'om@exemplu.ro', email_verified: true };
const cheama = (data: unknown, o: { uid?: string | null; token?: unknown; stripe?: PortStripePlata | null; origine?: string | undefined; instanta?: 'test' | 'live' | 'local' } = {}) =>
  trateazaAbonamentul(db, o.uid === undefined ? 'om' : o.uid, o.token === undefined ? TOKEN : o.token as never, data, {
    stripe: o.stripe === undefined ? new StripeFals() : o.stripe, origine: o.origine, instanta: o.instanta ?? 'test', acum: T0,
  });
const cod = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
    return 'fără eroare';
  } catch (e) {
    return e instanceof HttpsError ? e.code : `altceva: ${String(e)}`;
  }
};

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await db.doc('abonamente/catalog').set(CATALOG);
  await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', probaPana: Timestamp.fromMillis(t + 3 * ZI_MS) });
});

test('catalogul pentru panou: doar nivelurile vizibile, în ordine, fără id-urile Stripe; felul plății după instanță și Stripe', async () => {
  const r = await cheama({ actiune: 'catalog' }) as RaspunsCatalogCont;
  assert.deepEqual(r.niveluri.map((n) => n.id), ['hobby', 'pro']);
  assert.deepEqual(r.niveluri[1]?.preturi, { luna: 1999, an: 19900 });
  assert.equal(JSON.stringify(r).includes('price_'), false);
  assert.equal(JSON.stringify(r).includes('prod_'), false);
  assert.equal(r.plata, 'test');
  assert.equal((await cheama({ actiune: 'catalog' }, { instanta: 'live' }) as RaspunsCatalogCont).plata, 'live');
  assert.equal((await cheama({ actiune: 'catalog' }, { stripe: null }) as RaspunsCatalogCont).plata, 'indisponibila');
  await db.doc('abonamente/catalog').delete();
  assert.deepEqual(await cheama({ actiune: 'catalog' }), { ok: true, niveluri: [], plata: 'test' });
});

test('cine poate: fără om, cerere greșită, adresa neconfirmată, contul nedeschis: refuzat, fără nimic în Stripe', async () => {
  const s = new StripeFals();
  assert.equal(await cod(cheama({ actiune: 'catalog' }, { uid: null })), 'unauthenticated');
  for (const r of [null, { actiune: 'zboara' }, { actiune: 'plateste', nivel: 'pro' }, { actiune: 'plateste', nivel: 'pro', perioada: 'saptamana' }, { actiune: 'plateste', nivel: 'Pro!', perioada: 'an' }]) {
    assert.equal(await cod(cheama(r, { stripe: s })), 'invalid-argument', JSON.stringify(r));
  }
  assert.equal(await cod(cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'an' }, { stripe: s, token: { email: 'om@exemplu.ro', email_verified: false } })), 'failed-precondition');
  assert.equal(await cod(cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'an' }, { stripe: s, uid: 'nou' })), 'failed-precondition');
  assert.equal(await cod(cheama({ actiune: 'portal' }, { stripe: s })), 'failed-precondition', 'fără client Stripe, n-are ce gestiona');
  assert.deepEqual(s.apeluri, []);
});

test('plata: prețul din catalog (nu de la client), clientul Stripe făcut o dată și ținut în cont, adresele aplicației', async () => {
  const s = new StripeFals();
  const r = await cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'an', pret: 'price_hobbyluna', suma: 1 }, { stripe: s }) as RaspunsPlata;
  assert.equal(r.fel, 'checkout');
  assert.match(r.url, /^https:\/\/checkout\.stripe\.com\//);
  assert.deepEqual(s.apeluri, [
    'client om om@exemplu.ro',
    'checkout cus_1 price_proan om https://cncvectorstudio-test.firebaseapp.com/?abonament=platit https://cncvectorstudio-test.firebaseapp.com/?abonament=renuntat true',
  ]);
  assert.equal((await db.doc('conturi/om').get()).get('stripe.client'), 'cus_1');
  await cheama({ actiune: 'plateste', nivel: 'hobby', perioada: 'luna' }, { stripe: s });
  assert.equal(s.apeluri.filter((a) => a.startsWith('client')).length, 1, 'clientul e făcut o singură dată');
  assert.match(s.apeluri.at(-1)!, /^checkout cus_1 price_hobbyluna /);
});

test('două plăți deodată pe un cont fără client Stripe: un singur client (cheia contului), același în cont', async () => {
  const s = new StripeFals();
  const plata = { actiune: 'plateste', nivel: 'pro', perioada: 'luna' };
  await Promise.all([cheama(plata, { stripe: s }), cheama(plata, { stripe: s })]);
  assert.equal(s.apeluri.filter((a) => a.startsWith('client')).length, 1);
  assert.deepEqual(s.apeluri.filter((a) => a.startsWith('checkout')).map((a) => a.split(' ')[1]), ['cus_1', 'cus_1']);
  assert.equal((await db.doc('conturi/om').get()).get('stripe.client'), 'cus_1');
});

test('un nivel ascuns, necunoscut sau fără preț în Stripe nu se vinde; fără Stripe: plata indisponibilă', async () => {
  const s = new StripeFals();
  assert.equal(await cod(cheama({ actiune: 'plateste', nivel: 'atelier', perioada: 'luna' }, { stripe: s })), 'failed-precondition');
  assert.equal(await cod(cheama({ actiune: 'plateste', nivel: 'enterprise', perioada: 'luna' }, { stripe: s })), 'failed-precondition');
  // Un nivel nou, încă nedus în Stripe (fără produs și prețuri): nu se vinde, dar catalogul e bun.
  const nedus: Catalog = { ...CATALOG, niveluri: CATALOG.niveluri.map((n) => (n.id === 'pro' ? { ...n, stripeProdus: null, preturi: { luna: { suma: n.preturi.luna.suma, stripe: null }, an: { suma: n.preturi.an.suma, stripe: null } } } : n)) };
  await db.doc('abonamente/catalog').set(nedus);
  assert.equal(((await cheama({ actiune: 'catalog' })) as RaspunsCatalogCont).niveluri.length, 2, 'catalogul e bun');
  assert.equal(await cod(cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'an' }, { stripe: s })), 'failed-precondition');
  assert.equal((await cheama({ actiune: 'plateste', nivel: 'hobby', perioada: 'an' }, { stripe: s }) as RaspunsPlata).fel, 'checkout');
  assert.deepEqual(s.apeluri.filter((a) => a.includes('price_pro')), []);
  await db.doc('abonamente/catalog').set(CATALOG);
  assert.equal(await cod(cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'luna' }, { stripe: null })), 'unavailable');
  assert.equal(await cod(cheama({ actiune: 'portal' }, { stripe: null })), 'unavailable');
});

test('un cont cu un abonament care încă există în Stripe nu primește a doua plată: e trimis în portal', async () => {
  const s = new StripeFals();
  await db.doc('conturi/om').update({
    stripe: { client: 'cus_om', abonament: 'sub_1' },
    abonament: { nivel: 'hobby', perioada: 'luna', stare: 'past_due', perioadaDe: Timestamp.fromMillis(t - 10 * ZI_MS), perioadaPana: Timestamp.fromMillis(t + 20 * ZI_MS), anulatLaCapat: false },
  });
  const r = await cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'an' }, { stripe: s }) as RaspunsPlata;
  assert.equal(r.fel, 'portal');
  assert.deepEqual(s.apeluri, ['portal cus_om https://cncvectorstudio-test.firebaseapp.com/']);
  // Anulat: plătește din nou, cu clientul de dinainte.
  await db.doc('conturi/om').update({ 'abonament.stare': 'canceled' });
  assert.equal((await cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'an' }, { stripe: s }) as RaspunsPlata).fel, 'checkout');
  assert.match(s.apeluri.at(-1)!, /^checkout cus_om price_proan /);
  assert.equal((await cheama({ actiune: 'portal' }, { stripe: s }) as RaspunsPlata).fel, 'portal');
});

test('adresele de întoarcere: originea cererii doar dacă e a aplicației (canalele de test, local); altfel adresa principală', async () => {
  const s = new StripeFals();
  await db.doc('conturi/om').update({ stripe: { client: 'cus_om' } });
  const intoarcere = async (origine: string | undefined, instanta: 'test' | 'live' | 'local' = 'test') => {
    await cheama({ actiune: 'portal' }, { stripe: s, origine, instanta });
    return s.apeluri.at(-1)!.split(' ')[2];
  };
  assert.equal(await intoarcere('https://cncvectorstudio-test--abonamente-ab12cd34.web.app'), 'https://cncvectorstudio-test--abonamente-ab12cd34.web.app/');
  assert.equal(await intoarcere('https://cncvectorstudio-test.web.app'), 'https://cncvectorstudio-test.web.app/');
  assert.equal(await intoarcere('https://rau.example'), 'https://cncvectorstudio-test.firebaseapp.com/');
  assert.equal(await intoarcere('https://cncvectorstudio-test.web.app.rau.example'), 'https://cncvectorstudio-test.firebaseapp.com/');
  assert.equal(await intoarcere('https://cncvectorstudio-test--abonamente-ab12cd34.web.app/cale'), 'https://cncvectorstudio-test.firebaseapp.com/', 'o origine are doar schema și gazda');
  assert.equal(await intoarcere(undefined), 'https://cncvectorstudio-test.firebaseapp.com/');
  assert.equal(await intoarcere('https://cncvectorstudio.com', 'live'), 'https://cncvectorstudio.com/');
  assert.equal(await intoarcere('https://cncvectorstudio-test.web.app', 'live'), 'https://cncvectorstudio.com/', 'live nu întoarce pe test');
  assert.equal(await intoarcere('http://127.0.0.1:4173', 'local'), 'http://127.0.0.1:4173/');
});

/** Un token de cont nesemnat (ca în `personal.emulator.test.ts`): emulatorul de funcții nu verifică semnătura. */
const tokenNesemnat = (uid: string): string => {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const acum = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({
    iss: `https://securetoken.google.com/${PROIECT}`, aud: PROIECT, sub: uid, user_id: uid, iat: acum, exp: acum + 3600,
    auth_time: acum, email: 'om@exemplu.ro', email_verified: true, firebase: { sign_in_provider: 'google.com' },
  })}.`;
};

test('callable-ul pe emulatorul de funcții: 401 fără App Check; catalogul cu plata „indisponibilă” (fără cheia Stripe încă)', async () => {
  const cheamaHttp = (data: unknown, antete: Record<string, string>) => fetch(`http://127.0.0.1:5005/${PROIECT}/europe-central2/abonament`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...antete }, body: JSON.stringify({ data }),
  });
  assert.equal((await cheamaHttp({ actiune: 'catalog' }, { Authorization: `Bearer ${tokenNesemnat('om')}` })).status, 401);
  const r = await cheamaHttp({ actiune: 'catalog' }, { 'X-Firebase-AppCheck': 'proba', Authorization: `Bearer ${tokenNesemnat('om')}` });
  assert.equal(r.status, 200);
  const { result } = (await r.json()) as { result: RaspunsCatalogCont };
  assert.equal(result.plata, 'indisponibila');
  assert.deepEqual(result.niveluri.map((n) => n.id), ['hobby', 'pro']);
  const p = await cheamaHttp({ actiune: 'plateste', nivel: 'pro', perioada: 'an' }, { 'X-Firebase-AppCheck': 'proba', Authorization: `Bearer ${tokenNesemnat('om')}` });
  assert.equal(p.status, 503);
});
