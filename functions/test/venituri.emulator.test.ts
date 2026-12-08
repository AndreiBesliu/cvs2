import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { CATALOG_PORNIRE } from '../../shared/abonamente.ts';
import { agregaVenituri, PAGINA_CONTURI } from '../src/abonamente/venituri.ts';

/**
 * Jobul de noapte al veniturilor (ADR 0400 §E 13, felia 29.A↑f-1) pe emulatorul Firestore: abonamentele din conturi, în
 * forma scrisă de webhook (timpii ca `Timestamp`), în sumele zilei rulării (fusul României); conturile fără abonament și cele cu
 * un abonament stricat (sărite, numărate); paginile; rularea repetată scrie din nou aceleași sume; nimic din conturi în sume;
 * modul (test / live) după instanță; fără catalog, totul „necunoscut”.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();
const ZI = 86_400_000;
// 08.12.2026, 02:45 ora României (00:45 UTC).
const ACUM = new Date('2026-12-08T00:45:00Z');

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
});

const abonament = (nivel: string, perioada: 'luna' | 'an', stare: string, anulatLaCapat = false): Record<string, unknown> => ({
  nivel, perioada, stare, anulatLaCapat, revizieVazuta: 0,
  perioadaDe: Timestamp.fromMillis(ACUM.getTime() - 10 * ZI), perioadaPana: Timestamp.fromMillis(ACUM.getTime() + 20 * ZI),
});
async function cont(uid: string, ab: Record<string, unknown> | null): Promise<void> {
  await db.doc(`conturi/${uid}`).set({
    email: `${uid}@exemplu.ro`, plan: ab === null ? 'proba' : 'abonament', ...(ab === null ? {} : { abonament: ab, stripe: { client: `cus_${uid}`, abonament: `sub_${uid}` } }),
  });
}
const ziua = async (z: string): Promise<Record<string, unknown> | undefined> => (await db.doc(`venituriZi/${z}`).get()).data();

test('sumele zilei rulării, din abonamentele conturilor: MRR, ARPU, pe niveluri și pe stări; fără conturi în document', async () => {
  await db.doc('abonamente/catalog').set({ ...CATALOG_PORNIRE, versiune: 3 });
  await cont('ana', abonament('hobby', 'luna', 'active'));
  await cont('ion', abonament('pro', 'an', 'active', true));
  await cont('eva', abonament('pro', 'luna', 'trialing'));
  await cont('dan', abonament('atelier', 'luna', 'past_due'));
  await cont('ema', abonament('pro', 'luna', 'canceled'));
  await cont('fara', null);
  // Un abonament fără forma lui (perioada lipsă): sărit, numărat.
  await cont('rau', { nivel: 'pro', stare: 'active' });
  const r = await agregaVenituri(db, ACUM, 'test');
  assert.deepEqual(r, { zi: '2026-12-08', conturi: 7, abonamente: 5, sarite: 1, mrr: 2657 });
  const d = await ziua('2026-12-08');
  // 999 + 19900 / 12 = 2657,33 → 2657; doi plătitori: 1328,67 → 1329.
  assert.deepEqual(
    [d?.['schema'], d?.['zi'], d?.['mrr'], d?.['arpu'], d?.['platitori'], d?.['inProba'], d?.['esuate'], d?.['anulateLaCapat'], d?.['incheiate'], d?.['necunoscute'], d?.['sarite'], d?.['catalog'], d?.['mod']],
    [1, '2026-12-08', 2657, 1329, 2, 1, 1, 1, 1, 0, 1, 3, 'test'],
  );
  assert.deepEqual(d?.['numeNiveluri'], { hobby: { ro: 'Hobby', en: 'Hobby' }, pro: { ro: 'Pro', en: 'Pro' }, atelier: { ro: 'Atelier', en: 'Workshop' } });
  assert.deepEqual((d?.['peNivel'] as Record<string, unknown>)['pro'], { activi: 1, inProba: 1, esuate: 0, anulateLaCapat: 1, lunar: 0, anual: 1, mrr: 1658 });
  // Clientul adminului (Firestore Lite) primește cheile hărții sortate după nume: ordinea catalogului se scrie explicit (29.A↑f-4).
  assert.deepEqual(d?.['ordineNiveluri'], ['hobby', 'pro', 'atelier']);
  assert.equal((d?.['calculatLa'] as Timestamp).toMillis(), ACUM.getTime());
  assert.equal((d?.['expiraLa'] as Timestamp).toMillis(), ACUM.getTime() + 730 * ZI);
  // Nimic din conturi: niciun uid, email sau id Stripe.
  const text = JSON.stringify(d);
  for (const x of ['ana', 'ion', 'exemplu', 'cus_', 'sub_']) assert.equal(text.includes(x), false, x);
});

test('rularea repetată scrie din nou aceeași zi; altă zi nu o atinge pe cea dinainte; modul live după instanță', async () => {
  await db.doc('abonamente/catalog').set({ ...CATALOG_PORNIRE, versiune: 1 });
  await cont('ana', abonament('hobby', 'luna', 'active'));
  await agregaVenituri(db, ACUM, 'test');
  await cont('ion', abonament('hobby', 'luna', 'active'));
  await agregaVenituri(db, new Date(ACUM.getTime() + 60_000), 'test');
  assert.deepEqual([(await ziua('2026-12-08'))?.['mrr'], (await ziua('2026-12-08'))?.['platitori']], [1998, 2]);
  // A doua zi, la 01:30 ora României (încă 08.12 în UTC): documentul zilei României; ziua dinainte rămâne.
  await cont('eva', abonament('hobby', 'luna', 'active'));
  await agregaVenituri(db, new Date('2026-12-08T23:30:00Z'), 'live');
  assert.deepEqual([(await ziua('2026-12-09'))?.['platitori'], (await ziua('2026-12-09'))?.['mod']], [3, 'live']);
  assert.equal((await ziua('2026-12-08'))?.['platitori'], 2);
});

test('mai multe conturi decât o pagină: toate numărate', async () => {
  await db.doc('abonamente/catalog').set({ ...CATALOG_PORNIRE, versiune: 1 });
  const n = PAGINA_CONTURI + 3;
  const lot = db.batch();
  for (let i = 0; i < n; i++) {
    lot.set(db.doc(`conturi/u${String(i).padStart(4, '0')}`), { email: `u${i}@x.ro`, plan: 'abonament', abonament: abonament('hobby', 'luna', 'active') });
  }
  await lot.commit();
  const r = await agregaVenituri(db, ACUM, 'test');
  assert.deepEqual([r['conturi'], r['abonamente'], r['mrr']], [n, n, n * 999]);
});

test('fără catalog: abonamentele numărate ca necunoscute, fără bani', async () => {
  await cont('ana', abonament('hobby', 'luna', 'active'));
  await agregaVenituri(db, ACUM, 'test');
  const d = await ziua('2026-12-08');
  assert.deepEqual([d?.['mrr'], d?.['platitori'], d?.['necunoscute'], d?.['catalog'], d?.['peNivel'], d?.['numeNiveluri'], d?.['ordineNiveluri']], [0, 0, 1, null, {}, {}, []]);
});
