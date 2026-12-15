import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { CATALOG_PORNIRE, type Catalog, type Reducere } from '../../shared/abonamente.ts';
import { ZI_MS } from '../../shared/conturi.ts';
import { COLECTIE_AUDIT } from '../src/audit.ts';
import { trateazaAbonamentele, type PortStripe } from '../src/abonamente/actiuni.ts';

/**
 * Reducerea pusă pe abonamentul unui cont (ADR 0400 §G 22, Q10 a; felia 29.A↑f-6) pe emulatorul Firestore, cu un Stripe
 * fals: doar `abonamente.administreaza` (și owner-ul) o pune; contul trebuie să aibă un abonament care încă există în
 * Stripe; reducerea trebuie să fie în catalog, pornită, dusă în Stripe, pe nivelul abonamentului și neexpirată; fără Stripe,
 * „indisponibil”; cuponul pleacă pe abonamentul din Stripe, cu o cheie nouă la fiecare cerere (seria contului); contul nu
 * se scrie (îl scrie webhook-ul), doar auditul, după Stripe; o cădere în Stripe nu lasă audit.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 11, 12, 11, 0));
const t = T0.getTime();

const reducere = (o: Partial<Reducere> & { readonly id: string }): Reducere => ({
  cod: o.id.toUpperCase().replace(/-/g, ''), fel: 'procent', valoare: 20, durata: { fel: 'luni', luni: 3 }, niveluri: [], pana: null,
  maxFolosiri: null, activa: true, stripeCupon: `cupon_${o.id}`, stripeCod: `promo_${o.id.replace(/-/g, '')}`, ...o,
});

const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 1,
  reduceri: [
    reducere({ id: 'atelier20' }),
    reducere({ id: 'doar-hobby', niveluri: ['hobby'] }),
    reducere({ id: 'oprita', activa: false }),
    reducere({ id: 'nedusa', stripeCupon: null, stripeCod: null }),
    reducere({ id: 'expirata', pana: t - ZI_MS }),
  ],
};

/** Un Stripe fals: ține fiecare cupon cerut, cu cheia lui; refuză o cheie refolosită cu altă cerere, ca Stripe. */
class StripeFals implements PortStripe {
  readonly cereri: { readonly abonament: string; readonly cupon: string | null; readonly cheie: string }[] = [];
  private readonly chei = new Map<string, string>();
  cade = false;
  async cuponAbonament(abonament: string, cupon: string | null, cheie: string) {
    if (this.cade) throw new Error('Stripe nu răspunde');
    const ce = `${abonament} ${cupon ?? '-'}`;
    const v = this.chei.get(cheie);
    if (v !== undefined && v !== ce) throw new Error(`cheie refolosită cu altă cerere: ${cheie}`);
    this.chei.set(cheie, ce);
    this.cereri.push({ abonament, cupon, cheie });
  }
  private nu(): never { throw new Error('nu se cheamă la reducerea unui cont'); }
  async produs() { return this.nu(); }
  async produsLaZi() { this.nu(); }
  async produsArhivat() { this.nu(); }
  async pret() { return this.nu(); }
  async pretArhivat() { this.nu(); }
  async reducere() { return this.nu(); }
  async codActiv() { this.nu(); }
}

const abonament = (o: Record<string, unknown> = {}) => ({
  nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: Timestamp.fromMillis(t - 3 * ZI_MS),
  perioadaPana: Timestamp.fromMillis(t + 27 * ZI_MS), anulatLaCapat: false, reducere: null, ...o,
});

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await db.doc('staff/own').set({ rol: 'owner' });
  await db.doc('roluri/AbonamenteAbonament1').set({ nume: 'Vânzări', permisiuni: ['abonamente.administreaza'] });
  await db.doc('roluri/ConturiAdministreaza').set({ nume: 'Conturi', permisiuni: ['conturi.administreaza'] });
  await db.doc('staff/ven').set({ rol: 'AbonamenteAbonament1' });
  await db.doc('staff/con').set({ rol: 'ConturiAdministreaza' });
  await db.doc('abonamente/catalog').set(CATALOG);
  await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', abonament: abonament(), stripe: { client: 'cus_om', abonament: 'sub_om' } });
});

const cere = (cine: string | null, cerere: unknown, s: StripeFals | null) => trateazaAbonamentele(db, cine, cerere, T0, s);
const cod = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
  } catch (e) {
    if (e instanceof HttpsError) return `${e.code}: ${e.message}`;
    throw e;
  }
  return 'ok';
};
const audit = async () => (await db.collection(COLECTIE_AUDIT).where('actiune', '==', 'abonamente.reducere-cont').get()).docs.map((d) => d.data());
const contul = async () => (await db.doc('conturi/om').get()).data() ?? {};

test('pusă de cine scrie catalogul: cuponul pe abonamentul din Stripe, auditul după; contul îl scrie webhook-ul, nu cererea', async () => {
  const s = new StripeFals();
  assert.deepEqual(await cere('ven', { actiune: 'reducere-cont', cont: 'om', reducere: 'atelier20' }, s), { ok: true, trimisa: true });
  assert.deepEqual(s.cereri.map((c) => [c.abonament, c.cupon]), [['sub_om', 'cupon_atelier20']]);
  const a = await audit();
  assert.equal(a.length, 1);
  assert.equal(a[0]?.['cine'], 'ven');
  assert.equal(a[0]?.['tinta'], 'conturi/om');
  assert.equal(a[0]?.['inainte'], null);
  assert.equal(a[0]?.['dupa'], 'atelier20');
  const c = await contul();
  assert.equal(c['abonament'].reducere, null, 'contul arată reducerea abia după evenimentul Stripe');
  assert.equal(c['stripe'].abonament, 'sub_om');
  // Owner-ul o poate face și el.
  assert.equal(await cod(cere('own', { actiune: 'reducere-cont', cont: 'om', reducere: 'atelier20' }, s)), 'ok');
});

test('scoasă (null): cuponul scos din Stripe; auditul spune ce ținea contul înainte', async () => {
  await db.doc('conturi/om').update({ 'abonament.reducere': 'atelier20' });
  const s = new StripeFals();
  assert.equal(await cod(cere('ven', { actiune: 'reducere-cont', cont: 'om', reducere: null }, s)), 'ok');
  assert.deepEqual(s.cereri.map((c) => [c.abonament, c.cupon]), [['sub_om', null]]);
  const a = await audit();
  assert.equal(a[0]?.['inainte'], 'atelier20');
  assert.equal(a[0]?.['dupa'], null);
});

test('pusă, scoasă și pusă din nou: fiecare cerere are cheia ei (nu primește răspunsul vechi al Stripe)', async () => {
  const s = new StripeFals();
  for (const r of ['atelier20', null, 'atelier20']) assert.equal(await cod(cere('ven', { actiune: 'reducere-cont', cont: 'om', reducere: r }, s)), 'ok');
  assert.equal(s.cereri.length, 3);
  assert.equal(new Set(s.cereri.map((c) => c.cheie)).size, 3);
  assert.equal((await contul())['stripe'].serieReducere, 3);
  // Seria e a contului: alt cont, aceeași reducere, altă cheie.
  await db.doc('conturi/alt').set({ abonament: abonament(), stripe: { client: 'cus_alt', abonament: 'sub_alt' } });
  await cere('ven', { actiune: 'reducere-cont', cont: 'alt', reducere: 'atelier20' }, s);
  assert.notEqual(s.cereri[3]?.cheie, s.cereri[0]?.cheie);
});

test('refuzurile, fără nimic în Stripe și fără audit: rolul, contul, abonamentul, reducerea, Stripe lipsă', async () => {
  const s = new StripeFals();
  const r = (cine: string | null, cerere: unknown, port: StripeFals | null = s) => cod(cere(cine, cerere, port));
  const pune = (reducere: string | null, cont = 'om') => ({ actiune: 'reducere-cont', cont, reducere });
  assert.match(await r(null, pune('atelier20')), /^unauthenticated/);
  assert.match(await r('con', pune('atelier20')), /^permission-denied/, 'conturi.administreaza nu ajunge');
  assert.match(await r('ven', pune('atelier20', 'nimeni')), /^not-found/);
  assert.match(await r('ven', { actiune: 'reducere-cont', cont: 'o/m', reducere: 'atelier20' }), /^invalid-argument/);
  assert.match(await r('ven', { actiune: 'reducere-cont', cont: 'om', reducere: 'ATELIER20' }), /^invalid-argument/);
  assert.match(await r('ven', { actiune: 'reducere-cont', cont: 'om' }), /^invalid-argument/, 'reducerea lipsă nu e „scoasă”');
  assert.equal(await r('ven', pune('necunoscuta')), 'failed-precondition: reducerea nu e în catalog');
  assert.equal(await r('ven', pune('oprita')), 'failed-precondition: reducerea e oprită');
  assert.equal(await r('ven', pune('nedusa')), 'failed-precondition: reducerea nu e încă în Stripe');
  assert.equal(await r('ven', pune('doar-hobby')), 'failed-precondition: reducerea nu merge pe nivelul abonamentului');
  assert.equal(await r('ven', pune('expirata')), 'failed-precondition: reducerea a expirat');
  assert.match(await r('ven', pune('atelier20'), null), /^unavailable/, 'fără Stripe pe instanță');
  for (const [cum, date] of [
    ['fără abonament', { abonament: null }],
    ['încheiat', { abonament: abonament({ stare: 'canceled' }) }],
    ['fără id Stripe', { stripe: { client: 'cus_om' } }],
  ] as const) {
    await db.doc('conturi/om').set({ email: 'om@exemplu.ro', plan: 'proba', ...{ abonament: abonament(), stripe: { client: 'cus_om', abonament: 'sub_om' } }, ...date });
    assert.equal(await r('ven', pune('atelier20')), 'failed-precondition: contul n-are un abonament în Stripe', cum);
  }
  assert.equal(s.cereri.length, 0);
  assert.equal((await audit()).length, 0);
});

test('o reducere pe nivelul abonamentului merge; plata întârziată (past_due) încă are abonament în Stripe', async () => {
  await db.doc('conturi/om').update({ 'abonament.nivel': 'hobby', 'abonament.stare': 'past_due' });
  const s = new StripeFals();
  assert.equal(await cod(cere('ven', { actiune: 'reducere-cont', cont: 'om', reducere: 'doar-hobby' }, s)), 'ok');
  assert.equal(s.cereri[0]?.cupon, 'cupon_doar-hobby');
});

test('Stripe cade: eroarea internă, jurnalul, fără audit; seria a crescut (cererea următoare are altă cheie)', async () => {
  const s = new StripeFals();
  s.cade = true;
  assert.match(await cod(cere('ven', { actiune: 'reducere-cont', cont: 'om', reducere: 'atelier20' }, s)), /^internal/);
  assert.equal((await audit()).length, 0);
  assert.equal((await db.collection('errorLogs').get()).size, 1);
  s.cade = false;
  assert.equal(await cod(cere('ven', { actiune: 'reducere-cont', cont: 'om', reducere: 'atelier20' }, s)), 'ok');
  assert.equal((await contul())['stripe'].serieReducere, 2);
});
