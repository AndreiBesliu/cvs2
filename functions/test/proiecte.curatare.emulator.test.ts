import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { getApps, initializeApp } from 'firebase-admin/app';
import { DocumentReference, FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { HttpsError } from 'firebase-functions/v2/https';
import { ZI_MS } from '../../shared/conturi.ts';
import { MB, ZILE_COS_CONT } from '../../shared/proiecteCont.ts';
import { fisiereDin } from '../src/fisiere.ts';
import { trateazaProiectele, type LimiteProiecte } from '../src/proiecte/actiuni.ts';
import { curataProiectele } from '../src/proiecte/curatare.ts';
import { cereriTrimite, clientProiecte, fis, octetiLista, schelet } from './ajutor-proiecte.ts';

/**
 * Coșul din cont și curățarea de noapte (ADR 0371 §2, felia 15.C↑e-2), pe emulatoarele Firestore și Storage. Un proiect
 * șters stă în coș (nu se mai scrie, nu se mai numără), se readuce sub plafon sau se scoate de tot (doar din coș). Curățarea
 * de noapte scoate proiectele din coș mai vechi de 30 de zile, urcările expirate cu fișierele lor și fișierele pe care nu le
 * mai numește nicio versiune păstrată, cu spațiul lor; fișierele folosite (și de alt proiect, și de o urcare încă valabilă)
 * rămân, pe aceiași octeți. O urcare începută între instantaneu și ștergere oprește curățarea contului până a doua zi.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
if (!process.env['FIREBASE_STORAGE_EMULATOR_HOST']) throw new Error('FIREBASE_STORAGE_EMULATOR_HOST lipsește: emulatorul Storage nu e pornit');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();
const bucket = getStorage().bucket(`${PROIECT}.appspot.com`);
const fisiere = fisiereDin(bucket);

const T0 = new Date(Date.UTC(2026, 11, 12, 10, 0));
const ORA = 60 * 60 * 1000;
let ceas = T0.getTime();

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await bucket.deleteFiles({ prefix: 'proiecte/', force: true });
  await db.doc('conturi/ana').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() + 100 * ZI_MS) });
  await db.doc('conturi/exp').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() - ZI_MS) });
  ceas = T0.getTime();
});

const cod = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
    return 'fără eroare';
  } catch (e) {
    return e instanceof HttpsError ? e.code : `altceva: ${String(e)}`;
  }
};

const fa = (uid: string | null, data: unknown, limite?: LimiteProiecte) => trateazaProiectele(db, fisiere, uid, data, new Date(ceas += 1000), limite);
const { lista, incepe, incheie, cos, urca, descarca } = clientProiecte(fa);
const curata = () => curataProiectele(db, fisiere, new Date(ceas += 1000));

const numeStorage = async (): Promise<string[]> => (await bucket.getFiles({ prefix: 'proiecte/' }))[0].map((f) => f.name).sort();
const liste = async (uid: string): Promise<number> => {
  let suma = 0;
  for (const d of (await db.collection(`conturi/${uid}/proiecte`).get()).docs) {
    for (const v of (d.get('versiuni') as { lista: string }[]) ?? []) suma += Number((await bucket.file(`proiecte/${uid}/liste/${v.lista}.json`).getMetadata())[0].size);
  }
  return suma;
};
const fisiereCont = async (uid: string): Promise<string[]> => (await db.collection(`conturi/${uid}/fisiereProiecte`).get()).docs.map((d) => d.id).sort();
const sincron = async (uid: string) => (await db.doc(`conturi/${uid}/sincron/proiecte`).get()).data() ?? {};
const marcaj = async (uid: string) => (await db.doc(`curatareProiecte/${uid}`).get()).data();

async function proiectNou(uid: string, samanta: number, resurse = [fis(samanta + 100, 500)]): Promise<string> {
  const v = await urca(uid, null, 0, schelet(samanta), resurse);
  if (v.incheiat.stare !== 'pusa') throw new Error('nu s-a pus');
  return v.incheiat.proiect;
}

test('coșul: un proiect șters nu se mai scrie și nu se numără; se readuce sub plafon; se scoate de tot doar din coș', async () => {
  const id = await proiectNou('ana', 1);
  const lim: LimiteProiecte = { proiecte: 1, versiuni: 10, urcariPeOra: 100 };
  assert.equal(await cod(incepe('ana', null, 0, schelet(2), [], 'Al doilea', lim)), 'resource-exhausted');
  assert.equal(await cod(cos('ana', 'stergeDeTot', id)), 'failed-precondition', 'doar din coș');
  const s = await cos('ana', 'sterge', id);
  const cand = ceas;
  assert.equal(s.stersLa, cand);
  assert.equal(s.sters, false);
  const p = (await lista('ana')).proiecte[0]!;
  assert.equal(p.stersLa, cand);
  assert.equal(await cod(incepe('ana', id, 1, schelet(3), [])), 'failed-precondition', 'nu se scrie peste un proiect din coș');
  // Locul lui s-a eliberat: un alt proiect intră sub plafonul de 1.
  const id2 = (await urca('ana', null, 0, schelet(4), [], lim)).incheiat;
  if (id2.stare !== 'pusa') throw new Error('nu s-a pus');
  // Readus doar sub plafon.
  assert.equal(await cod(cos('ana', 'readu', id, lim)), 'resource-exhausted');
  await cos('ana', 'sterge', id2.proiect);
  assert.equal((await cos('ana', 'readu', id, lim)).stersLa, null);
  assert.equal((await lista('ana')).proiecte.find((x) => x.id === id)!.stersLa, null);
  // Șters de tot: nu mai e în listă; fișierele lui se scot la noapte.
  const t = await cos('ana', 'stergeDeTot', id2.proiect);
  assert.equal(t.sters, true);
  assert.deepEqual((await lista('ana')).proiecte.map((x) => x.id), [id]);
  assert.equal((await sincron('ana'))['deMaturat'], true);
  assert.ok(await marcaj('ana'), 'curățarea de noapte are de lucru');
  // Fără `cloud`, omul își golește contul, dar nu readuce.
  await db.doc('conturi/exp').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() + ZI_MS) });
  const e = await proiectNou('exp', 5);
  await db.doc('conturi/exp').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() - ZI_MS) });
  assert.equal((await cos('exp', 'sterge', e)).stersLa !== null, true);
  assert.equal(await cod(cos('exp', 'readu', e)), 'permission-denied');
  assert.equal((await cos('exp', 'stergeDeTot', e)).sters, true);
  assert.equal(await cod(cos('ana', 'sterge', 'nuexista')), 'not-found');
});

test('curățarea: fișierele numite doar de versiunile ieșite din cele păstrate pleacă, cu spațiul lor; cele folosite rămân', async () => {
  const comuna = fis(10, 3000);
  const doarV1 = fis(11, 4000);
  const lim: LimiteProiecte = { proiecte: 200, versiuni: 1, urcariPeOra: 100 };
  const v1 = await urca('ana', null, 0, schelet(1), [comuna, doarV1], lim);
  if (v1.incheiat.stare !== 'pusa') throw new Error('v1');
  const nou = fis(12, 5000);
  const v2 = await urca('ana', v1.incheiat.proiect, 1, schelet(2), [comuna, nou], lim);
  if (v2.incheiat.stare !== 'pusa') throw new Error('v2');
  const inainte = (await lista('ana')).folosit;
  assert.equal(inainte, schelet(1).f.marime + 3000 + 4000 + schelet(2).f.marime + 5000 + await liste('ana'), 'până la noapte, spațiul rămâne ocupat');
  const r = await curata();
  assert.equal(r.conturi, 1);
  assert.deepEqual(await fisiereCont('ana'), [comuna.f.sha256, nou.f.sha256, schelet(2).f.sha256].sort());
  assert.equal((await lista('ana')).folosit, schelet(2).f.marime + 3000 + 5000 + await liste('ana'));
  const ramase = await numeStorage();
  assert.ok(!ramase.some((n) => n.includes(doarV1.f.sha256) || n.includes(schelet(1).f.sha256)), ramase.join('\n'));
  assert.ok(!ramase.some((n) => n.endsWith(`/liste/${v1.inceput.stare === 'urca' ? v1.inceput.urcare : ''}.json`)), 'lista versiunii scoase pleacă');
  for (const x of [comuna, nou, schelet(2)]) assert.ok((await descarca('ana', x.f)).equals(x.octeti));
  assert.equal((await sincron('ana'))['deMaturat'], false);
  assert.equal(await marcaj('ana'), undefined, 'nimic de lucru: marcajul pleacă');
  // A doua rulare nu mai găsește nimic.
  assert.equal((await curata()).conturi, 0);
});

test('curățarea: proiectele din coș pleacă după 30 de zile; un fișier folosit și de alt proiect rămâne', async () => {
  const comuna = fis(20, 2000);
  const id = await proiectNou('ana', 1, [comuna, fis(21, 3000)]);
  const altul = await proiectNou('ana', 2, [comuna]);
  await cos('ana', 'sterge', id);
  ceas += (ZILE_COS_CONT - 1) * ZI_MS;
  await curata();
  assert.equal((await lista('ana')).proiecte.length, 2, 'înaintea celor 30 de zile, proiectul e încă în coș');
  ceas += 2 * ZI_MS;
  await curata();
  assert.deepEqual((await lista('ana')).proiecte.map((p) => p.id), [altul]);
  assert.deepEqual(await fisiereCont('ana'), [comuna.f.sha256, schelet(2).f.sha256].sort());
  assert.equal((await lista('ana')).folosit, 2000 + schelet(2).f.marime + await liste('ana'));
  assert.ok((await descarca('ana', comuna.f)).equals(comuna.octeti));
});

test('curățarea: o urcare expirată pleacă, cu părțile și lista ei; una încă valabilă își păstrează părțile', async () => {
  await proiectNou('ana', 1);
  const veche = await incepe('ana', null, 0, schelet(7), [fis(70, 900)]);
  if (veche.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(veche.urcare, [schelet(7)])) await fa('ana', c);
  ceas += 2 * ORA;
  const noua = await incepe('ana', null, 0, schelet(8), [fis(80, 900)]);
  if (noua.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(noua.urcare, [schelet(8), fis(80, 900)])) await fa('ana', c);
  // Peste 23 de ore: prima a expirat (după 24 de ore de la începere), a doua nu.
  ceas += 23 * ORA;
  await curata();
  const nume = await numeStorage();
  assert.ok(!nume.some((n) => n.includes(`/${veche.urcare}/`) || n.includes(`liste/${veche.urcare}`)), 'urcarea expirată, curățată');
  assert.ok(nume.some((n) => n.includes(`/${noua.urcare}/`)), 'urcarea valabilă își păstrează părțile');
  assert.equal((await db.doc(`conturi/ana/urcariProiecte/${veche.urcare}`).get()).exists, false);
  assert.equal((await db.doc(`conturi/ana/urcariProiecte/${noua.urcare}`).get()).exists, true);
  // Urcarea valabilă se încheie după curățare, cu fișierele ei.
  assert.equal((await incheie('ana', noua.urcare)).stare, 'pusa');
  assert.ok((await descarca('ana', fis(80, 900).f)).equals(fis(80, 900).octeti));
  assert.ok(await marcaj('ana') === undefined || ((await marcaj('ana'))!['dupa'] as number) > ceas, 'marcajul, doar pentru ce mai e de făcut');
});

test('curățarea: un conflict la încheiere lasă părțile pentru noapte, iar noaptea le scoate', async () => {
  const id = await proiectNou('ana', 1);
  const a = await incepe('ana', id, 1, schelet(2), []);
  const b = await incepe('ana', id, 1, schelet(3), [fis(30, 700)]);
  if (a.stare !== 'urca' || b.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(a.urcare, [schelet(2)])) await fa('ana', c);
  for (const c of cereriTrimite(b.urcare, [schelet(3), fis(30, 700)])) await fa('ana', c);
  assert.equal((await incheie('ana', a.urcare)).stare, 'pusa');
  assert.equal((await incheie('ana', b.urcare)).stare, 'conflict');
  assert.ok((await numeStorage()).some((n) => n.includes(`/${b.urcare}/`)));
  await curata();
  assert.ok(!(await numeStorage()).some((n) => n.includes(`/${b.urcare}/`) || n.includes(`liste/${b.urcare}`)));
  assert.ok(!(await fisiereCont('ana')).includes(fis(30, 700).f.sha256));
});

test('curățarea se oprește pe un cont la care a început o urcare după instantaneu: nimic nu se șterge până a doua zi', async () => {
  const lim: LimiteProiecte = { proiecte: 200, versiuni: 1, urcariPeOra: 100 };
  const v1 = await urca('ana', null, 0, schelet(1), [fis(40, 1000)], lim);
  if (v1.incheiat.stare !== 'pusa') throw new Error('v1');
  assert.equal((await urca('ana', v1.incheiat.proiect, 1, schelet(2), [], lim)).incheiat.stare, 'pusa');
  const inainte = await fisiereCont('ana');
  // O urcare nouă, care numește fișierul pe care instantaneul îl vede nefolosit, începe chiar după instantaneu.
  const r = await curataProiectele(db, fisiere, new Date(ceas += 1000), {
    dupaInstantaneu: async () => { assert.equal((await incepe('ana', null, 0, schelet(9), [fis(40, 1000)])).stare, 'urca'); },
  });
  assert.equal(r.oprite, 1);
  assert.deepEqual(await fisiereCont('ana'), inainte, 'nimic șters');
  assert.equal((await sincron('ana'))['deMaturat'], true);
  assert.ok(await marcaj('ana'), 'marcajul rămâne pentru a doua zi');
  // A doua zi (fără urcare nouă), fișierul e încă numit de urcarea valabilă: rămâne; scheletul vechi pleacă.
  await curata();
  assert.ok((await fisiereCont('ana')).includes(fis(40, 1000).f.sha256));
  assert.ok(!(await fisiereCont('ana')).includes(schelet(1).f.sha256));
});

// Felia 3.Bw (auditul din 21.12, felia 7): salvarea și curățarea care se calcă. Contul are un fișier pe care nu-l mai numește
// nimic (proiectul lui, șters de tot), deci curățarea de noapte îl scoate; o salvare nouă îl numește din nou.

/** Contul cu un fișier nenumit, pe care curățarea l-ar scoate; întoarce fișierul. */
async function cuFisierNenumit(): Promise<ReturnType<typeof fis>> {
  const comun = fis(60, 1500);
  const id = await proiectNou('ana', 1, [comun]);
  await cos('ana', 'sterge', id);
  await cos('ana', 'stergeDeTot', id);
  assert.ok((await fisiereCont('ana')).includes(comun.f.sha256));
  return comun;
}

/** `incepe` cu depozitul probei: `inaintea` rulează între verificarea fișierelor din cont și urcarea însăși (la lista ei). */
const incepeCu = (sch: ReturnType<typeof fis>, resurse: readonly ReturnType<typeof fis>[], inaintea: () => Promise<void>) => {
  const f: typeof fisiere = {
    ...fisiere,
    scrie: async (cale, octeti, tip) => {
      if (cale.includes('/liste/')) await inaintea();
      await fisiere.scrie(cale, octeti, tip);
    },
  };
  return trateazaProiectele(db, f, 'ana', { actiune: 'incepe', proiect: null, nume: 'Raft', vazuta: 0, schelet: sch.f, resurse: resurse.map((r) => r.f) }, new Date(ceas += 1000)) as ReturnType<typeof incepe>;
};

/** Restul urcării: părțile lipsă, apoi încheierea. */
async function duLaCapat(r: Awaited<ReturnType<typeof incepe>>, toate: readonly ReturnType<typeof fis>[]) {
  if (r.stare !== 'urca') throw new Error('conflict');
  const lipsa = toate.filter((x) => r.lipsa.some((l) => l.sha256 === x.f.sha256));
  for (const c of cereriTrimite(r.urcare, lipsa)) await fa('ana', c);
  return incheie('ana', r.urcare);
}

test('curățarea începută înaintea salvării: un lot după verificarea fișierelor nu șterge nimic; versiunea iese întreagă', async () => {
  const comun = await cuFisierNenumit();
  const sch = schelet(2);
  let poarta = (): void => undefined;
  const gata = new Promise<void>((ok) => { poarta = ok; });
  let laInstantaneu = (): void => undefined;
  const instantaneu = new Promise<void>((ok) => { laInstantaneu = ok; });
  const curatarea = curataProiectele(db, fisiere, new Date(ceas += 1000), { dupaInstantaneu: async () => { laInstantaneu(); await gata; } });
  await instantaneu;
  let r2: Awaited<typeof curatarea> | null = null;
  const r = await incepeCu(sch, [comun], async () => { poarta(); r2 = await curatarea; });
  assert.equal(r2!.oprite, 1, 'lotul curățării se oprește');
  assert.equal((await duLaCapat(r, [sch, comun])).stare, 'pusa');
  assert.ok((await descarca('ana', comun.f)).equals(comun.octeti));
});

test('curățarea întreagă între verificare și urcare: încheierea refuză o versiune care ar numi un fișier scos; a doua salvare îl urcă', async () => {
  const comun = await cuFisierNenumit();
  const sch = schelet(2);
  const r = await incepeCu(sch, [comun], async () => { assert.equal((await curata()).fisiere > 0, true); });
  assert.equal(await cod(duLaCapat(r, [sch, comun])), 'aborted');
  assert.deepEqual((await lista('ana')).proiecte, [], 'nicio versiune cu un fișier lipsă');
  const nou = await urca('ana', null, 0, sch, [comun]);
  assert.equal(nou.incheiat.stare, 'pusa');
  assert.ok((await descarca('ana', comun.f)).equals(comun.octeti));
});

// Felia 3.Bw-7 (recenziile lui 3.Bw). Un `incepe` refuzat (rata, plafoanele) nu atinge numărul urcărilor: altfel un client
// care tot cheamă, refuzat, ar ține curățarea contului oprită, iar părțile urcărilor părăsite ar rămâne pe loc.
for (const [nume, limite, sch, resurse, spatiu, refuzat] of [
  ['rata', { proiecte: 200, versiuni: 10, urcariPeOra: 1 }, schelet(2), [], null, 'prea-des'],
  ['plafonul proiectelor', { proiecte: 1, versiuni: 10, urcariPeOra: 100 }, schelet(2), [], null, 'plin-numar'],
  ['spațiul', undefined, schelet(2), [fis(61, 11 * MB)], 10, 'plin-spatiu'],
] as const) {
  test(`un incepe refuzat (${nume}) nu oprește curățarea contului`, async () => {
    const comun = await cuFisierNenumit();
    await proiectNou('ana', 3);
    if (spatiu !== null) await db.doc('setari/conturi').set({ spatiuProiecteMb: spatiu });
    let refuz: unknown = null;
    const r = await curataProiectele(db, fisiere, new Date(ceas += 1000), {
      dupaInstantaneu: async () => {
        refuz = await incepe('ana', null, 0, sch, resurse, 'x', limite).then(() => null, (e: unknown) => (e as HttpsError).details);
      },
    });
    assert.equal((refuz as { refuz?: string } | null)?.refuz, refuzat);
    assert.equal(r.oprite, 0, 'curățarea merge mai departe');
    assert.ok(!(await fisiereCont('ana')).includes(comun.f.sha256), 'fișierul nenumit pleacă');
  });
}

test('spațiul aproape plin: un fișier deja în cont nu se socotește de două ori, iar salvarea trece', async () => {
  const mare = fis(62, 6 * MB);
  await db.doc('setari/conturi').set({ spatiuProiecteMb: 10 });
  await proiectNou('ana', 1, [mare]);
  assert.equal((await urca('ana', null, 0, schelet(2), [mare])).incheiat.stare, 'pusa');
});

test('o urcare care expiră chiar în timpul curățării: încheierea nu pune fișierele ale căror părți pleacă', async () => {
  const s = schelet(1);
  const x = fis(63, 900);
  const r = await incepe('ana', null, 0, s, [x]);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [s, x])) await fa('ana', c);
  const expira = (await db.doc(`conturi/ana/urcariProiecte/${r.urcare}`).get()).get('expira') as number;
  let laIncheiere = (): void => undefined;
  const incheiereaAsteapta = new Promise<void>((ok) => { laIncheiere = ok; });
  let reia = (): void => undefined;
  const curatareaLaStorage = new Promise<void>((ok) => { reia = ok; });
  const fI: typeof fisiere = {
    ...fisiere,
    // După verificare (scheletul citit): părțile sunt încă întregi, urmează documentele fișierelor.
    citeste: async (cale) => {
      const o = await fisiere.citeste(cale);
      if (cale.endsWith(`/${s.f.sha256}/0`)) { laIncheiere(); await curatareaLaStorage; }
      return o;
    },
  };
  const incheierea = cod(trateazaProiectele(db, fI, 'ana', { actiune: 'incheie', urcare: r.urcare }, new Date(expira - 1)));
  await incheiereaAsteapta;
  let prima = true;
  let rezultat = '';
  const fC: typeof fisiere = {
    ...fisiere,
    // Curățarea ajunge la Storage (urcarea expirată scoasă, fișierele deja cernute): acum se reia încheierea.
    pagina: async (p, m, d) => {
      if (p === 'proiecte/ana/' && prima) { prima = false; reia(); rezultat = await incheierea; }
      return fisiere.pagina(p, m, d);
    },
  };
  await curataProiectele(db, fC, new Date(expira + 1));
  assert.equal(rezultat, 'not-found');
  assert.deepEqual(await fisiereCont('ana'), [], 'niciun fișier în cont fără părțile lui');
  const nou = await urca('ana', null, 0, schelet(7), [x]);
  assert.equal(nou.incheiat.stare, 'pusa');
  assert.ok((await descarca('ana', x.f)).equals(x.octeti));
});

// Felia 3.Bw-8. Calea strâmtă (spațiul aproape plin): numărul urcărilor crește și aici înaintea verificării fișierelor.
test('spațiul aproape plin: un lot al curățării după verificarea fișierelor nu șterge nimic', async () => {
  const mare = fis(64, 6 * MB);
  const id = await proiectNou('ana', 1, [mare]);
  await cos('ana', 'sterge', id);
  await cos('ana', 'stergeDeTot', id);
  await db.doc('setari/conturi').set({ spatiuProiecteMb: 10 });
  const sch = schelet(2);
  let poarta = (): void => undefined;
  const gata = new Promise<void>((ok) => { poarta = ok; });
  let laInstantaneu = (): void => undefined;
  const instantaneu = new Promise<void>((ok) => { laInstantaneu = ok; });
  const curatarea = curataProiectele(db, fisiere, new Date(ceas += 1000), { dupaInstantaneu: async () => { laInstantaneu(); await gata; } });
  await instantaneu;
  let r2: Awaited<typeof curatarea> | null = null;
  const r = await incepeCu(sch, [mare], async () => { poarta(); r2 = await curatarea; });
  assert.equal(r2!.oprite, 1, 'lotul curățării se oprește');
  assert.equal((await duLaCapat(r, [sch, mare])).stare, 'pusa');
  assert.ok((await descarca('ana', mare.f)).equals(mare.octeti));
});

/** Fiecare document de fișier din cont are părțile lui în Storage. */
async function fisiereFaraParti(uid: string): Promise<string[]> {
  const rele: string[] = [];
  for (const d of (await db.collection(`conturi/${uid}/fisiereProiecte`).get()).docs) {
    for (let n = 0; n < Number(d.get('parti')); n++) if (!(await bucket.file(`${String(d.get('prefix'))}/${n}`).exists())[0]) rele.push(`${d.id}/${n}`);
  }
  return rele;
}

test('curățarea oprită de o urcare nouă șterge totuși părțile urcărilor expirate (nu și pe cele ale fișierelor din cont)', async () => {
  await proiectNou('ana', 1);
  const veche = await incepe('ana', null, 0, schelet(7), [fis(70, 900)]);
  if (veche.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(veche.urcare, [schelet(7), fis(70, 900)])) await fa('ana', c);
  ceas += 25 * ORA;
  const r = await curataProiectele(db, fisiere, new Date(ceas += 1000), {
    dupaInstantaneu: async () => { assert.equal((await incepe('ana', null, 0, schelet(9), [])).stare, 'urca'); },
  });
  const nume = await numeStorage();
  assert.ok(!nume.some((n) => n.includes(`/${veche.urcare}/`)), nume.join('\n'));
  assert.deepEqual(await fisiereFaraParti('ana'), []);
  assert.equal(r.oprite, 1, 'oprită de urcarea nouă');
});

test('o urcare expirată care apucase să pună fișierele (încheierea căzută) își păstrează părțile cât contul are documentele', async () => {
  const id = await proiectNou('ana', 1, [fis(80, 900)]);
  const nou = fis(81, 1200);
  const r = await incepe('ana', id, 1, schelet(2), [nou]);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [schelet(2), nou])) await fa('ana', c);
  await cos('ana', 'sterge', id);
  assert.equal(await cod(incheie('ana', r.urcare)), 'failed-precondition', 'încheierea cade după loturi (proiectul e în coș)');
  const expira = (await db.doc(`conturi/ana/urcariProiecte/${r.urcare}`).get()).get('expira') as number;
  // Curățarea oprită (o urcare nouă): documentul fișierului rămâne, deci și părțile lui.
  await curataProiectele(db, fisiere, new Date(expira + 1), {
    dupaInstantaneu: async () => { assert.equal((await incepe('ana', null, 0, schelet(9), [])).stare, 'urca'); },
  });
  assert.ok((await fisiereCont('ana')).includes(nou.f.sha256));
  assert.deepEqual(await fisiereFaraParti('ana'), []);
});

test('curățarea nu scapă urcările trecute în `scoase` în timpul ei', async () => {
  const id = await proiectNou('ana', 1);
  await cos('ana', 'sterge', id);
  await cos('ana', 'stergeDeTot', id);
  await curataProiectele(db, fisiere, new Date(ceas += 1000), {
    dupaInstantaneu: async () => { await db.doc('curatareProiecte/ana').set({ scoase: FieldValue.arrayUnion('urcare-pierduta') }, { merge: true }); },
  });
  assert.deepEqual((await marcaj('ana'))?.['scoase'], ['urcare-pierduta']);
});

// Felia 3.Bw-10: din `scoase` ajunge la curățare și o urcare încheiată (lista ei e a versiunii), deci pasul 1 șterge doar
// părțile; listele nenumite pleacă la pasul 4, pe instantaneu.
const listaEsteAcolo = async (u: string): Promise<boolean> => (await bucket.file(`proiecte/ana/liste/${u}.json`).exists())[0];
async function douaCuratari(): Promise<void> {
  await curata();
  ceas += ZI_MS;
  await curata();
}

test('partea întârziată a unei urcări încheiate, trecută în `scoase`: lista versiunii rămâne, iar curățarea nu se blochează', async () => {
  const sch = schelet(1);
  const x = fis(11, 900);
  const r = await incepe('ana', null, 0, sch, [x]);
  if (r.stare !== 'urca') throw new Error('conflict');
  const c = cereriTrimite(r.urcare, [sch, x])[0]!;
  await fa('ana', c);
  let inceput = (): void => undefined;
  const incepe1 = new Promise<void>((ok) => { inceput = ok; });
  let elibereaza = (): void => undefined;
  const liber = new Promise<void>((ok) => { elibereaza = ok; });
  const fI: typeof fisiere = { ...fisiere, scrie: async (cale, o, tip) => { inceput(); await liber; await fisiere.scrie(cale, o, tip); } };
  const dbRau = new Proxy(db, {
    get: (t, k) => k === 'getAll'
      ? async () => { throw Object.assign(new Error('UNAVAILABLE'), { code: 14 }); }
      : typeof Reflect.get(t, k) === 'function' ? (Reflect.get(t, k) as () => unknown).bind(t) : Reflect.get(t, k),
  });
  const gata = trateazaProiectele(dbRau, fI, 'ana', c, new Date(ceas += 1000));
  await incepe1;
  ceas += 11 * 60 * 1000;
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa');
  elibereaza();
  await gata;
  assert.deepEqual((await marcaj('ana'))?.['scoase'], [r.urcare]);
  assert.ok((await marcaj('ana'))!['dupa'] as number <= ceas, 'curățarea de diseară');
  await douaCuratari();
  assert.equal(await listaEsteAcolo(r.urcare), true);
  assert.ok((await descarca('ana', x.f)).equals(x.octeti));
});

test('o încheiere care își dă commit-ul între citirea urcărilor expirate și ștergerea lor: lista versiunii rămâne', async () => {
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [sch])) await fa('ana', c);
  const expira = (await db.doc(`conturi/ana/urcariProiecte/${r.urcare}`).get()).get('expira') as number;
  await curataProiectele(db, fisiere, new Date(expira + 1), {
    dupaExpirate: async () => {
      assert.equal(((await trateazaProiectele(db, fisiere, 'ana', { actiune: 'incheie', urcare: r.urcare }, new Date(expira - 1000))) as { stare: string }).stare, 'pusa');
    },
  });
  ceas = expira + ZI_MS;
  await douaCuratari();
  assert.equal(await listaEsteAcolo(r.urcare), true);
  assert.ok((await descarca('ana', sch.f)).equals(sch.octeti));
});

test('o listă de versiune lipsă oricum: curățarea spune în jurnal și merge mai departe, fără să șteargă fișiere', async () => {
  const comuna = fis(30, 600);
  const id = await proiectNou('ana', 1, [comuna]);
  const lista = String(((await db.doc(`conturi/ana/proiecte/${id}`).get()).get('versiuni') as { lista: string }[])[0]!.lista);
  await bucket.file(`proiecte/ana/liste/${lista}.json`).delete();
  const veche = await incepe('ana', null, 0, schelet(7), [fis(70, 900)]);
  if (veche.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(veche.urcare, [schelet(7), fis(70, 900)])) await fa('ana', c);
  ceas += 25 * ORA;
  const r = await curata();
  assert.deepEqual([r.conturi, r.faraLista], [1, 1]);
  assert.ok(!(await numeStorage()).some((n) => n.includes(`/${veche.urcare}/`)), 'urcarea expirată, curățată');
  assert.deepEqual(await fisiereCont('ana'), [comuna.f.sha256, schelet(1).f.sha256].sort());
  assert.ok((await descarca('ana', comuna.f)).equals(comuna.octeti));
  assert.ok((await db.collection('errorLogs').get()).docs.some((d) => JSON.stringify(d.data()).includes(lista)), 'în jurnal');
  // Felia 3.Bw-12: atenția ține până se rezolvă, nu doar o noapte.
  ceas += ZI_MS;
  const a_doua = await curata();
  assert.deepEqual([a_doua.conturi, a_doua.faraLista], [1, 1]);
  await db.doc(`conturi/ana/proiecte/${id}`).delete();
  ceas += ZI_MS;
  assert.equal((await curata()).faraLista, 0);
});

// Felia 3.Bw-11.
const scrieUrcare = async (uid: string, sch = schelet(5)): Promise<string> => {
  const r = await incepe(uid, null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [sch])) await fa(uid, c);
  return r.urcare;
};

test('un marcaj fără `dupa` primește unul (altfel contul n-ar mai fi curățat niciodată)', async () => {
  const id = await proiectNou('ana', 1);
  await db.doc('curatareProiecte/ana').set({ scoase: [] });
  await cos('ana', 'sterge', id);
  assert.equal(typeof (await marcaj('ana'))?.['dupa'], 'number');
});

test('o ștergere din cont în timpul curățării nu se pierde: marcajul rămâne pentru noaptea următoare', async () => {
  const vechi = await proiectNou('ana', 1);
  await cos('ana', 'sterge', vechi);
  await cos('ana', 'stergeDeTot', vechi);
  const nou = await proiectNou('ana', 2, [fis(60, 800)]);
  await curataProiectele(db, fisiere, new Date(ceas += 1000), {
    dupaInstantaneu: async () => { await cos('ana', 'sterge', nou); await cos('ana', 'stergeDeTot', nou); },
  });
  assert.ok(await marcaj('ana'), 'marcajul rămâne');
  await curata();
  assert.deepEqual(await fisiereCont('ana'), []);
});

test('pasul 1 are buget: ce n-a încăput rămâne în `scoase` pentru noaptea următoare', async () => {
  const u = await scrieUrcare('ana');
  await db.doc(`conturi/ana/urcariProiecte/${u}`).delete();
  await db.doc('curatareProiecte/ana').set({ dupa: ceas, scoase: [u] });
  await curataProiectele(db, fisiere, new Date(ceas += 1000), {
    bugetScoaseMs: 0, dupaInstantaneu: async () => { await incepe('ana', null, 0, schelet(9), []); },
  });
  assert.ok((await numeStorage()).some((n) => n.includes(`/${u}/`)), 'n-a încăput');
  assert.deepEqual((await marcaj('ana'))?.['scoase'], [u]);
  await curata();
  assert.ok(!(await numeStorage()).some((n) => n.includes(`/${u}/`)));
});

test('o urcare din `scoase` care încă există (nu s-a șters) își păstrează părțile', async () => {
  const u = await scrieUrcare('ana');
  await db.doc('curatareProiecte/ana').set({ dupa: ceas, scoase: [u] }, { merge: true });
  await curataProiectele(db, fisiere, new Date(ceas += 1000), { dupaInstantaneu: async () => { await incepe('ana', null, 0, schelet(9), []); } });
  assert.ok((await numeStorage()).some((n) => n.includes(`/${u}/`)));
});

test('urcările expirate intră în `scoase` înainte să li se șteargă documentul (o cădere între ele nu le pierde)', async () => {
  const u = await scrieUrcare('ana');
  await db.doc('curatareProiecte/ana').set({ dupa: ceas }, { merge: true });
  const original = DocumentReference.prototype.delete;
  DocumentReference.prototype.delete = async function (this: DocumentReference, ...a: unknown[]) {
    if (this.path.endsWith(`urcariProiecte/${u}`)) throw new Error('cădere');
    return (original as (...x: unknown[]) => Promise<never>).apply(this, a);
  } as typeof original;
  try {
    ceas += 25 * ORA;
    await assert.rejects(curata());
  } finally {
    DocumentReference.prototype.delete = original;
  }
  assert.deepEqual((await marcaj('ana'))?.['scoase'], [u]);
});

// Felia 3.Bw-13: o noapte „oprită” (o urcare începută în timpul ei) nu ascunde lista lipsă.
test('o listă lipsă se numără și în noaptea oprită de o urcare', async () => {
  const id = await proiectNou('ana', 1, [fis(30, 600)]);
  const lista = String(((await db.doc(`conturi/ana/proiecte/${id}`).get()).get('versiuni') as { lista: string }[])[0]!.lista);
  await bucket.file(`proiecte/ana/liste/${lista}.json`).delete();
  ceas += 25 * ORA;
  const r = await curataProiectele(db, fisiere, new Date(ceas += 1000), {
    dupaInstantaneu: async () => { await incepe('ana', null, 0, schelet(9), []); },
  });
  assert.deepEqual([r.oprite, r.faraLista], [1, 1]);
});

// Felia 3.Bw-14: `vazut` e al fiecărui cont; lista lipsă a unuia nu ține fișierele celorlalte.
test('două conturi: lista lipsă pe primul nu oprește scoaterea fișierelor celui de-al doilea', async () => {
  for (const u of ['aaa', 'zzz']) await db.doc(`conturi/${u}`).set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() + 100 * ZI_MS) });
  const a = await proiectNou('aaa', 1, [fis(31, 600)]);
  const lista = String(((await db.doc(`conturi/aaa/proiecte/${a}`).get()).get('versiuni') as { lista: string }[])[0]!.lista);
  await bucket.file(`proiecte/aaa/liste/${lista}.json`).delete();
  const z = await proiectNou('zzz', 2, [fis(32, 600)]);
  await cos('zzz', 'sterge', z);
  await cos('zzz', 'stergeDeTot', z);
  // Interogarea ordonează după `dupa`: aaa întâi.
  await db.doc('curatareProiecte/aaa').set({ dupa: T0.getTime() }, { merge: true });
  ceas += 25 * ORA;
  const r = await curata();
  assert.deepEqual([r.conturi, r.faraLista], [2, 1]);
  assert.deepEqual(await fisiereCont('zzz'), []);
  const m = await marcaj('zzz');
  assert.ok(!m || Number(m['dupa']) > ceas, `marcajul lui zzz: ${JSON.stringify(m)}`);
});

