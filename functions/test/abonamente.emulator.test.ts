import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { CATALOG_PORNIRE, type Catalog, type Nivel, type Perioada, type Reducere } from '../../shared/abonamente.ts';
import type { RaspunsCatalog, RaspunsScrieCatalog } from '../../shared/abonamenteCatalog.ts';
import { ZI_MS } from '../../shared/conturi.ts';
import { COLECTIE_AUDIT } from '../src/audit.ts';
import { trateazaAbonamentele, type PortStripe } from '../src/abonamente/actiuni.ts';

/**
 * Catalogul abonamentelor (ADR 0400 §G, felia 29.A↑b-2) pe emulatorul Firestore, cu un Stripe fals: doar owner-ul și
 * `abonamente.administreaza` îl citesc și îl scriu; versiunea văzută; pașii din Stripe (produsele, prețurile noi cu cel
 * vechi arhivat, reducerile) cu chei de idempotență din versiune; catalogul, istoricul și auditul împreună; confirmarea cu
 * numărul abonaților; nivelul cu abonați nu se șterge; fără Stripe, catalogul se scrie fără id-uri.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 11, 6, 15, 0));
const t = T0.getTime();

class StripeFals implements PortStripe {
  readonly apeluri: string[] = [];
  readonly chei: string[] = [];
  private n = 0;
  cadeLa: string | null = null;
  private pas(ce: string, cheie: string): number {
    if (this.cadeLa !== null && ce.startsWith(this.cadeLa)) throw new Error('Stripe nu răspunde');
    this.apeluri.push(ce);
    this.chei.push(cheie);
    return ++this.n;
  }
  async produs(n: Nivel, cheie: string) { return `prod_${n.id}${this.pas(`produs ${n.id}`, cheie)}`; }
  async produsLaZi(produs: string, n: Nivel, cheie: string) { this.pas(`produs-la-zi ${produs} ${n.nume.ro}`, cheie); }
  async produsArhivat(produs: string, preturi: readonly string[], cheie: string) { this.pas(`arhivat ${produs} ${preturi.join(',')}`, cheie); }
  async pret(produs: string, nivel: string, perioada: Perioada, suma: number, vechi: string | null, cheie: string) {
    return `price_${nivel}${perioada}${this.pas(`pret ${produs} ${nivel}_${perioada} ${suma} ${vechi ?? '-'}`, cheie)}`;
  }
  async reducere(r: Reducere, produse: readonly string[], vechiCod: string | null, cheie: string) {
    const k = this.pas(`reducere ${r.cod} ${produse.join(',')} ${vechiCod ?? '-'}`, cheie);
    return { cupon: `cupon${k}`, cod: `promo_${k}` };
  }
  async codActiv(cod: string, activ: boolean, cheie: string) { this.pas(`cod ${cod} ${activ}`, cheie); }
}

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await db.doc('staff/own').set({ rol: 'owner' });
  await db.doc('roluri/AbonamenteAbonament1').set({ nume: 'Vânzări', permisiuni: ['abonamente.administreaza'] });
  await db.doc('roluri/ConturiConturiConturi').set({ nume: 'Conturi', permisiuni: ['conturi.administreaza'] });
  await db.doc('staff/ven').set({ rol: 'AbonamenteAbonament1' });
  await db.doc('staff/con').set({ rol: 'ConturiConturiConturi' });
});

const cod = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
    return 'fără eroare';
  } catch (e) {
    return e instanceof HttpsError ? e.code : `altceva: ${String(e)}`;
  }
};
const citeste = (uid: string) => trateazaAbonamentele(db, uid, { actiune: 'citeste' }, T0) as Promise<RaspunsCatalog>;
const scrie = (uid: string, catalog: Catalog, vazuta: number, stripe: PortStripe | null, confirmat = false) =>
  trateazaAbonamentele(db, uid, { actiune: 'scrie', catalog, vazuta, confirmat }, T0, stripe) as Promise<RaspunsScrieCatalog>;
const scris = (r: RaspunsScrieCatalog): Catalog => {
  assert.equal(r.ok, true);
  return (r as Extract<RaspunsScrieCatalog, { ok: true }>).catalog;
};
const cuNivel = (c: Catalog, id: string, f: (n: Nivel) => Nivel): Catalog => ({ ...c, niveluri: c.niveluri.map((n) => (n.id === id ? f(n) : n)) });
const abonat = (uid: string, nivel: string, stare = 'active') => db.doc(`conturi/${uid}`).set({
  plan: 'proba', probaPana: Timestamp.fromMillis(t - ZI_MS),
  abonament: { nivel, perioada: 'luna', stare, perioadaDe: Timestamp.fromMillis(t - ZI_MS), perioadaPana: Timestamp.fromMillis(t + 20 * ZI_MS), anulatLaCapat: false },
});

test('cine poate: fără om, fără permisiune, cerere greșită: refuzat, fără nicio scriere', async () => {
  assert.equal(await cod(trateazaAbonamentele(db, null, { actiune: 'citeste' }, T0)), 'unauthenticated');
  assert.equal(await cod(citeste('con')), 'permission-denied');
  assert.equal(await cod(scrie('con', CATALOG_PORNIRE, 0, null)), 'permission-denied');
  assert.equal(await cod(citeste('strain')), 'permission-denied');
  for (const r of [null, { actiune: 'zboara' }, { actiune: 'scrie', catalog: CATALOG_PORNIRE }, { actiune: 'scrie', catalog: CATALOG_PORNIRE, vazuta: -1 }]) {
    assert.equal(await cod(trateazaAbonamentele(db, 'own', r, T0)), 'invalid-argument', JSON.stringify(r));
  }
  assert.equal(await cod(scrie('own', { ...CATALOG_PORNIRE, niveluri: [{ ...CATALOG_PORNIRE.niveluri[0]!, id: 'X' }] }, 0, null)), 'invalid-argument');
  assert.equal((await db.doc('abonamente/catalog').get()).exists, false);
  assert.equal((await db.collection(COLECTIE_AUDIT).get()).size, 0);
  assert.deepEqual(await citeste('ven'), { ok: true, catalog: null, abonati: {}, stripe: 'fara-stripe' });
});

test('primul catalog, dus în Stripe: produsele, prețurile, id-urile în catalog, istoricul și auditul; cheile din versiune', async () => {
  const s = new StripeFals();
  const c = scris(await scrie('ven', CATALOG_PORNIRE, 0, s));
  assert.equal(c.versiune, 1);
  assert.deepEqual(s.apeluri.slice(0, 4), ['produs hobby', 'pret prod_hobby1 hobby_luna 999 -', 'pret prod_hobby1 hobby_an 9999 -', 'produs pro']);
  assert.equal(s.apeluri.length, 9);
  assert.deepEqual(s.chei, s.apeluri.map((_, i) => `cncvs2-catalog-1-${i}`));
  assert.equal(c.niveluri[0]?.stripeProdus, 'prod_hobby1');
  assert.equal(c.niveluri[2]?.preturi.an.stripe, 'price_atelieran9');
  assert.deepEqual((await db.doc('abonamente/catalog').get()).data(), c);
  assert.deepEqual((await db.doc('abonamente/catalog/istoric/1').get()).get('catalog'), c);
  const a = (await db.collection(COLECTIE_AUDIT).get()).docs.map((d) => d.data());
  assert.deepEqual(a.map((x) => [x['actiune'], x['cine'], x['inainte']]), [['abonamente.catalog', 'ven', null]]);
  // Același catalog din nou: nimic de făcut, nicio versiune nouă.
  const s2 = new StripeFals();
  const r2 = await scrie('own', c, 1, s2);
  assert.equal(r2.ok && r2.schimbat, false);
  assert.deepEqual(s2.apeluri, []);
});

test('versiunea văzută: alta decât cea din bază dă `aborted`, fără Stripe și fără scriere', async () => {
  scris(await scrie('own', CATALOG_PORNIRE, 0, new StripeFals()));
  const s = new StripeFals();
  assert.equal(await cod(scrie('own', CATALOG_PORNIRE, 0, s)), 'aborted');
  assert.deepEqual(s.apeluri, []);
  assert.equal((await db.collection('abonamente/catalog/istoric').get()).size, 1);
});

test('un preț schimbat: un preț nou, cu cel vechi de arhivat; abonații rămân pe cel vechi (Q8 a)', async () => {
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, new StripeFals()));
  await abonat('ana', 'pro');
  const s = new StripeFals();
  const c2 = scris(await scrie('own', cuNivel(c1, 'pro', (n) => ({ ...n, preturi: { ...n.preturi, an: { suma: 17900, stripe: null } } })), 1, s));
  assert.deepEqual(s.apeluri, ['pret prod_pro4 pro_an 17900 price_proan6']);
  assert.equal(c2.niveluri[1]?.preturi.an.stripe, 'price_proan1');
  assert.equal(c2.versiune, 2);
  assert.equal((await db.doc('conturi/ana').get()).get('abonament.nivel'), 'pro');
});

test('capabilitățile unui nivel cu abonați: întâi confirmarea, cu numărul lor; apoi revizia crește', async () => {
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, new StripeFals()));
  await abonat('ana', 'pro');
  await abonat('bob', 'pro');
  await abonat('cip', 'pro', 'canceled');
  const cerut = cuNivel(c1, 'pro', (n) => ({ ...n, capabilitati: n.capabilitati.filter((x) => x !== '3d') }));
  const r = await scrie('own', cerut, 1, new StripeFals());
  assert.deepEqual(r, { ok: false, confirmari: [{ nivel: 'pro', abonati: 2, adaugate: [], scoase: ['3d'] }] });
  assert.equal((await db.collection('abonamente/catalog/istoric').get()).size, 1);
  assert.deepEqual((await citeste('own')).abonati, { hobby: 0, pro: 2, atelier: 0 });
  const c2 = scris(await scrie('own', cerut, 1, new StripeFals(), true));
  assert.equal(c2.niveluri[1]?.revizie, 1);
});

test('un nivel cu abonați nu se șterge (se ascunde); fără abonați, produsul se arhivează', async () => {
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, new StripeFals()));
  await abonat('ana', 'hobby');
  const fara = { ...c1, niveluri: c1.niveluri.filter((n) => n.id !== 'hobby') };
  assert.equal(await cod(scrie('own', fara, 1, new StripeFals())), 'invalid-argument');
  await db.doc('conturi/ana').delete();
  const s = new StripeFals();
  scris(await scrie('own', fara, 1, s));
  assert.deepEqual(s.apeluri, ['arhivat prod_hobby1 price_hobbyluna2,price_hobbyan3']);
});

test('reducerile: cuponul și codul pe produsele nivelurilor; oprirea codului', async () => {
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, new StripeFals()));
  const red: Reducere = {
    id: 'r1', cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'luni', luni: 3 }, niveluri: ['atelier'], pana: null,
    maxFolosiri: 50, activa: true, stripeCupon: null, stripeCod: null,
  };
  const s = new StripeFals();
  const c2 = scris(await scrie('own', { ...c1, reduceri: [red] }, 1, s));
  assert.deepEqual(s.apeluri, ['reducere ATELIER20 prod_atelier7 -']);
  assert.equal(c2.reduceri[0]?.stripeCod, 'promo_1');
  const s3 = new StripeFals();
  scris(await scrie('own', { ...c2, reduceri: [{ ...c2.reduceri[0]!, activa: false }] }, 2, s3));
  assert.deepEqual(s3.apeluri, ['cod promo_1 false']);
});

test('Stripe cade la jumătate: nimic scris; reluarea folosește aceleași chei de idempotență', async () => {
  const s = new StripeFals();
  s.cadeLa = 'produs pro';
  assert.equal(await cod(scrie('own', CATALOG_PORNIRE, 0, s)), 'internal');
  assert.equal((await db.doc('abonamente/catalog').get()).exists, false);
  const s2 = new StripeFals();
  scris(await scrie('own', CATALOG_PORNIRE, 0, s2));
  assert.deepEqual(s2.chei.slice(0, 3), s.chei);
});

test('fără Stripe (fără cheie, sau pe live până la CAEN): catalogul se scrie fără id-uri; același catalog nu face o versiune nouă', async () => {
  const c = scris(await scrie('own', CATALOG_PORNIRE, 0, null));
  assert.equal(c.niveluri[0]?.stripeProdus, null);
  const r = await scrie('own', c, 1, null);
  assert.equal(r.ok && r.schimbat, false);
  assert.equal((await citeste('own')).stripe, 'fara-stripe');
});

/** Un token de cont nesemnat (ca în `personal.emulator.test.ts`): emulatorul de funcții nu verifică semnătura. */
const tokenNesemnat = (uid: string): string => {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const acum = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({
    iss: `https://securetoken.google.com/${PROIECT}`, aud: PROIECT, sub: uid, user_id: uid, iat: acum, exp: acum + 3600,
    auth_time: acum, firebase: { sign_in_provider: 'google.com' },
  })}.`;
};
const cheama = (data: unknown, antete: Record<string, string>) => fetch(`http://127.0.0.1:5005/${PROIECT}/europe-central2/administreazaAbonamentele`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...antete }, body: JSON.stringify({ data }),
});

test('callable-ul pe emulatorul de funcții: 401 fără App Check, 403 fără permisiune, 200 cu ea; fără Stripe încă', async () => {
  const cerere = { actiune: 'scrie', catalog: CATALOG_PORNIRE, vazuta: 0 };
  assert.equal((await cheama(cerere, { Authorization: `Bearer ${tokenNesemnat('own')}` })).status, 401);
  assert.equal((await cheama(cerere, { 'X-Firebase-AppCheck': 'proba', Authorization: `Bearer ${tokenNesemnat('con')}` })).status, 403);
  const r = await cheama(cerere, { 'X-Firebase-AppCheck': 'proba', Authorization: `Bearer ${tokenNesemnat('ven')}` });
  assert.equal(r.status, 200);
  const { result } = (await r.json()) as { result: RaspunsScrieCatalog };
  assert.equal(result.ok && result.stripe, 'fara-stripe');
  assert.equal(scris(result).versiune, 1);
});
