import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import type { RaspunsCatalog, RaspunsScrieCatalog } from '../../shared/abonamenteCatalog.ts';
import { COLECTIE_OBIECTE_STRIPE } from '../../shared/abonamenteDiferente.ts';
import { COLECTIE_AUDIT } from '../src/audit.ts';
import { trateazaAbonamentele, type PortStripe } from '../src/abonamente/actiuni.ts';
import { COLECTIE_EVENIMENTE, trateazaWebhook } from '../src/abonamente/webhook.ts';

/**
 * „Diferit de catalog” (ADR 0400 §G 23, felia 29.A↑f-7) pe emulatorul Firestore: webhook-ul ține copia produselor, prețurilor
 * și cupoanelor din evenimentele semnate (fără conturi, fără să citească Stripe); o copie mai veche nu calcă peste una mai
 * nouă; citirea catalogului dă diferențele de acum; „Lasă” ascunde rândul (cu auditul, doar cu `abonamente.administreaza`),
 * iar o schimbare nouă a obiectului îl arată din nou.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 11, 12, 13, 0));
const t = T0.getTime();
const S = Math.floor(t / 1000);
const SECRET = 'whsec_proba_diferente';

const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 1,
  niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
    ...n, stripeProdus: `prod_${n.id}`,
    preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}luna` }, an: { ...n.preturi.an, stripe: `price_${n.id}an` } },
  })),
};

const semnat = (corp: string): string => `t=${S},v1=${createHmac('sha256', SECRET).update(`${S}.${corp}`).digest('hex')}`;
const trimite = (id: string, type: string, object: Record<string, unknown>, creat = S) => {
  const corp = JSON.stringify({ id, type, created: creat, data: { object } });
  return trateazaWebhook(db, { corp: Buffer.from(corp), antet: semnat(corp) }, { secret: SECRET, stripe: null, acum: T0 });
};
const pretMana = (o: Record<string, unknown> = {}) => ({
  id: 'price_mana', object: 'price', active: true, product: 'prod_pro', unit_amount: 2490, currency: 'eur', recurring: { interval: 'month' }, metadata: {}, ...o,
});

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await db.doc('abonamente/catalog').set(CATALOG);
  await db.doc('staff/own').set({ rol: 'owner' });
  await db.doc('roluri/ConturiAdministreaza').set({ nume: 'Conturi', permisiuni: ['conturi.administreaza'] });
  await db.doc('staff/con').set({ rol: 'ConturiAdministreaza' });
});

const citeste = async () => (await trateazaAbonamentele(db, 'own', { actiune: 'citeste' }, T0)) as RaspunsCatalog;
const copia = async (id: string) => (await db.collection(COLECTIE_OBIECTE_STRIPE).doc(id).get()).data();

test('webhook-ul ține copia unui preț, fără Stripe și fără conturi; citirea dă diferența', async () => {
  const r = await trimite('evt_p1', 'price.created', pretMana());
  assert.equal(r.status, 200);
  assert.match(r.corp, /"obiect"/);
  assert.deepEqual(await copia('price_mana'), {
    id: 'price_mana', fel: 'pret', activ: true, sters: false, alNostru: false, produs: 'prod_pro', suma: 2490, moneda: 'eur', interval: 'luna',
    la: S * 1000, lasat: false,
  });
  assert.equal((await db.collection(COLECTIE_EVENIMENTE).doc('evt_p1').get()).get('rezultat'), 'obiect');
  assert.equal((await db.collection('conturi').get()).size, 0);
  assert.deepEqual((await citeste()).diferente, [{ fel: 'pret-strain', id: 'price_mana', nivel: 'pro', suma: 2490, moneda: 'eur', interval: 'luna' }]);
});

test('ordinea: o copie mai veche nu calcă peste una mai nouă; ștergerea; produsul și cuponul', async () => {
  await trimite('evt_p2', 'price.updated', pretMana({ active: false }), S + 10);
  await trimite('evt_p1', 'price.created', pretMana(), S);
  assert.equal((await copia('price_mana'))?.['activ'], false, 'evenimentul mai vechi, venit după, nu-l reactivează');
  assert.deepEqual((await citeste()).diferente, []);
  await trimite('evt_pr', 'product.updated', { id: 'prod_atelier', object: 'product', active: false });
  await trimite('evt_c1', 'coupon.created', { id: 'VARA', object: 'coupon', valid: true, percent_off: 15 });
  await trimite('evt_d1', 'price.deleted', { id: 'price_hobbyan', object: 'price', active: true, product: 'prod_hobby' });
  const d = (await citeste()).diferente.map((x) => [x.fel, x.id]).sort();
  assert.deepEqual(d, [['cupon-strain', 'VARA'], ['pret-oprit', 'price_hobbyan'], ['produs-oprit', 'prod_atelier']]);
  assert.equal((await copia('price_hobbyan'))?.['sters'], true);
});

test('un obiect făcut de server (metadata.cncvs2) nu e străin; un eveniment cu obiectul stricat e ignorat, fără copie', async () => {
  await trimite('evt_n', 'price.created', pretMana({ id: 'price_nou', metadata: { cncvs2: 'catalog' } }));
  assert.deepEqual((await citeste()).diferente, []);
  const r = await trimite('evt_rau', 'price.created', { object: 'price' });
  assert.match(r.corp, /"ignorat"/);
  assert.equal((await db.collection(COLECTIE_OBIECTE_STRIPE).get()).size, 1);
});

test('„Lasă”: doar cu permisiunea; rândul dispare, cu auditul; o schimbare nouă a obiectului îl arată din nou', async () => {
  await trimite('evt_p1', 'price.created', pretMana());
  const cod = async (cine: string, id: string) => {
    try {
      return await trateazaAbonamentele(db, cine, { actiune: 'lasa-diferenta', id }, T0);
    } catch (e) {
      if (e instanceof HttpsError) return e.code;
      throw e;
    }
  };
  assert.equal(await cod('con', 'price_mana'), 'permission-denied');
  assert.equal(await cod('own', 'p/x'), 'invalid-argument');
  assert.deepEqual(await cod('own', 'price_nimic'), { ok: true, lasat: false });
  assert.deepEqual(await cod('own', 'price_mana'), { ok: true, lasat: true });
  assert.deepEqual((await citeste()).diferente, []);
  const a = (await db.collection(COLECTIE_AUDIT).where('actiune', '==', 'abonamente.lasa-diferenta').get()).docs.map((d) => d.data());
  assert.equal(a.length, 1);
  assert.equal(a[0]?.['tinta'], 'stripeObiecte/price_mana');
  assert.equal(a[0]?.['cine'], 'own');
  await trimite('evt_p2', 'price.updated', pretMana({ unit_amount: 2990 }), S + 5);
  assert.deepEqual((await citeste()).diferente.map((x) => x.id), ['price_mana']);
});

/* ── „Ia-l în catalog” (felia 29.A↑f-8) ──────────────────────────────────────────────────────────────────────────── */

/** Un Stripe fals: ține prețurile arhivate; orice altă cerere e o greșeală (prețul luat nu se face din nou). */
class StripeFals implements PortStripe {
  readonly arhivate: string[] = [];
  async pretArhivat(pret: string) { this.arhivate.push(pret); }
  private nu(): never { throw new Error('nu se cheamă la „Ia-l în catalog”'); }
  async cuponAbonament() { this.nu(); }
  async produs() { return this.nu(); }
  async produsLaZi() { this.nu(); }
  async produsArhivat() { this.nu(); }
  async pret() { return this.nu(); }
  async reducere() { return this.nu(); }
  async codActiv() { this.nu(); }
}

const ia = async (cine: string, cerere: Record<string, unknown>, s: StripeFals | null) => {
  try {
    return await trateazaAbonamentele(db, cine, { actiune: 'ia-diferenta', ...cerere }, T0, s);
  } catch (e) {
    if (e instanceof HttpsError) return e.code;
    throw e;
  }
};

test('„Ia-l în catalog”: prețul străin devine prețul nivelului (versiune nouă, istoric, audit), cel vechi se arhivează', async () => {
  await trimite('evt_p1', 'price.created', pretMana());
  const s = new StripeFals();
  const r = (await ia('own', { id: 'price_mana', vazuta: 1 }, s)) as RaspunsScrieCatalog;
  assert.ok(r.ok && r.schimbat);
  assert.equal(r.ok && r.catalog.versiune, 2);
  assert.equal(r.ok && r.stripe, 'sincronizat');
  assert.deepEqual(s.arhivate, ['price_proluna']);
  const k = (await db.doc('abonamente/catalog').get()).data() as Catalog;
  assert.deepEqual(k.niveluri.find((n) => n.id === 'pro')?.preturi.luna, { suma: 2490, stripe: 'price_mana' });
  assert.deepEqual(k.niveluri.find((n) => n.id === 'pro')?.preturi.an, CATALOG.niveluri.find((n) => n.id === 'pro')?.preturi.an);
  assert.deepEqual((await citeste()).diferente, [], 'prețul luat nu mai e o diferență');
  assert.ok((await db.doc('abonamente/catalog/istoric/2').get()).exists);
  const a = (await db.collection(COLECTIE_AUDIT).where('actiune', '==', 'abonamente.catalog').get()).docs.map((d) => d.data());
  assert.equal(a.length, 1);
  assert.equal(a[0]?.['cine'], 'own');
  assert.equal(a[0]?.['dupa']?.['preluat'], 'price_mana');
  assert.equal((await copia('price_mana'))?.['lasat'], false, 'copia rămâne cum era');
});

test('„Ia-l în catalog” fără Stripe: catalogul ține prețul luat, iar arhivarea celui vechi rămâne de reluat', async () => {
  await trimite('evt_p1', 'price.created', pretMana({ unit_amount: 24_900, recurring: { interval: 'year' } }));
  const r = (await ia('own', { id: 'price_mana', vazuta: 1 }, null)) as RaspunsScrieCatalog;
  assert.ok(r.ok);
  assert.equal(r.ok && r.stripe, 'de-reluat');
  const k = (await db.doc('abonamente/catalog').get()).data() as Catalog;
  assert.deepEqual(k.niveluri.find((n) => n.id === 'pro')?.preturi.an, { suma: 24_900, stripe: 'price_mana' });
  assert.deepEqual((await db.doc('abonamente/sincronizare').get()).get('ramasi'), [{ fel: 'pret-arhivat', pret: 'price_proan' }]);
  // Salvarea următoare, cu Stripe, duce arhivarea la capăt, fără un preț nou.
  const s = new StripeFals();
  const k2 = (await db.doc('abonamente/catalog').get()).data() as Catalog;
  const r2 = (await trateazaAbonamentele(db, 'own', { actiune: 'scrie', catalog: k2, vazuta: 2 }, T0, s)) as RaspunsScrieCatalog;
  assert.ok(r2.ok);
  assert.deepEqual(s.arhivate, ['price_proan']);
  assert.equal(r2.ok && r2.stripe, 'sincronizat');
});

test('„Ia-l în catalog” refuzat: fără permisiune, pe o versiune veche, alt fel, altă monedă, alt interval, lăsat, lipsă', async () => {
  await trimite('evt_p1', 'price.created', pretMana());
  await trimite('evt_usd', 'price.created', pretMana({ id: 'price_usd', currency: 'usd' }));
  await trimite('evt_sapt', 'price.created', pretMana({ id: 'price_sapt', recurring: { interval: 'week' } }));
  await trimite('evt_las', 'price.created', pretMana({ id: 'price_las' }));
  await trimite('evt_c', 'coupon.created', { id: 'VARA', object: 'coupon', valid: true });
  await trateazaAbonamentele(db, 'own', { actiune: 'lasa-diferenta', id: 'price_las' }, T0);
  const s = new StripeFals();
  assert.equal(await ia('con', { id: 'price_mana', vazuta: 1 }, s), 'permission-denied');
  assert.equal(await ia('own', { id: 'price_mana', vazuta: 0 }, s), 'aborted');
  assert.equal(await ia('own', { id: 'price_mana' }, s), 'invalid-argument');
  for (const id of ['price_usd', 'price_sapt', 'price_las', 'VARA', 'price_nimic', 'price_proluna']) {
    assert.equal(await ia('own', { id, vazuta: 1 }, s), 'failed-precondition', id);
  }
  assert.deepEqual(s.arhivate, []);
  assert.equal(((await db.doc('abonamente/catalog').get()).data() as Catalog).versiune, 1, 'catalogul nu s-a schimbat');
  assert.equal((await db.collection(COLECTIE_AUDIT).where('actiune', '==', 'abonamente.catalog').get()).size, 0);
});
