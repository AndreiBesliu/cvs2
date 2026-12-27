import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import type { RaspunsCatalogCont, RaspunsPlata } from '../../shared/abonamentCont.ts';
import { ZI_MS } from '../../shared/conturi.ts';
import { trateazaAbonamentul, type CerereCheckout, type PortStripePlata, type SesiuneCheckout } from '../src/abonamente/plata.ts';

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
  /** Sesiunile Checkout, după cheia de idempotență (aceeași cheie, aceeași sesiune, ca la Stripe). */
  readonly sesiuni = new Map<string, SesiuneCheckout & { client: string; stare: 'open' | 'expired' | 'complete' }>();
  /** Abonamentele vii ale fiecărui client. */
  readonly vii = new Map<string, number>();
  private n = 0;
  async client(uid: string, email: string, cheie: string) {
    const v = this.chei.get(cheie);
    if (v) return v;
    this.apeluri.push(`client ${uid} ${email}`);
    const id = `cus_${++this.n}`;
    this.chei.set(cheie, id);
    return id;
  }
  /** Ținută închisă, prima cerere Checkout așteaptă aici (pe drum spre Stripe) până o deschide proba. */
  poarta: Promise<void> | null = null;
  laPoarta: () => void = () => {};
  async checkout(c: CerereCheckout, cheie: string) {
    if (this.poarta !== null) {
      const p = this.poarta;
      this.poarta = null;
      this.laPoarta();
      await p;
    }
    const v = this.sesiuni.get(cheie);
    if (v) return v;
    this.apeluri.push(`checkout ${c.client} ${c.pret} ${c.uid} ${c.succes} ${c.renuntare} ${cheie.length > 0}`);
    const id = `cs_${++this.n}`;
    const s = { id, url: `https://checkout.stripe.com/c/pay/${id}`, pret: c.pret, client: c.client, stare: 'open' as const };
    this.sesiuni.set(cheie, s);
    return s;
  }
  async portal(client: string, intoarcere: string) {
    this.apeluri.push(`portal ${client} ${intoarcere}`);
    return `https://billing.stripe.com/p/session/bps_${++this.n}`;
  }
  async abonamenteVii(client: string) {
    return this.vii.get(client) ?? 0;
  }
  /** Ținută închisă, prima citire a sesiunii deschise își ia răspunsul acum și îl întoarce abia când o deschide proba (o citire veche). */
  poartaSesiunii: Promise<void> | null = null;
  laPoartaSesiunii: () => void = () => {};
  citiriSesiune = 0;
  async sesiuneDeschisa(client: string) {
    this.citiriSesiune++;
    const r = [...this.sesiuni.values()].find((s) => s.client === client && s.stare === 'open') ?? null;
    if (this.poartaSesiunii !== null) {
      const p = this.poartaSesiunii;
      this.poartaSesiunii = null;
      this.laPoartaSesiunii();
      await p;
    }
    return r;
  }
  async expiraSesiunea(id: string) {
    this.apeluri.push(`expira ${id}`);
    for (const s of this.sesiuni.values()) if (s.id === id) s.stare = 'expired';
  }
  /** Omul plătește sesiunea: abonamentul e viu în Stripe, webhook-ul încă n-a scris nimic în cont. */
  plateste(url: string) {
    for (const s of this.sesiuni.values()) {
      if (s.url === url) {
        s.stare = 'complete';
        this.vii.set(s.client, (this.vii.get(s.client) ?? 0) + 1);
      }
    }
  }
  deschise() {
    return [...this.sesiuni.values()].filter((s) => s.stare === 'open').length;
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
  assert.deepEqual(await cheama({ actiune: 'catalog' }), { ok: true, niveluri: [], plata: 'test', abonament: null, portal: false });
});

test('catalogul spune și abonamentul contului (pentru panou: plata eșuată, reînnoirea, anularea) și dacă are portal', async () => {
  let r = await cheama({ actiune: 'catalog' }) as RaspunsCatalogCont;
  assert.equal(r.abonament, null, 'proba: niciun abonament');
  assert.equal(r.portal, false, 'fără client Stripe: niciun portal');
  await db.doc('conturi/om').update({
    stripe: { client: 'cus_om', abonament: 'sub_1' },
    abonament: { nivel: 'hobby', perioada: 'luna', stare: 'past_due', perioadaDe: Timestamp.fromMillis(t - 10 * ZI_MS), perioadaPana: Timestamp.fromMillis(t + 20 * ZI_MS), anulatLaCapat: true },
  });
  r = await cheama({ actiune: 'catalog' }) as RaspunsCatalogCont;
  assert.deepEqual(r.abonament, { nivel: 'hobby', perioada: 'luna', stare: 'past_due', perioadaDe: t - 10 * ZI_MS, perioadaPana: t + 20 * ZI_MS, anulatLaCapat: true });
  assert.equal(r.portal, true);
  assert.equal(JSON.stringify(r).includes('cus_'), false, 'clientul Stripe nu pleacă la om');
  assert.equal(JSON.stringify(r).includes('sub_'), false, 'nici abonamentul Stripe');
  // Fără Stripe, portalul nu se poate deschide: panoul nu-l oferă.
  assert.equal((await cheama({ actiune: 'catalog' }, { stripe: null }) as RaspunsCatalogCont).portal, false);
  // Un abonament de neînțeles în cont: nimic (nu o stare inventată).
  await db.doc('conturi/om').update({ 'abonament.perioada': 'saptamana' });
  assert.equal((await cheama({ actiune: 'catalog' }) as RaspunsCatalogCont).abonament, null);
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
  assert.match(s.apeluri.at(-2)!, /^expira cs_2$/, 'sesiunea pe alt preț e închisă');
  assert.match(s.apeluri.at(-1)!, /^checkout cus_1 price_hobbyluna /);
  assert.equal(s.deschise(), 1);
});

test('două plăți deodată pe un cont fără client Stripe: un singur client (cheia contului), același în cont', async () => {
  const s = new StripeFals();
  const plata = { actiune: 'plateste', nivel: 'pro', perioada: 'luna' };
  const [a, b] = await Promise.all([cheama(plata, { stripe: s }), cheama(plata, { stripe: s })]) as RaspunsPlata[];
  assert.equal(s.apeluri.filter((x) => x.startsWith('client')).length, 1);
  assert.equal(a!.url, b!.url, 'aceeași sesiune');
  assert.equal(s.deschise(), 1);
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

test('a doua plată nu se dă cât prima sesiune e deschisă: aceeași sesiune, oricât mai târziu; după plată, portalul', async () => {
  const s = new StripeFals();
  const plata = { actiune: 'plateste', nivel: 'pro', perioada: 'luna' };
  const a = await cheama(plata, { stripe: s }) as RaspunsPlata;
  // Al doilea tab, o oră mai târziu (cheia nu mai ține de minut).
  const b = await trateazaAbonamentul(db, 'om', TOKEN, plata, { stripe: s, origine: undefined, instanta: 'test', acum: new Date(t + 3600_000) }) as RaspunsPlata;
  assert.equal(b.fel, 'checkout');
  assert.equal(b.url, a.url);
  assert.equal(s.deschise(), 1);
  // Plătită; webhook-ul n-a scris încă în cont: tot portalul, nu a doua sesiune.
  s.plateste(a.url);
  const c = await cheama(plata, { stripe: s }) as RaspunsPlata;
  assert.equal(c.fel, 'portal');
  assert.equal(s.apeluri.filter((x) => x.startsWith('checkout')).length, 1);
});

test('o sesiune încheiată fără plată (expirată): următoarea cerere face una nouă, cu altă cheie', async () => {
  const s = new StripeFals();
  const plata = { actiune: 'plateste', nivel: 'pro', perioada: 'an' };
  const a = await cheama(plata, { stripe: s }) as RaspunsPlata;
  await s.expiraSesiunea(a.url.split('/').at(-1)!);
  const b = await cheama(plata, { stripe: s }) as RaspunsPlata;
  assert.notEqual(b.url, a.url);
  assert.equal(s.deschise(), 1);
});

test('două plăți deodată pe niveluri diferite: o singură sesiune deschisă; cealaltă e refuzată (aborted) sau o închide pe prima', async () => {
  for (let i = 0; i < 4; i++) {
    await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', probaPana: Timestamp.fromMillis(t + 3 * ZI_MS), stripe: { client: 'cus_om' } });
    const s = new StripeFals();
    const r = await Promise.allSettled([
      cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'luna' }, { stripe: s }),
      cheama({ actiune: 'plateste', nivel: 'hobby', perioada: 'an' }, { stripe: s }),
    ]);
    for (const x of r) if (x.status === 'rejected') assert.equal((x.reason as HttpsError).code, 'aborted');
    assert.ok(r.some((x) => x.status === 'fulfilled'));
    assert.equal(s.deschise(), 1, `runda ${i}`);
  }
});

test('cu prima sesiune încă pe drum spre Stripe: aceeași cerere, din alt tab mai târziu, primește aceeași sesiune; alta e refuzată', async () => {
  for (const [nivel, perioada, asteptat] of [['pro', 'luna', 'aceeasi'], ['hobby', 'an', 'aborted']] as const) {
    await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', probaPana: Timestamp.fromMillis(t + 3 * ZI_MS), stripe: { client: 'cus_om' } });
    const s = new StripeFals();
    let deschide = () => {};
    s.poarta = new Promise<void>((r) => { deschide = r; });
    const intrata = new Promise<void>((r) => { s.laPoarta = r; });
    const a = cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'luna' }, { stripe: s });
    await intrata;
    const b = trateazaAbonamentul(db, 'om', TOKEN, { actiune: 'plateste', nivel, perioada }, { stripe: s, origine: undefined, instanta: 'test', acum: new Date(t + 20_000) });
    const rb = await Promise.allSettled([b]);
    deschide();
    const ra = await a as RaspunsPlata;
    if (asteptat === 'aceeasi') assert.equal((rb[0] as PromiseFulfilledResult<RaspunsPlata>).value.url, ra.url);
    else assert.equal(((rb[0] as PromiseRejectedResult).reason as HttpsError).code, 'aborted');
    assert.equal(s.deschise(), 1, nivel);
  }
});

test('dublu clic: a doua cerere vede seria crescută, citește Stripe înaintea primei sesiuni și intră în tranzacție după ce aceea s-a întors: tot o singură sesiune deschisă', async () => {
  for (const [nivel, perioada] of [['pro', 'luna'], ['hobby', 'an']] as const) {
    await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', probaPana: Timestamp.fromMillis(t + 3 * ZI_MS), stripe: { client: 'cus_om' } });
    const s = new StripeFals();
    // A: seria 0 → 1, apoi ținută pe drum spre Stripe.
    let deschideA = () => {};
    s.poarta = new Promise<void>((r) => { deschideA = r; });
    const aLaPoarta = new Promise<void>((r) => { s.laPoarta = r; });
    const a = cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'luna' }, { stripe: s });
    await aLaPoarta;
    // B citește contul (seria 1) și Stripe (încă nicio sesiune), apoi rămâne ținut între citire și tranzacție.
    let deschideB = () => {};
    s.poartaSesiunii = new Promise<void>((r) => { deschideB = r; });
    const bLaPoarta = new Promise<void>((r) => { s.laPoartaSesiunii = r; });
    const b = trateazaAbonamentul(db, 'om', TOKEN, { actiune: 'plateste', nivel, perioada }, { stripe: s, origine: undefined, instanta: 'test', acum: new Date(t + 200) });
    await bLaPoarta;
    // A primește sesiunea și scrie seria întoarsă.
    deschideA();
    const ra = await a as RaspunsPlata;
    assert.equal((await db.doc('conturi/om').get()).get('stripe.sesiuneCheckoutSerie'), 1);
    deschideB();
    const rb = await b as RaspunsPlata;
    assert.equal(s.deschise(), 1, `${nivel}: o singură sesiune deschisă`);
    if (nivel === 'pro') assert.equal(rb.url, ra.url, 'același preț: aceeași sesiune');
    else assert.notEqual(rb.url, ra.url, 'alt preț: prima e închisă, a doua e cea deschisă');
  }
});

test('un abonament viu în Stripe, fără nicio sesiune de-a noastră (făcut în Stripe de mână): portalul, nicio sesiune nouă', async () => {
  await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', probaPana: Timestamp.fromMillis(t + 3 * ZI_MS), stripe: { client: 'cus_om' } });
  const s = new StripeFals();
  s.vii.set('cus_om', 1);
  const r = await cheama({ actiune: 'plateste', nivel: 'pro', perioada: 'luna' }, { stripe: s }) as RaspunsPlata;
  assert.equal(r.fel, 'portal');
  assert.equal(s.sesiuni.size, 0);
});

// Felia 3.Bw-4 (ADR 0156): refuzul poartă un cod în `details`, după care panoul alege textul, în limba omului.
test('refuzurile spun codul lor', async () => {
  const refuz = async (p: Promise<unknown>): Promise<unknown> => p.then(() => 'fără eroare', (e: unknown) => (e as HttpsError).details);
  const s = new StripeFals();
  const plata = { actiune: 'plateste', nivel: 'pro', perioada: 'an' } as const;
  assert.deepEqual(await refuz(cheama(plata, { stripe: s, token: { email: 'om@exemplu.ro', email_verified: false } })), { refuz: 'email-neconfirmat' });
  assert.deepEqual(await refuz(cheama(plata, { stripe: s, uid: 'nou' })), { refuz: 'cont-neconfirmat' });
  assert.deepEqual(await refuz(cheama({ actiune: 'portal' }, { stripe: s })), { refuz: 'fara-abonament' });
  assert.deepEqual(await refuz(cheama({ actiune: 'plateste', nivel: 'atelier', perioada: 'luna' }, { stripe: s })), { refuz: 'nivel-indisponibil' });
  assert.deepEqual(await refuz(cheama(plata, { stripe: null })), { refuz: 'plata-indisponibila' });
  await db.doc('conturi/om').set({ stripe: { client: 'cus_x' } }, { merge: true });
  assert.deepEqual(await refuz(cheama({ actiune: 'portal' }, { stripe: null })), { refuz: 'plata-indisponibila' });
});
