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
 * vechi arhivat, reducerile) cu chei de idempotență din conținutul pasului; catalogul, istoricul și auditul împreună;
 * confirmarea cu numărul abonaților (orice abonament care încă există în Stripe); nivelul cu abonați nu se șterge; o cădere
 * la jumătate lasă catalogul „de reluat”, cu ce s-a făcut, iar salvarea următoare reia fără obiecte rămase fără catalog;
 * fără Stripe, pașii se țin la fel.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 11, 6, 15, 0));
const t = T0.getTime();

/**
 * Un Stripe fals, cu idempotența lui: aceeași cheie cu aceeași cerere dă același obiect (fără unul nou), aceeași cheie cu
 * altă cerere e refuzată, ca la Stripe. `obiecte` numără ce s-a făcut de fapt, deci și ce ar rămâne fără catalog.
 */
class StripeFals implements PortStripe {
  readonly apeluri: string[] = [];
  readonly chei: string[] = [];
  readonly facute = new Map<string, { readonly ce: string; readonly k: number }>();
  obiecte = 0;
  private n = 0;
  cadeLa: string | null = null;
  /** Stripe face obiectul, dar răspunsul se pierde pe drum. */
  pierdeRaspunsulLa: string | null = null;
  /** Stripe face obiectul, apoi stă (o funcție lentă sau oprită) până se deschide poarta. */
  stai: { readonly la: string; readonly poarta: Promise<void> } | null = null;
  private async pasLent(ce: string, cheie: string): Promise<number> {
    const k = this.pas(ce, cheie);
    if (this.stai !== null && ce.startsWith(this.stai.la)) await this.stai.poarta;
    return k;
  }
  private pas(ce: string, cheie: string): number {
    if (this.cadeLa !== null && ce.startsWith(this.cadeLa)) throw new Error('Stripe nu răspunde');
    const v = this.facute.get(cheie);
    if (v) {
      if (v.ce !== ce) throw new Error(`cheie refolosită cu altă cerere: ${cheie}`);
      return v.k;
    }
    this.apeluri.push(ce);
    this.chei.push(cheie);
    const k = ++this.n;
    if (/^(produs |pret |reducere )/.test(ce)) this.obiecte++;
    this.facute.set(cheie, { ce, k });
    if (this.pierdeRaspunsulLa !== null && ce.startsWith(this.pierdeRaspunsulLa)) throw new Error('răspunsul s-a pierdut');
    return k;
  }
  async produs(n: Nivel, cheie: string) { return `prod_${n.id}${this.pas(`produs ${n.id}`, cheie)}`; }
  async produsLaZi(produs: string, n: Nivel, cheie: string) { this.pas(`produs-la-zi ${produs} ${n.nume.ro}`, cheie); }
  async produsArhivat(produs: string, preturi: readonly string[], cheie: string) { this.pas(`arhivat ${produs} ${preturi.join(',')}`, cheie); }
  async pret(produs: string, nivel: string, perioada: Perioada, suma: number, vechi: string | null, cheie: string) {
    return `price_${nivel}${perioada}${await this.pasLent(`pret ${produs} ${nivel}_${perioada} ${suma} ${vechi ?? '-'}`, cheie)}`;
  }
  async pretArhivat(pret: string, cheie: string) { this.pas(`pret-arhivat ${pret}`, cheie); }
  async reducere(r: Reducere, produse: readonly string[], vechiCod: string | null, cheie: string) {
    const k = this.pas(`reducere ${r.cod} ${produse.join(',')} ${vechiCod ?? '-'}`, cheie);
    return { cupon: `cupon${k}`, cod: `promo_${k}` };
  }
  async codActiv(cod: string, activ: boolean, cheie: string) { this.pas(`cod ${cod} ${activ}`, cheie); }
  async cuponAbonament(abonament: string, cupon: string | null, cheie: string) { this.pas(`cupon-abonament ${abonament} ${cupon ?? '-'}`, cheie); }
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
const scrieLa = (acum: Date, uid: string, catalog: Catalog, vazuta: number, stripe: PortStripe | null) =>
  trateazaAbonamentele(db, uid, { actiune: 'scrie', catalog, vazuta, confirmat: false }, acum, stripe) as Promise<RaspunsScrieCatalog>;
const scris = (r: RaspunsScrieCatalog): Catalog => {
  assert.equal(r.ok, true);
  return (r as Extract<RaspunsScrieCatalog, { ok: true }>).catalog;
};
const cuNivel = (c: Catalog, id: string, f: (n: Nivel) => Nivel): Catalog => ({ ...c, niveluri: c.niveluri.map((n) => (n.id === id ? f(n) : n)) });
const abonat = (uid: string, nivel: string, stare = 'active', deLa = t - ZI_MS) => db.doc(`conturi/${uid}`).set({
  plan: 'proba', probaPana: Timestamp.fromMillis(t - ZI_MS),
  abonament: { nivel, perioada: 'luna', stare, perioadaDe: Timestamp.fromMillis(deLa), perioadaPana: Timestamp.fromMillis(deLa + 30 * ZI_MS), anulatLaCapat: false },
});
const RE_CHEIE = /^cncvs2-[0-9a-f]{40}$/;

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
  assert.deepEqual(await citeste('ven'), { ok: true, catalog: null, abonati: {}, stripe: 'fara-stripe', istoric: [], diferente: [] });
});

test('primul catalog, dus în Stripe: produsele, prețurile, id-urile în catalog, istoricul și auditul; cheile din conținut', async () => {
  const s = new StripeFals();
  const c = scris(await scrie('ven', CATALOG_PORNIRE, 0, s));
  assert.equal(c.versiune, 1);
  assert.deepEqual(s.apeluri.slice(0, 4), ['produs hobby', 'pret prod_hobby1 hobby_luna 999 -', 'pret prod_hobby1 hobby_an 9999 -', 'produs pro']);
  assert.equal(s.apeluri.length, 9);
  assert.ok(s.chei.every((k) => RE_CHEIE.test(k)));
  assert.equal(new Set(s.chei).size, 9);
  assert.equal((await citeste('own')).stripe, 'sincronizat');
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

test('o abonată cu plata eșuată după grație (Stripe încă reîncearcă) e numărată: nivelul ei nu se șterge, iar schimbarea îi cere confirmarea', async () => {
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, new StripeFals()));
  await abonat('ana', 'hobby', 'past_due', t - 3 * ZI_MS);
  await abonat('ion', 'pro', 'unpaid', t - 40 * ZI_MS);
  await abonat('cip', 'pro', 'incomplete_expired');
  assert.deepEqual((await citeste('own')).abonati, { hobby: 1, pro: 1, atelier: 0 });
  const fara = { ...c1, niveluri: c1.niveluri.filter((n) => n.id !== 'hobby') };
  assert.equal(await cod(scrie('own', fara, 1, new StripeFals())), 'invalid-argument');
  const r = await scrie('own', cuNivel(c1, 'hobby', (n) => ({ ...n, capabilitati: n.capabilitati.filter((x) => x !== 'masina') })), 1, new StripeFals());
  assert.deepEqual(r, { ok: false, confirmari: [{ nivel: 'hobby', abonati: 1, adaugate: [], scoase: ['masina'] }] });
  assert.equal((await db.doc('abonamente/catalog').get()).get('versiune'), 1);
});

test('Stripe cade la jumătate: catalogul se scrie „de reluat”, cu ce s-a făcut; o salvare schimbată reia fără ciocniri și fără obiecte rămase', async () => {
  const s = new StripeFals();
  s.cadeLa = 'produs pro';
  const r1 = await scrie('own', CATALOG_PORNIRE, 0, s);
  const c1 = scris(r1);
  assert.equal(r1.ok && r1.stripe, 'de-reluat');
  assert.equal(r1.ok && typeof r1.eroare, 'string');
  assert.equal(c1.niveluri[0]?.stripeProdus, 'prod_hobby1');
  assert.equal(c1.niveluri[0]?.preturi.an.stripe, 'price_hobbyan3');
  assert.equal(c1.niveluri[1]?.stripeProdus, null);
  const citit = await citeste('own');
  assert.equal(citit.stripe, 'de-reluat');
  assert.equal(typeof citit.eroare, 'string');
  assert.equal((await db.collection('errorLogs').get()).size, 1, 'căderea, în jurnalul erorilor');
  // Adminul schimbă prețul lui Pro și salvează din nou, pe versiunea scrisă la cădere.
  s.cadeLa = null;
  const cerut = cuNivel(c1, 'pro', (n) => ({ ...n, preturi: { ...n.preturi, luna: { suma: 2499, stripe: null } } }));
  const r2 = await scrie('own', cerut, 1, s);
  const c2 = scris(r2);
  assert.equal(r2.ok && r2.stripe, 'sincronizat');
  assert.equal(r2.ok && 'eroare' in r2, false);
  assert.equal(s.apeluri.filter((a) => a === 'produs hobby').length, 1, 'hobby nu se face de două ori');
  assert.equal(s.obiecte, 9, 'trei produse și șase prețuri, nimic în plus');
  assert.ok(s.apeluri.includes('pret prod_pro4 pro_luna 2499 -'));
  assert.ok(c2.niveluri.every((n) => n.stripeProdus !== null && n.preturi.luna.stripe !== null && n.preturi.an.stripe !== null));
  assert.equal((await citeste('own')).stripe, 'sincronizat');
  assert.equal((await citeste('own')).eroare, undefined);
});

test('Stripe face obiectul, dar răspunsul se pierde: reluarea îl refolosește (aceeași cheie), fără unul în plus', async () => {
  const s = new StripeFals();
  s.pierdeRaspunsulLa = 'produs pro';
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, s));
  assert.equal(c1.niveluri[1]?.stripeProdus, null);
  s.pierdeRaspunsulLa = null;
  const c2 = scris(await scrie('own', c1, 1, s));
  assert.equal(c2.niveluri[1]?.stripeProdus, 'prod_pro4');
  assert.equal(s.obiecte, 9, 'produsul pierdut e refolosit, nu făcut din nou');
});

test('Stripe cade pe un preț schimbat: prețul vechi rămâne de arhivat și se arhivează la salvarea următoare, și cu altă sumă', async () => {
  const s = new StripeFals();
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, s));
  const vechi = c1.niveluri[1]!.preturi.an.stripe!;
  s.cadeLa = 'pret prod_pro4 pro_an 17900';
  const c2 = scris(await scrie('own', cuNivel(c1, 'pro', (n) => ({ ...n, preturi: { ...n.preturi, an: { suma: 17900, stripe: null } } })), 1, s));
  assert.equal(c2.niveluri[1]?.preturi.an.stripe, null);
  assert.equal((await citeste('own')).stripe, 'de-reluat');
  s.cadeLa = null;
  scris(await scrie('own', cuNivel(c2, 'pro', (n) => ({ ...n, preturi: { ...n.preturi, an: { suma: 18900, stripe: null } } })), 2, s));
  assert.ok(s.apeluri.includes(`pret prod_pro4 pro_an 18900 ${vechi}`), JSON.stringify(s.apeluri));
  assert.equal((await citeste('own')).stripe, 'sincronizat');
});

test('fără Stripe (fără cheie, sau pe live până la CAEN): catalogul se scrie fără id-uri; același catalog nu face o versiune nouă', async () => {
  const c = scris(await scrie('own', CATALOG_PORNIRE, 0, null));
  assert.equal(c.niveluri[0]?.stripeProdus, null);
  const r = await scrie('own', c, 1, null);
  assert.equal(r.ok && r.schimbat, false);
  assert.equal((await citeste('own')).stripe, 'fara-stripe');
});

test('fără port peste un catalog cu id-uri: pașii nu se pierd (prețul vechi, codul oprit); reluați când portul există', async () => {
  const s = new StripeFals();
  const red: Reducere = {
    id: 'r1', cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'o-data' }, niveluri: [], pana: null,
    maxFolosiri: null, activa: true, stripeCupon: null, stripeCod: null,
  };
  const c1 = scris(await scrie('own', { ...CATALOG_PORNIRE, reduceri: [red] }, 0, s));
  const vechi = c1.niveluri[0]!.preturi.luna.stripe!;
  const cod1 = c1.reduceri[0]!.stripeCod!;
  const cerut = { ...cuNivel(c1, 'hobby', (n) => ({ ...n, preturi: { ...n.preturi, luna: { suma: 1099, stripe: null } } })), reduceri: [{ ...c1.reduceri[0]!, activa: false }] };
  const r2 = await scrie('own', cerut, 1, null);
  assert.equal(r2.ok && r2.stripe, 'de-reluat');
  assert.equal((await citeste('own')).stripe, 'de-reluat');
  const c2 = scris(r2);
  const n = s.apeluri.length;
  // Aceeași cerere, acum cu portul: se fac pașii ținuți.
  scris(await scrie('own', c2, 2, s));
  assert.deepEqual(s.apeluri.slice(n), [`cod ${cod1} false`, `pret prod_hobby1 hobby_luna 1099 ${vechi}`]);
  assert.equal((await citeste('own')).stripe, 'sincronizat');
});

const poarta = () => {
  let deschide = () => {};
  const p = new Promise<void>((r) => { deschide = r; });
  return { p, deschide };
};
const pana = async (f: () => boolean) => {
  for (let i = 0; i < 500 && !f(); i++) await new Promise((r) => setTimeout(r, 10));
  assert.ok(f(), 'n-a ajuns la pasul așteptat');
};
const proAn = (c: Catalog, suma: number) => cuNivel(c, 'pro', (n) => ({ ...n, preturi: { ...n.preturi, an: { suma, stripe: null } } }));
const hobbyNume = (c: Catalog, ro: string) => cuNivel(c, 'hobby', (n) => ({ ...n, nume: { ...n.nume, ro } }));

test('două salvări deodată: a doua e oprită cât prima e în Stripe, iar catalogul rămâne la fel cu Stripe', async () => {
  const s = new StripeFals();
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, s));
  const g = poarta();
  s.stai = { la: 'pret prod_pro4 pro_an 17900', poarta: g.p };
  const a = scrie('own', proAn(c1, 17900), 1, s);
  await pana(() => s.apeluri.some((x) => x.startsWith('pret prod_pro4 pro_an 17900')));
  const sB = new StripeFals();
  assert.equal(await cod(scrie('ven', hobbyNume(c1, 'Hobby nou'), 1, sB)), 'aborted');
  assert.deepEqual(sB.apeluri, [], 'B nu atinge Stripe');
  assert.equal((await citeste('own')).stripe, 'de-reluat', 'cât A e în Stripe, catalogul din bază nu spune tot');
  g.deschide();
  const c2 = scris(await a);
  assert.equal(c2.niveluri[1]?.preturi.an.stripe, 'price_proan10');
  assert.equal((await citeste('own')).stripe, 'sincronizat');
  assert.deepEqual((await db.doc('abonamente/catalog').get()).data(), c2);
  // B reia pe versiunea nouă.
  const c3 = scris(await scrie('ven', hobbyNume(c2, 'Hobby nou'), 2, s));
  assert.equal(c3.niveluri[1]?.preturi.an.stripe, 'price_proan10');
  assert.equal(c3.niveluri[0]?.nume.ro, 'Hobby nou');
});

test('cursa: B citește catalogul înainte ca A să-și facă rezervarea; la rezervare, B e oprită, iar A își duce salvarea la capăt', async () => {
  const s = new StripeFals();
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, s));
  const g = poarta();
  s.stai = { la: 'pret prod_pro4 pro_an 17900', poarta: g.p };
  let a: Promise<RaspunsScrieCatalog> | null = null;
  const sB = new StripeFals();
  const b = trateazaAbonamentele(db, 'ven', { actiune: 'scrie', catalog: hobbyNume(c1, 'Hobby nou'), vazuta: 1, confirmat: false }, T0, sB, {
    // B a citit (fără rezervare, versiunea 1); acum pornește A și ajunge în Stripe, după rezervarea lui.
    inainteDeRezervare: async () => {
      a = scrie('own', proAn(c1, 17900), 1, s);
      await pana(() => s.apeluri.some((x) => x.startsWith('pret prod_pro4 pro_an 17900')));
    },
  });
  assert.equal(await cod(b), 'aborted');
  assert.deepEqual(sB.apeluri, [], 'B nu atinge Stripe');
  g.deschide();
  const c2 = scris(await a!);
  assert.equal(c2.niveluri[1]?.preturi.an.stripe, 'price_proan10');
  assert.deepEqual((await db.doc('abonamente/catalog').get()).data(), c2);
  assert.equal((await citeste('own')).stripe, 'sincronizat');
});

test('o salvare oprită în Stripe (funcția moare): după termen, salvarea următoare o duce la capăt cu aceleași chei, fără obiecte în plus', async () => {
  const s = new StripeFals();
  const c1 = scris(await scrie('own', CATALOG_PORNIRE, 0, s));
  const g = poarta();
  s.stai = { la: 'pret prod_pro4 pro_an 17900', poarta: g.p };
  const a = scrie('own', proAn(c1, 17900), 1, s);
  await pana(() => s.apeluri.some((x) => x.startsWith('pret prod_pro4 pro_an 17900')));
  const obiecte = s.obiecte;
  s.stai = null;
  // Încă în termen: oprită.
  assert.equal(await cod(scrieLa(new Date(t + 60_000), 'ven', hobbyNume(c1, 'Hobby nou'), 1, s)), 'aborted');
  assert.equal((await db.doc('abonamente/catalog').get()).get('versiune'), 1);
  // După termen: salvarea lui A se duce la capăt, iar cea nouă e oprită (catalogul s-a schimbat).
  assert.equal(await cod(scrieLa(new Date(t + 10 * 60_000), 'ven', hobbyNume(c1, 'Hobby nou'), 1, s)), 'aborted');
  const c2 = (await citeste('own')).catalog!;
  assert.equal(c2.versiune, 2);
  assert.equal(c2.niveluri[1]?.preturi.an.stripe, 'price_proan10');
  assert.equal(c2.niveluri[0]?.nume.ro, CATALOG_PORNIRE.niveluri[0]?.nume.ro, 'salvarea nouă nu s-a scris');
  assert.equal(s.obiecte, obiecte, 'prețul lui A e refolosit, nu făcut din nou');
  assert.equal((await citeste('own')).stripe, 'sincronizat');
  // A se trezește: nu mai scrie peste.
  g.deschide();
  assert.equal(await cod(a), 'aborted');
  assert.equal((await db.doc('abonamente/catalog').get()).get('versiune'), 2);
  assert.equal((await db.collection('abonamente/catalog/istoric').get()).size, 2);
});

test('o reducere ștearsă și pusă la loc primește un cod nou (cel vechi e oprit); la fel un nivel scos și pus la loc', async () => {
  const s = new StripeFals();
  const red: Reducere = {
    id: 'r1', cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'o-data' }, niveluri: [], pana: null,
    maxFolosiri: null, activa: true, stripeCupon: null, stripeCod: null,
  };
  const c1 = scris(await scrie('own', { ...CATALOG_PORNIRE, reduceri: [red] }, 0, s));
  const cod1 = c1.reduceri[0]!.stripeCod!;
  const c2 = scris(await scrie('own', { ...c1, reduceri: [] }, 1, s));
  assert.ok(s.apeluri.includes(`cod ${cod1} false`));
  const c3 = scris(await scrie('own', { ...c2, reduceri: [red] }, 2, s));
  assert.notEqual(c3.reduceri[0]?.stripeCod, cod1, 'codul oprit nu se refolosește');
  const prod1 = c3.niveluri[0]!.stripeProdus!;
  const fara = { ...c3, niveluri: c3.niveluri.filter((n) => n.id !== 'hobby') };
  const c4 = scris(await scrie('own', fara, 3, s));
  const inapoi = { ...c4, niveluri: [CATALOG_PORNIRE.niveluri[0]!, ...c4.niveluri] };
  const c5 = scris(await scrie('own', inapoi, 4, s));
  assert.notEqual(c5.niveluri[0]?.stripeProdus, prod1, 'produsul arhivat nu se refolosește');
  assert.ok(!['price_hobbyluna2', 'price_hobbyan3'].includes(c5.niveluri[0]!.preturi.luna.stripe!));
  assert.equal((await citeste('own')).stripe, 'sincronizat');
});

test('istoricul versiunilor, în citire (fila Abonamente, 29.A↑d): cele mai noi întâi, cu cine, când și starea față de Stripe; cel mult 20', async () => {
  const s = new StripeFals();
  let c = scris(await scrie('ven', CATALOG_PORNIRE, 0, s));
  c = scris(await scrieLa(new Date(t + 60_000), 'own', hobbyNume(c, 'Hobby 2'), 1, null));
  const r = await citeste('own');
  assert.deepEqual(r.istoric, [
    { versiune: 2, cand: t + 60_000, cine: 'own', stripe: 'de-reluat', ramasi: 1 },
    { versiune: 1, cand: t, cine: 'ven', stripe: 'sincronizat', ramasi: 0 },
  ]);
  for (let v = 3; v <= 25; v++) await db.doc(`abonamente/catalog/istoric/${v}`).set({ catalog: { ...c, versiune: v }, cand: Timestamp.fromMillis(t + v), cine: 'own', stripe: 'sincronizat', ramasi: 0 });
  const toate = (await citeste('own')).istoric;
  assert.equal(toate.length, 20);
  assert.equal(toate[0]?.versiune, 25);
  assert.equal(toate[19]?.versiune, 6);
});

test('un câmp necunoscut trimis din admin nu ajunge în catalog, în istoric sau în audit', async () => {
  const strain = { ...CATALOG_PORNIRE, extra: 'x', niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({ ...n, secret: 'y' })) } as unknown as Catalog;
  const c = scris(await scrie('own', strain, 0, null));
  const toate = JSON.stringify([c, (await db.doc('abonamente/catalog').get()).data(), (await db.doc('abonamente/catalog/istoric/1').get()).data(),
    (await db.collection(COLECTIE_AUDIT).get()).docs.map((d) => d.data())]);
  assert.equal(toate.includes('secret') || toate.includes('extra'), false);
  // Și un catalog cu un câmp străin ajuns în bază pe altă cale (din consolă): citit, doar câmpurile știute.
  await db.doc('abonamente/catalog').set({ ...c, strain: 'z', niveluri: c.niveluri.map((n) => ({ ...n, strain: 'z' })) });
  assert.equal(JSON.stringify((await citeste('own')).catalog).includes('strain'), false);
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
