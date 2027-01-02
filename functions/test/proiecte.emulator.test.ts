import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getApps, initializeApp } from 'firebase-admin/app';
import { DocumentReference, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { HttpsError } from 'firebase-functions/v2/https';
import { ZI_MS } from '../../shared/conturi.ts';
import { CERERE_OCTETI, MB, PARTE_OCTETI, SPATIU_IMPLICIT_MB, PARTI_TRIMISE_MAX, type RaspunsDescarca, type RaspunsTrimite } from '../../shared/proiecteCont.ts';
import { cereriTrimite, clientProiecte, fis, octetiLista, schelet } from './ajutor-proiecte.ts';
import { fisiereDin } from '../src/fisiere.ts';
import { SCRIERE_MAX_MS, trateazaProiectele, type LimiteProiecte } from '../src/proiecte/actiuni.ts';
import { curataProiectele } from '../src/proiecte/curatare.ts';

/**
 * Proiectele în cont (ADR 0371, felia 15.C↑e-1) pe emulatoarele Firestore și Storage. Callable-ul `proiecte` cere omul și
 * contul deschis; scrierea cere capabilitatea `cloud`. Un proiect urcă scheletul și resursele în părți, prin mai multe
 * cereri, iar `incheie` verifică amprentele și pune versiunea; coborârea aduce aceiași octeți. O versiune nouă urcă doar
 * fișierele pe care contul nu le are. Nimic nu se îmbină: o versiune văzută mai veche decât cea din cont e un conflict, iar
 * nimic nu se scrie. Refuzurile (amprenta greșită, o parte lipsă, un schelet care nu e arhivă, fișierul altui cont,
 * urcarea expirată sau a altui cont, plafoanele: spațiul, proiectele, versiunile păstrate, rata) nu pun nicio versiune.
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
let ceas = T0.getTime();

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await bucket.deleteFiles({ prefix: 'proiecte/', force: true });
  await db.doc('staff/own').set({ rol: 'owner' });
  await db.doc('conturi/ana').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() + 10 * ZI_MS) });
  await db.doc('conturi/bob').set({ plan: 'gratuit', probaPana: Timestamp.fromMillis(T0.getTime() - 30 * ZI_MS) });
  await db.doc('conturi/exp').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() - ZI_MS) });
  await db.doc('conturi/own').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() - ZI_MS) });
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

const fa = (uid: string | null, data: unknown, limite?: LimiteProiecte, acum: Date = new Date(ceas += 1000)) =>
  trateazaProiectele(db, fisiere, uid, data, acum, limite);

const { lista, incepe, incheie, cos, urca, descarca } = clientProiecte(fa);

/** Octeții listelor versiunilor păstrate ale contului (din Storage): intră în `folosit` (3.Bw-9). */
async function liste(uid: string): Promise<number> {
  let suma = 0;
  for (const d of (await db.collection(`conturi/${uid}/proiecte`).get()).docs) {
    for (const v of (d.get('versiuni') as { lista: string }[]) ?? []) suma += Number((await bucket.file(`proiecte/${uid}/liste/${v.lista}.json`).getMetadata())[0].size);
  }
  return suma;
}

const versiuniInCont = async (uid: string): Promise<number> =>
  (await db.collection(`conturi/${uid}/proiecte`).get()).docs.reduce((s, d) => s + ((d.get('versiuni') as unknown[]) ?? []).length, 0);

test('fără om, fără cont deschis, cerere greșită: refuzat, fără nicio scriere', async () => {
  const s = schelet(1);
  assert.equal(await cod(fa(null, { actiune: 'lista' })), 'unauthenticated');
  assert.equal(await cod(fa('necunoscut', { actiune: 'lista' })), 'failed-precondition');
  assert.equal(await cod(incepe('necunoscut', null, 0, s, [])), 'failed-precondition');
  assert.equal(await cod(fa('necunoscut', { actiune: 'descarca', parti: [{ sha256: s.f.sha256, n: 0 }] })), 'failed-precondition');
  const sha = s.f.sha256;
  const rele: unknown[] = [
    null, 'lista', { actiune: 'zboara' },
    { actiune: 'incepe', proiect: null, nume: 'x', vazuta: 0, schelet: { sha256: 'abc', marime: 1 }, resurse: [] },
    { actiune: 'incepe', proiect: null, nume: '', vazuta: 0, schelet: s.f, resurse: [] },
    { actiune: 'incepe', proiect: null, nume: 'x'.repeat(121), vazuta: 0, schelet: s.f, resurse: [] },
    { actiune: 'incepe', proiect: null, nume: 'x', vazuta: 3, schelet: s.f, resurse: [] },
    { actiune: 'incepe', proiect: 'a b', nume: 'x', vazuta: 0, schelet: s.f, resurse: [] },
    { actiune: 'incepe', proiect: null, nume: 'x', vazuta: 0, schelet: s.f, resurse: [s.f] },
    { actiune: 'incepe', proiect: null, nume: 'x', vazuta: 0, schelet: { sha256: sha, marime: 0 }, resurse: [] },
    { actiune: 'incepe', proiect: null, nume: 'x', vazuta: 0, schelet: { sha256: sha, marime: 129 * MB }, resurse: [] },
    { actiune: 'incepe', proiect: null, nume: 'x', vazuta: 0, schelet: s.f, resurse: Array.from({ length: 9 }, (_, i) => ({ sha256: `${i}`.padStart(64, 'a'), marime: 120 * MB })) },
    { actiune: 'trimite', urcare: 'u', parti: [] },
    { actiune: 'trimite', urcare: 'u', parti: [{ ...s.f, n: 1, date: '' }] },
    { actiune: 'trimite', urcare: 'u', parti: [{ ...s.f, n: 0, date: 'AAAA' }] },
    { actiune: 'descarca', parti: [] },
    { actiune: 'descarca', parti: [{ sha256: sha, n: 0 }, { sha256: sha, n: 0 }] },
    { actiune: 'incheie', urcare: '__x__' },
  ];
  for (const r of rele) assert.equal(await cod(fa('ana', r)), 'invalid-argument', JSON.stringify(r)?.slice(0, 100));
  assert.equal((await db.collection('conturi/ana/proiecte').get()).size, 0);
  assert.equal((await db.doc('conturi/ana/sincron/proiecte').get()).exists, false);
});

test('lista goală: spațiul contului, iar scrierea doar cu capabilitatea cloud (proba, gratuitul, personalul; nu proba trecută)', async () => {
  const a = await lista('ana');
  assert.deepEqual(a, { ok: true, proiecte: [], folosit: 0, spatiu: SPATIU_IMPLICIT_MB * MB, poateScrie: true });
  assert.equal((await lista('bob')).poateScrie, true);
  assert.equal((await lista('own')).poateScrie, true);
  assert.equal((await lista('exp')).poateScrie, false);
  await db.doc('setari/conturi').set({ spatiuProiecteMb: 50 });
  assert.equal((await lista('ana')).spatiu, 50 * MB);
  await db.doc('setari/conturi').set({ spatiuProiecteMb: 5 });
  assert.equal((await lista('ana')).spatiu, SPATIU_IMPLICIT_MB * MB, 'în afara marginilor: implicitul');
  assert.equal(await cod(incepe('exp', null, 0, schelet(1), [])), 'permission-denied');
});

test('dus-întors: scheletul și resursele urcă în părți, prin mai multe cereri, și coboară pe aceiași octeți', async () => {
  const sch = schelet(1);
  const mare = fis(2, PARTE_OCTETI + 10);
  const mare2 = fis(5, PARTE_OCTETI + 20);
  const mici = [fis(3, 300), fis(4, 70_000)];
  const { inceput, incheiat } = await urca('ana', null, 0, sch, [mare, mare2, ...mici]);
  if (inceput.stare !== 'urca' || incheiat.stare !== 'pusa') throw new Error('nu s-a pus');
  assert.equal(inceput.lipsa.length, 5, 'contul gol: lipsesc toate');
  const total = sch.f.marime + mare.f.marime + mare2.f.marime + 300 + 70_000;
  const cuListe = total + await liste('ana');
  assert.ok(cuListe > total, 'lista salvării se socotește');
  assert.deepEqual(incheiat, { ok: true, stare: 'pusa', proiect: inceput.proiect, versiune: 1, folosit: cuListe });
  const l = await lista('ana');
  assert.equal(l.folosit, cuListe);
  assert.equal(l.proiecte.length, 1);
  const p = l.proiecte[0]!;
  assert.equal(p.id, inceput.proiect);
  assert.equal(p.nume, 'Raft');
  assert.equal(p.versiune, 1);
  assert.deepEqual(p.versiuni.map((v) => ({ v: v.v, la: v.la, schelet: v.schelet, resurse: v.resurse, marime: v.marime })), [
    { v: 1, la: p.versiuni[0]!.la, schelet: sch.f, resurse: 4, marime: total },
  ]);
  for (const x of [sch, mare, mare2, ...mici]) assert.ok((await descarca('ana', x.f)).equals(x.octeti), `octeții lui ${x.f.marime}`);
  // Un răspuns aduce cel mult `CERERE_OCTETI` (cel puțin o parte): două părți de 4 MiB, cerute deodată, vin în două răspunsuri.
  const cerute = [{ sha256: mici[0]!.f.sha256, n: 0 }, { sha256: mare.f.sha256, n: 0 }, { sha256: mare2.f.sha256, n: 0 }];
  const r1 = (await fa('ana', { actiune: 'descarca', parti: cerute })) as RaspunsDescarca;
  assert.deepEqual(r1.parti.map((p) => p.sha256), [mici[0]!.f.sha256, mare.f.sha256], 'a doua parte de 4 MiB nu mai încape');
  const r2 = (await fa('ana', { actiune: 'descarca', parti: cerute.slice(2) })) as RaspunsDescarca;
  assert.deepEqual(r2.parti.map((p) => p.sha256), [mare2.f.sha256]);
  // Urcarea încheiată nu se mai poate folosi.
  assert.equal(await cod(incheie('ana', inceput.urcare)), 'not-found');
});

test('o versiune nouă urcă doar fișierele pe care contul nu le are; spațiul crește doar cu ele', async () => {
  const comuna = fis(10, 50_000);
  const v1 = await urca('ana', null, 0, schelet(1), [comuna, fis(11, 1000)]);
  if (v1.incheiat.stare !== 'pusa') throw new Error('v1');
  const nou = fis(12, 2000);
  const sch2 = schelet(2);
  const r = await incepe('ana', v1.incheiat.proiect, 1, sch2, [comuna, nou]);
  if (r.stare !== 'urca') throw new Error('conflict');
  assert.deepEqual(r.lipsa.map((f) => f.sha256).sort(), [sch2.f.sha256, nou.f.sha256].sort());
  for (const c of cereriTrimite(r.urcare, [sch2, nou])) await fa('ana', c);
  const pusa = await incheie('ana', r.urcare);
  if (pusa.stare !== 'pusa') throw new Error('nu s-a pus');
  assert.equal(pusa.versiune, 2);
  assert.equal(pusa.folosit, v1.incheiat.folosit + sch2.f.marime + nou.f.marime + octetiLista(sch2, [comuna, nou], [sch2, nou]));
  const p = (await lista('ana')).proiecte[0]!;
  assert.deepEqual(p.versiuni.map((v) => v.v), [2, 1], 'cea mai nouă întâi');
  // Un alt proiect cu aceleași fișiere nu mai urcă nimic.
  const r3 = await incepe('ana', null, 0, sch2, [comuna]);
  if (r3.stare !== 'urca') throw new Error('conflict');
  assert.deepEqual(r3.lipsa, []);
  const p3 = await incheie('ana', r3.urcare);
  assert.equal(p3.stare === 'pusa' ? p3.folosit : -1, pusa.folosit + octetiLista(sch2, [comuna], []));
});

test('nimic nu se îmbină: versiunea văzută mai veche e conflict, la începere și la încheiere', async () => {
  const v1 = await urca('ana', null, 0, schelet(1), []);
  if (v1.incheiat.stare !== 'pusa') throw new Error('v1');
  const id = v1.incheiat.proiect;
  const c = await incepe('ana', id, 0, schelet(2), []);
  assert.deepEqual(c, { ok: true, stare: 'conflict', versiune: 1, la: (await lista('ana')).proiecte[0]!.versiuni[0]!.la });
  // Două calculatoare pornesc de la v1; al doilea încheie după primul.
  const a = await incepe('ana', id, 1, schelet(3), []);
  const b = await incepe('ana', id, 1, schelet(4), []);
  if (a.stare !== 'urca' || b.stare !== 'urca') throw new Error('conflict');
  for (const x of cereriTrimite(a.urcare, [schelet(3)])) await fa('ana', x);
  for (const x of cereriTrimite(b.urcare, [schelet(4)])) await fa('ana', x);
  assert.equal((await incheie('ana', a.urcare)).stare, 'pusa');
  const cb = await incheie('ana', b.urcare);
  assert.equal(cb.stare, 'conflict');
  assert.equal(cb.stare === 'conflict' ? cb.versiune : 0, 2);
  assert.equal((await lista('ana')).proiecte[0]!.versiune, 2);
  // Un proiect care nu există în cont, cu o versiune văzută: tot conflict (versiunea din cont e 0).
  assert.equal((await incepe('ana', 'altul', 2, schelet(5), [])).stare, 'conflict');
});

test('amprenta greșită, o parte lipsă, un schelet care nu e arhivă: nicio versiune, niciun fișier pus în cont', async () => {
  const sch = schelet(1);
  const mica = fis(2, 500);
  const r = await incepe('ana', null, 0, sch, [mica]);
  if (r.stare !== 'urca') throw new Error('conflict');
  // O parte unică cu alți octeți decât amprenta: refuzată pe loc.
  const rea = { ...mica.f, n: 0, date: fis(3, 500).octeti.toString('base64') };
  assert.equal(await cod(fa('ana', { actiune: 'trimite', urcare: r.urcare, parti: [rea] })), 'invalid-argument');
  // Un caracter străin în base64 (decodarea îl sare): refuzat pe loc, și la o parte dintr-un fișier în mai multe părți.
  const mare0 = fis(6, PARTE_OCTETI + 50);
  const r0 = await incepe('ana', null, 0, sch, [mare0]);
  if (r0.stare !== 'urca') throw new Error('conflict');
  const p0 = cereriTrimite(r0.urcare, [mare0])[0]!.parti[0]!;
  const strain = `${p0.date.slice(0, 100)}!${p0.date.slice(101)}`;
  assert.equal(await cod(fa('ana', { actiune: 'trimite', urcare: r0.urcare, parti: [{ ...p0, date: strain }] })), 'invalid-argument');
  // Fără mica: încheierea spune că lipsește.
  for (const c of cereriTrimite(r.urcare, [sch])) await fa('ana', c);
  assert.equal(await cod(incheie('ana', r.urcare)), 'failed-precondition');
  // Un fișier în mai multe părți, cu o parte schimbată: amprenta se vede la încheiere.
  const mare = fis(4, PARTE_OCTETI + 100);
  const r2 = await incepe('ana', null, 0, sch, [mare]);
  if (r2.stare !== 'urca') throw new Error('conflict');
  const stricat = Buffer.from(mare.octeti);
  stricat[PARTE_OCTETI + 5] = (stricat[PARTE_OCTETI + 5] ?? 0) ^ 0xff;
  for (const c of cereriTrimite(r2.urcare, [sch, { octeti: stricat, f: mare.f }])) await fa('ana', c);
  assert.equal(await cod(incheie('ana', r2.urcare)), 'invalid-argument');
  // Scheletul trebuie să fie o arhivă (.cvs2 fără resurse).
  const faraZip = fis(5, 800);
  const r3 = await incepe('ana', null, 0, faraZip, []);
  if (r3.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r3.urcare, [faraZip])) await fa('ana', c);
  assert.equal(await cod(incheie('ana', r3.urcare)), 'invalid-argument');
  assert.equal(await versiuniInCont('ana'), 0);
  assert.equal((await db.collection('conturi/ana/fisiereProiecte').get()).size, 0);
  assert.equal((await lista('ana')).folosit, 0);
});

test('fișierele și urcările altui cont nu se văd; urcarea expirată nu se mai poate folosi', async () => {
  const sch = schelet(1);
  const v = await urca('ana', null, 0, sch, []);
  if (v.incheiat.stare !== 'pusa') throw new Error('v');
  assert.equal(await cod(fa('bob', { actiune: 'descarca', parti: [{ sha256: sch.f.sha256, n: 0 }] })), 'not-found');
  assert.equal(await cod(fa('ana', { actiune: 'descarca', parti: [{ sha256: sch.f.sha256, n: 1 }] })), 'invalid-argument');
  assert.deepEqual((await lista('bob')).proiecte, []);
  const r = await incepe('ana', null, 0, schelet(2), []);
  if (r.stare !== 'urca') throw new Error('conflict');
  assert.equal(await cod(fa('bob', cereriTrimite(r.urcare, [schelet(2)])[0]!)), 'not-found');
  assert.equal(await cod(incheie('bob', r.urcare)), 'not-found');
  // Peste o zi, urcarea a expirat.
  const tarziu = new Date(ceas + 25 * 60 * 60 * 1000);
  assert.equal(await cod(fa('ana', cereriTrimite(r.urcare, [schelet(2)])[0]!, undefined, tarziu)), 'deadline-exceeded');
  assert.equal(await cod(fa('ana', { actiune: 'incheie', urcare: r.urcare }, undefined, tarziu)), 'deadline-exceeded');
  // Exp (proba trecută) își vede și își aduce proiectele, dar nu scrie.
  await db.doc('conturi/exp').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() + ZI_MS) });
  const e = await urca('exp', null, 0, schelet(3), []);
  assert.equal(e.incheiat.stare, 'pusa');
  await db.doc('conturi/exp').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() - ZI_MS) });
  assert.equal((await lista('exp')).proiecte.length, 1);
  assert.ok((await descarca('exp', schelet(3).f)).equals(schelet(3).octeti));
  assert.equal(await cod(incepe('exp', null, 0, schelet(4), [])), 'permission-denied');
});

test('trimiterea nu trece de ce lipsește (cu o reîncercare), iar partea trebuie să fie a unui fișier care încape', async () => {
  const sch = schelet(1, 1000);
  const r = await incepe('ana', null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  const c = cereriTrimite(r.urcare, [sch])[0]!;
  assert.equal(((await fa('ana', c)) as RaspunsTrimite).ok, true);
  assert.equal(((await fa('ana', c)) as RaspunsTrimite).ok, true, 'o reîncercare a aceleiași părți trece');
  assert.equal(await cod(fa('ana', c)), 'resource-exhausted', 'peste de două ori ce lipsea');
  const strain = fis(9, CERERE_OCTETI - 10);
  assert.equal(await cod(fa('ana', cereriTrimite(r.urcare, [strain])[0]!)), 'invalid-argument', 'un fișier pe care salvarea nu l-a numit');
});

// Felia 3.Bw (auditul din 21.12, felia 7): partea trebuie să fie a unui fișier lipsă al salvării, cu mărimea declarată la
// începere. Altfel, un fișier dintr-o singură parte, verificat doar după amprentă, intra în cont cu altă mărime decât cea
// socotită în spațiu (și nu se mai putea coborî).
test('o parte cu altă mărime decât cea declarată e refuzată; nimic nu intră în cont cu mărimea greșită', async () => {
  const sch = schelet(1);
  const adevarat = fis(2, 700);
  const mic = { octeti: adevarat.octeti, f: { sha256: adevarat.f.sha256, marime: 1 } };
  const r = await incepe('ana', null, 0, sch, [mic]);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [sch])) await fa('ana', c);
  assert.equal(await cod(fa('ana', cereriTrimite(r.urcare, [adevarat])[0]!)), 'invalid-argument');
  assert.equal(await cod(incheie('ana', r.urcare)), 'failed-precondition', 'fișierul declarat mic nu s-a primit');
  assert.equal((await db.collection('conturi/ana/fisiereProiecte').get()).size, 0);
  // Un fișier declarat într-o parte, trimis ca prima parte a unuia în două: partea n-ar mai fi verificată după amprentă.
  const gol = fis(3, PARTE_OCTETI);
  const r2 = await incepe('ana', null, 0, sch, [gol]);
  if (r2.stare !== 'urca') throw new Error('conflict');
  const gunoi = { sha256: gol.f.sha256, marime: PARTE_OCTETI + 1, n: 0, date: Buffer.alloc(PARTE_OCTETI).toString('base64') };
  assert.equal(await cod(fa('ana', { actiune: 'trimite', urcare: r2.urcare, parti: [gunoi] })), 'invalid-argument');
});

test('plafoanele: spațiul contului, proiectele, rata urcărilor; versiunile păstrate sunt cele mai noi', async () => {
  await db.doc('setari/conturi').set({ spatiuProiecteMb: 10 });
  const mare = fis(1, 6 * MB);
  const v = await urca('ana', null, 0, schelet(1), [mare]);
  if (v.incheiat.stare !== 'pusa') throw new Error('v');
  // Încă 6 MB nu mai încap în 10 MB: refuzat la începere, fără urcare.
  assert.equal(await cod(incepe('ana', null, 0, schelet(2), [fis(2, 6 * MB)])), 'resource-exhausted');
  // Același fișier, într-un proiect nou, nu ocupă loc în plus.
  assert.equal((await urca('ana', null, 0, schelet(1), [mare])).incheiat.stare, 'pusa');
  await db.doc('setari/conturi').delete();

  const lim: LimiteProiecte = { proiecte: 3, versiuni: 2, urcariPeOra: 100 };
  assert.equal((await urca('ana', null, 0, schelet(3), [], lim)).incheiat.stare, 'pusa');
  assert.equal(await cod(incepe('ana', null, 0, schelet(4), [], 'Al patrulea', lim)), 'resource-exhausted');
  // Versiunile: doar ultimele 2.
  const id = v.incheiat.proiect;
  for (let i = 0; i < 3; i++) assert.equal((await urca('ana', id, i + 1, schelet(10 + i), [], lim)).incheiat.stare, 'pusa');
  const p = (await lista('ana')).proiecte.find((x) => x.id === id)!;
  assert.equal(p.versiune, 4);
  assert.deepEqual(p.versiuni.map((x) => x.v), [4, 3]);
  assert.equal((await db.doc('conturi/ana/sincron/proiecte').get()).get('deMaturat'), true, 'curățarea de noapte are de lucru');

  const rata: LimiteProiecte = { proiecte: 200, versiuni: 10, urcariPeOra: 2 };
  ceas += 2 * 60 * 60 * 1000;
  assert.equal((await incepe('bob', null, 0, schelet(20), [], 'a', rata)).stare, 'urca');
  assert.equal((await incepe('bob', null, 0, schelet(21), [], 'b', rata)).stare, 'urca');
  assert.equal(await cod(incepe('bob', null, 0, schelet(22), [], 'c', rata)), 'resource-exhausted');
  ceas += 61 * 60 * 1000;
  assert.equal((await incepe('bob', null, 0, schelet(22), [], 'c', rata)).stare, 'urca', 'după o oră, din nou');
});

test('fișierele se țin în Storage sub contul omului; Firestore ține fișierele verificate și urcările, nimic altceva', async () => {
  const sch = schelet(1);
  const v = await urca('ana', null, 0, sch, [fis(2, 100)]);
  if (v.incheiat.stare !== 'pusa' || v.inceput.stare !== 'urca') throw new Error('v');
  const nume = (await bucket.getFiles({ prefix: 'proiecte/' }))[0].map((f) => f.name);
  assert.ok(nume.length >= 3, nume.join(','));
  assert.ok(nume.every((n) => n.startsWith('proiecte/ana/')), nume.join(','));
  assert.equal((await db.collection('conturi/ana/fisiereProiecte').get()).size, 2);
  assert.equal((await db.collection('conturi/ana/urcariProiecte').get()).size, 0, 'urcarea încheiată pleacă');
});

// Felia 3.Bw-4 (ADR 0156): refuzul poartă un cod în `details`, după care aplicația alege textul, în limba omului.
const refuz = async (p: Promise<unknown>): Promise<unknown> => {
  try {
    await p;
    return 'fără eroare';
  } catch (e) {
    return (e as HttpsError).details;
  }
};

test('refuzurile spun codul lor, cu datele de care are nevoie textul', async () => {
  const sch = schelet(1);
  const id = (await urca('ana', null, 0, sch, [])).incheiat;
  assert.equal(id.stare, 'pusa');
  await db.doc('setari/conturi').set({ spatiuProiecteMb: 10 });
  assert.deepEqual(await refuz(incepe('ana', null, 0, schelet(2), [fis(2, 11 * MB)])), { refuz: 'plin-spatiu', folosit: sch.f.marime + await liste('ana') + schelet(2).f.marime + 11 * MB + octetiLista(schelet(2), [fis(2, 11 * MB)], [schelet(2), fis(2, 11 * MB)]), spatiu: 10 * MB });
  await db.doc('setari/conturi').delete();
  assert.deepEqual(await refuz(incepe('ana', null, 0, schelet(2), [], 'Al doilea', { proiecte: 1, versiuni: 10, urcariPeOra: 100 })), { refuz: 'plin-numar', maxim: 1 });
  assert.deepEqual(await refuz(incepe('ana', null, 0, schelet(2), [], 'x', { proiecte: 200, versiuni: 10, urcariPeOra: 1 })), { refuz: 'prea-des', maxim: 1 });
  assert.deepEqual(await refuz(incepe('exp', null, 0, schelet(2), [])), { refuz: 'fara-drept' });
  assert.deepEqual(await refuz(fa('necunoscut', { actiune: 'lista' })), { refuz: 'cont-neconfirmat' });
  assert.deepEqual(await refuz(incheie('ana', 'nuexista')), { refuz: 'intrerupta' });
  assert.deepEqual(await refuz(fa('ana', { actiune: 'descarca', parti: [{ sha256: schelet(9).f.sha256, n: 0 }] })), { refuz: 'lipsa-din-cont' });
  if (id.stare !== 'pusa') return;
  assert.deepEqual(await refuz(fa('ana', { actiune: 'stergeDeTot', proiect: id.proiect })), { refuz: 'doar-din-cos' });
  await fa('ana', { actiune: 'sterge', proiect: id.proiect });
  assert.deepEqual(await refuz(incepe('ana', id.proiect, 1, schelet(3), [])), { refuz: 'in-cos' });
  const r = await incepe('ana', null, 0, schelet(4), []);
  if (r.stare !== 'urca') throw new Error('conflict');
  const rea = { ...schelet(4).f, n: 0, date: schelet(5).octeti.toString('base64') };
  assert.deepEqual(await refuz(fa('ana', { actiune: 'trimite', urcare: r.urcare, parti: [rea] })), { refuz: 'fisier-stricat' });
});

// Felia 3.Bw-7: o parte nu se mai rescrie de cum pornește încheierea, care îi verifică octeții (altfel versiunea ar ieși cu
// un conținut care nu mai are amprenta lui).
test('o parte trimisă cât merge încheierea e refuzată, iar versiunea are octeții ei', async () => {
  const sch = schelet(1);
  const mare = fis(3, PARTE_OCTETI + 10);
  const r = await incepe('ana', null, 0, sch, [mare]);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [sch, mare])) await fa('ana', c);
  const gunoi = { actiune: 'trimite', urcare: r.urcare, parti: [{ ...mare.f, n: 0, date: Buffer.alloc(PARTE_OCTETI, 7).toString('base64') }] };
  let refuzat = '';
  const fI: typeof fisiere = {
    ...fisiere,
    citeste: async (cale) => {
      const o = await fisiere.citeste(cale);
      if (cale.endsWith(`/${mare.f.sha256}/1`)) refuzat = await cod(fa('ana', gunoi));
      return o;
    },
  };
  const incheiat = await trateazaProiectele(db, fI, 'ana', { actiune: 'incheie', urcare: r.urcare }, new Date(ceas += 1000));
  assert.equal((incheiat as { stare: string }).stare, 'pusa');
  assert.equal(refuzat, 'aborted');
  assert.ok((await descarca('ana', mare.f)).equals(mare.octeti));
});

test('o încheiere cât o parte încă se scrie e refuzată; după scriere, salvarea se reia', async () => {
  const sch = schelet(1);
  const mare = fis(3, PARTE_OCTETI + 10);
  const r = await incepe('ana', null, 0, sch, [mare]);
  if (r.stare !== 'urca') throw new Error('conflict');
  const cereri = cereriTrimite(r.urcare, [sch, mare]);
  for (const c of cereri) await fa('ana', c);
  let rezultat = '';
  const fI: typeof fisiere = {
    ...fisiere,
    scrie: async (cale, octeti, tip) => {
      if (rezultat === '') rezultat = await cod(incheie('ana', r.urcare));
      await fisiere.scrie(cale, octeti, tip);
    },
  };
  await trateazaProiectele(db, fI, 'ana', cereri[0]!, new Date(ceas += 1000));
  assert.equal(rezultat, 'aborted');
  assert.equal(await versiuniInCont('ana'), 0);
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa', 'scrierea terminată, urcarea se încheie');
});

// Felia 3.Bw-8: o scriere în curs e un marcaj pe fiecare cerere, nu un contor: o tranzacție reîncercată de SDK după un
// commit ambiguu, o funcție moartă sau o ștergere căzută nu lasă urcarea blocată pentru toată ziua.
test('o tranzacție a lui trimite reîncercată nu lasă încheierea blocată', async () => {
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  const dublu = new Proxy(db, {
    get: (t, k) => k === 'runTransaction'
      ? async (fn: never, o?: never) => { await t.runTransaction(fn, o); return t.runTransaction(fn, o); }
      : typeof Reflect.get(t, k) === 'function' ? (Reflect.get(t, k) as () => unknown).bind(t) : Reflect.get(t, k),
  });
  await trateazaProiectele(dublu, fisiere, 'ana', cereriTrimite(r.urcare, [sch])[0]!, new Date(ceas += 1000));
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa');
});

test('o scriere rămasă marcată (funcția a murit) oprește încheierea doar cât ar putea încă rula', async () => {
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  const c = cereriTrimite(r.urcare, [sch])[0]!;
  let laScriere = (): void => undefined;
  const scrie = new Promise<void>((ok) => { laScriere = ok; });
  const fI: typeof fisiere = { ...fisiere, scrie: () => { laScriere(); return new Promise<void>(() => undefined); } };
  void trateazaProiectele(db, fI, 'ana', c, new Date(ceas += 1000));
  await scrie;
  await fa('ana', c);
  assert.equal(await cod(incheie('ana', r.urcare)), 'aborted', 'o scriere poate fi încă pe drum');
  ceas += 11 * 60 * 1000;
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa');
});

test('o scriere care cade își scoate marcajul', async () => {
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  const c = cereriTrimite(r.urcare, [sch])[0]!;
  const fI: typeof fisiere = { ...fisiere, scrie: async () => { throw new Error('Storage căzut'); } };
  await assert.rejects(trateazaProiectele(db, fI, 'ana', c, new Date(ceas += 1000)), /n-a reușit/);
  await fa('ana', c);
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa');
});

// Felia 3.Bw-8: un cont are cel mult `deschise` urcări deodată. Una nouă peste plafon o scoate pe cea mai veche, cu părțile ei;
// cele expirate pleacă la prima urcare nouă, oricare ar fi soarta curățării de noapte.
const DOUA: LimiteProiecte = { proiecte: 200, versiuni: 10, urcariPeOra: 100, deschise: 2 };
const parti = async (urcare: string): Promise<string[]> => (await bucket.getFiles({ prefix: `proiecte/ana/${urcare}/` }))[0].map((f) => f.name);
const listaUrcare = async (urcare: string): Promise<boolean> => (await bucket.file(`proiecte/ana/liste/${urcare}.json`).exists())[0];

async function urcata(sch: ReturnType<typeof schelet>, res: ReturnType<typeof fis>[]): Promise<string> {
  const r = await incepe('ana', null, 0, sch, res, 'a', DOUA);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [sch, ...res])) await fa('ana', c);
  return r.urcare;
}

test('peste plafonul urcărilor deschise, cea mai veche pleacă, cu părțile și lista ei', async () => {
  const a = await urcata(schelet(1), [fis(11, 900)]);
  const b = await urcata(schelet(2), [fis(12, 900)]);
  const c = await urcata(schelet(3), [fis(13, 900)]);
  assert.deepEqual(await parti(a), []);
  assert.equal(await listaUrcare(a), false);
  assert.equal(await cod(incheie('ana', a)), 'not-found');
  assert.equal((await parti(b)).length, 2);
  assert.equal((await incheie('ana', b)).stare, 'pusa');
  assert.equal((await incheie('ana', c)).stare, 'pusa');
});

test('o urcare expirată pleacă la următoarea începere, cu părțile ei', async () => {
  const a = await urcata(schelet(1), [fis(11, 900)]);
  ceas += 25 * 60 * 60 * 1000;
  await incepe('ana', null, 0, schelet(2), [], 'b', DOUA);
  assert.deepEqual(await parti(a), []);
  assert.equal(await listaUrcare(a), false);
  assert.equal((await db.doc(`conturi/ana/urcariProiecte/${a}`).get()).exists, false);
});

test('o urcare scoasă care apucase să pună fișierele în cont își păstrează părțile lor', async () => {
  const id = await (async () => { const { inceput } = await urca('ana', null, 0, schelet(9), [fis(90, 500)]); if (inceput.stare !== 'urca') throw new Error('conflict'); return inceput.proiect; })();
  const nou = fis(91, 1500);
  const r = await incepe('ana', id, 1, schelet(8), [nou], 'Raft', DOUA);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [schelet(8), nou])) await fa('ana', c);
  await fa('ana', { actiune: 'sterge', proiect: id });
  assert.equal(await cod(incheie('ana', r.urcare)), 'failed-precondition', 'fișierele sunt puse, versiunea nu (proiectul e în coș)');
  ceas += 11 * 60 * 1000;
  await incepe('ana', null, 0, schelet(2), [], 'b', DOUA);
  await incepe('ana', null, 0, schelet(3), [], 'c', DOUA);
  assert.equal(await cod(incheie('ana', r.urcare)), 'not-found', 'scoasă');
  assert.ok((await descarca('ana', nou.f)).equals(nou.octeti), 'fișierul pus în cont rămâne întreg');
});

// Felia 3.Bw-9: ștergerea părților urcărilor scoase are un buget de timp; restul rămâne în `curatareProiecte/{uid}.scoase`,
// pe care curățarea îl termină (fără garda numărului urcărilor).
const scoaseDinMarcaj = async (): Promise<string[]> => ((await db.doc('curatareProiecte/ana').get()).get('scoase') as string[] | undefined) ?? [];
const curata = async (opriri = false) => curataProiectele(db, fisiere, new Date(ceas += 1000), opriri ? { dupaInstantaneu: async () => { await incepe('ana', null, 0, schelet(99), []); } } : {});
const BUGET = (ms: number): LimiteProiecte => ({ proiecte: 200, versiuni: 10, urcariPeOra: 100, deschise: 1, bugetStergereMs: ms });

/** Urcare cu `n` resurse de câte câțiva octeți, cu părțile scrise. */
async function urcataMulte(n: number, l: LimiteProiecte): Promise<string> {
  const res = Array.from({ length: n }, (_, i) => fis(5000 + i, 20));
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, res, 'a', l);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [sch, ...res])) await fa('ana', c);
  return r.urcare;
}

test('bugetul ștergerii: cu nimic de timp, incepe răspunde, iar curățarea termină, chiar oprită de o urcare nouă', async () => {
  const a = await urcataMulte(5, BUGET(1000));
  await incepe('ana', null, 0, schelet(2), [], 'b', BUGET(0));
  assert.equal((await parti(a)).length, 6, 'nimic șters sincron');
  assert.deepEqual(await scoaseDinMarcaj(), [a]);
  await curata(true);
  assert.deepEqual(await parti(a), []);
  assert.deepEqual(await scoaseDinMarcaj(), []);
  // Lista pleacă la pasul 4, pe o noapte în care nimic nu oprește curățarea.
  await curata();
  assert.equal(await listaUrcare(a), false);
});

test('o urcare scoasă uriașă nu ține incepe peste buget', async () => {
  const a = await urcataMulte(200, BUGET(1000));
  const lent: typeof fisiere = { ...fisiere, sterge: async (c) => { await new Promise((ok) => setTimeout(ok, 100)); await fisiere.sterge(c); } };
  await trateazaProiectele(db, lent, 'ana', { actiune: 'incepe', proiect: null, nume: 'b', vazuta: 0, schelet: schelet(2).f, resurse: [] }, new Date(ceas += 1000), BUGET(150));
  assert.ok((await parti(a)).length > 0, 'n-a apucat tot');
  assert.deepEqual(await scoaseDinMarcaj(), [a]);
  await curata();
  assert.deepEqual(await parti(a), []);
});

/** `trimite` cu prima scriere ținută până la `elibereaza`. */
function trimiteTinut(c: ReturnType<typeof cereriTrimite>[number], l?: LimiteProiecte, f: typeof fisiere = fisiere) {
  let inceput = (): void => undefined;
  const incepe1 = new Promise<void>((ok) => { inceput = ok; });
  let elibereaza = (): void => undefined;
  const liber = new Promise<void>((ok) => { elibereaza = ok; });
  const fI: typeof fisiere = { ...f, scrie: async (cale, o, tip) => { inceput(); await liber; await f.scrie(cale, o, tip); } };
  const gata = trateazaProiectele(db, fI, 'ana', c, new Date(ceas += 1000), l);
  return { incepe1, elibereaza, gata };
}

test('o parte în drum când urcarea e scoasă nu rămâne orfană', async () => {
  const sch = schelet(1);
  const x = fis(11, 900);
  const r = await incepe('ana', null, 0, sch, [x], 'a', BUGET(1000));
  if (r.stare !== 'urca') throw new Error('conflict');
  const t = trimiteTinut(cereriTrimite(r.urcare, [sch, x])[0]!);
  await t.incepe1;
  await incepe('ana', null, 0, schelet(2), [], 'b', BUGET(1000));
  t.elibereaza();
  await t.gata;
  assert.deepEqual(await parti(r.urcare), []);
});

test('o parte întârziată a unei urcări încheiate nu se șterge: fișierul e în cont', async () => {
  const sch = schelet(1);
  const x = fis(11, 900);
  const r = await incepe('ana', null, 0, sch, [x]);
  if (r.stare !== 'urca') throw new Error('conflict');
  const c = cereriTrimite(r.urcare, [sch, x])[0]!;
  await fa('ana', c);
  const t = trimiteTinut(c);
  await t.incepe1;
  ceas += 11 * 60 * 1000;
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa');
  t.elibereaza();
  await t.gata;
  assert.ok((await descarca('ana', x.f)).equals(x.octeti));
});

// Felia 3.Bw-9: listele versiunilor intră în spațiu.
test('listele versiunilor se socotesc în spațiu și ies cu versiunile lor', async () => {
  const sch = schelet(1);
  const lim: LimiteProiecte = { proiecte: 200, versiuni: 2, urcariPeOra: 100 };
  const v1 = await urca('ana', null, 0, sch, [], lim);
  if (v1.incheiat.stare !== 'pusa') throw new Error('v1');
  const id = v1.incheiat.proiect;
  await urca('ana', id, 1, sch, [], lim);
  await urca('ana', id, 2, sch, [], lim);
  assert.equal((await lista('ana')).folosit, sch.f.marime + await liste('ana'));
  await fa('ana', { actiune: 'sterge', proiect: id });
  await fa('ana', { actiune: 'stergeDeTot', proiect: id });
  assert.equal((await lista('ana')).folosit, sch.f.marime, 'listele ies cu proiectul; fișierul pleacă noaptea');
});

test('un cont plin doar cu liste primește „plin”, la începere și la încheiere', async () => {
  const sch = schelet(1);
  const res = [fis(2, 100), fis(3, 100), fis(4, 100)];
  const v1 = await urca('ana', null, 0, sch, res);
  if (v1.incheiat.stare !== 'pusa') throw new Error('v1');
  const id = v1.incheiat.proiect;
  await db.doc('setari/conturi').set({ spatiuProiecteMb: 10 });
  const r = await incepe('ana', id, 1, sch, res);
  if (r.stare !== 'urca') throw new Error('conflict');
  assert.deepEqual(r.lipsa, []);
  await db.doc('conturi/ana/sincron/proiecte').set({ folosit: 10 * MB - 100 }, { merge: true });
  assert.equal(await cod(incheie('ana', r.urcare)), 'resource-exhausted');
  assert.equal(await cod(incepe('ana', id, 1, sch, res)), 'resource-exhausted');
  assert.equal((await lista('ana')).proiecte[0]!.versiune, 1);
});

// Felia 3.Bw-9: întâi urcările moarte (încheiere căzută de peste 10 minute), apoi cea mai veche.
test('la scoatere pleacă întâi urcarea moartă, nu cea mai veche', async () => {
  const lim: LimiteProiecte = { proiecte: 200, versiuni: 10, urcariPeOra: 100, deschise: 2 };
  const id = await (async () => { const { inceput } = await urca('ana', null, 0, schelet(9), []); if (inceput.stare !== 'urca') throw new Error('c'); return inceput.proiect; })();
  const veche = await incepe('ana', null, 0, schelet(1), [], 'a', lim);
  const moarta = await incepe('ana', id, 1, schelet(2), [], 'Raft', lim);
  if (veche.stare !== 'urca' || moarta.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(moarta.urcare, [schelet(2)])) await fa('ana', c);
  await fa('ana', { actiune: 'sterge', proiect: id });
  assert.equal(await cod(incheie('ana', moarta.urcare)), 'failed-precondition');
  ceas += 11 * 60 * 1000;
  await incepe('ana', null, 0, schelet(3), [], 'c', lim);
  const are = async (u: string): Promise<boolean> => (await db.doc(`conturi/ana/urcariProiecte/${u}`).get()).exists;
  assert.deepEqual([await are(veche.urcare), await are(moarta.urcare)], [true, false]);
});

// Felia 3.Bw-9: chiar scoaterea marcajului cade (nu doar scrierea).
test('o scoatere de marcaj căzută: răspunsul e bun, eroarea în jurnal, iar marcajul expiră', async () => {
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  const original = DocumentReference.prototype.update;
  DocumentReference.prototype.update = async function (this: DocumentReference, ...a: unknown[]) {
    if (this.path.includes('urcariProiecte')) throw Object.assign(new Error('UNAVAILABLE'), { code: 14 });
    return (original as (...x: unknown[]) => Promise<never>).apply(this, a);
  } as typeof original;
  try {
    await fa('ana', cereriTrimite(r.urcare, [sch])[0]);
  } finally {
    DocumentReference.prototype.update = original;
  }
  assert.ok((await db.collection('errorLogs').get()).docs.some((d) => JSON.stringify(d.data()).includes('marcaj-scriere')), 'în jurnal');
  assert.equal(await cod(incheie('ana', r.urcare)), 'aborted');
  ceas += 11 * 60 * 1000;
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa');
});

test('marcajul ține clipa din tranzacție, nu cea de la intrarea cererii', async () => {
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  const lim: LimiteProiecte = { proiecte: 200, versiuni: 10, urcariPeOra: 100, scriereMaxMs: 500 };
  const tarziu = new Proxy(db, {
    get: (t, k) => k === 'runTransaction'
      ? async (fn: never, o?: never) => { await new Promise((ok) => setTimeout(ok, 700)); return t.runTransaction(fn, o); }
      : typeof Reflect.get(t, k) === 'function' ? (Reflect.get(t, k) as () => unknown).bind(t) : Reflect.get(t, k),
  });
  let laScriere = (): void => undefined;
  const scrie = new Promise<void>((ok) => { laScriere = ok; });
  const fI: typeof fisiere = { ...fisiere, scrie: () => { laScriere(); return new Promise<void>(() => undefined); } };
  const pornit = ceas += 1000;
  void trateazaProiectele(tarziu, fI, 'ana', cereriTrimite(r.urcare, [sch])[0], new Date(pornit), lim);
  await scrie;
  assert.equal(await cod(trateazaProiectele(db, fisiere, 'ana', { actiune: 'incheie', urcare: r.urcare }, new Date(pornit + 800), lim)), 'aborted', 'marcajul e proaspăt: scris după 700 ms');
});

test('o tranzacție a lui incepe reîncercată după un commit ambiguu nu cade și nu-și șterge lista', async () => {
  const sch = schelet(1);
  const dublu = new Proxy(db, {
    get: (t, k) => k === 'runTransaction'
      ? async (fn: never, o?: never) => { await t.runTransaction(fn, o); return t.runTransaction(fn, o); }
      : typeof Reflect.get(t, k) === 'function' ? (Reflect.get(t, k) as () => unknown).bind(t) : Reflect.get(t, k),
  });
  const r = (await trateazaProiectele(dublu, fisiere, 'ana', { actiune: 'incepe', proiect: null, nume: 'a', vazuta: 0, schelet: sch.f, resurse: [] }, new Date(ceas += 1000), BUGET(1000))) as { stare: string; urcare: string };
  assert.equal(r.stare, 'urca');
  assert.equal(await listaUrcare(r.urcare), true);
  for (const c of cereriTrimite(r.urcare, [sch])) await fa('ana', c);
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa');
});

// Felia 3.Bw-9: spațiul se judecă din nou în tranzacția urcării (între timp altă salvare poate l-a umplut), cu lista ei.
test('spațiul umplut între verificare și urcare: refuzat în tranzacția urcării, cu lista socotită', async () => {
  const id = (await urca('ana', null, 0, schelet(1), [])).incheiat;
  if (id.stare !== 'pusa') throw new Error('v1');
  await db.doc('setari/conturi').set({ spatiuProiecteMb: 10 });
  const sch = schelet(2);
  const lista = octetiLista(sch, [], [sch]);
  for (const liber of [-1, sch.f.marime + lista - 1]) {
    await db.doc('conturi/ana/sincron/proiecte').set({ folosit: 0 }, { merge: true });
    const fI: typeof fisiere = {
      ...fisiere,
      scrie: async (cale, o, tip) => { await fisiere.scrie(cale, o, tip); if (cale.includes('/liste/')) await db.doc('conturi/ana/sincron/proiecte').set({ folosit: 10 * MB - (liber < 0 ? 0 : liber) }, { merge: true }); },
    };
    assert.equal(await cod(trateazaProiectele(db, fI, 'ana', { actiune: 'incepe', proiect: null, nume: 'x', vazuta: 0, schelet: sch.f, resurse: [] }, new Date(ceas += 1000))), 'resource-exhausted', `liber ${liber}`);
  }
  assert.equal((await db.collection('conturi/ana/urcariProiecte').get()).size, 0);
});

// Felia 3.Bw-11: Cloud Run nu oprește codul la termenul cererii, deci `trimite` și `incheie` au bugetul lor, pe ceasul lor.
const BUG = (x: Partial<LimiteProiecte>): LimiteProiecte => ({ proiecte: 200, versiuni: 10, urcariPeOra: 100, ...x });
const marcajeScrieri = async (u: string): Promise<string[]> => Object.keys((await db.doc(`conturi/ana/urcariProiecte/${u}`).get()).get('scrieri') ?? {});

test('trimite peste buget: refuzat, fără scriere pornită peste buget, iar marcajul iese', async () => {
  const sch = schelet(1);
  const x = fis(11, 900);
  const r = await incepe('ana', null, 0, sch, [x]);
  if (r.stare !== 'urca') throw new Error('conflict');
  const c = cereriTrimite(r.urcare, [sch, x])[0]!;
  assert.deepEqual(await refuz(fa('ana', c, BUG({ bugetTrimiteMs: 0 }))), { refuz: 'intrerupta' });
  assert.deepEqual(await parti(r.urcare), []);
  assert.deepEqual(await marcajeScrieri(r.urcare), []);
  let scrise = 0;
  const lent: typeof fisiere = { ...fisiere, scrie: async (cale, o, tip) => { scrise++; await new Promise((ok) => setTimeout(ok, 600)); await fisiere.scrie(cale, o, tip); } };
  const multe = { ...c, parti: c.parti };
  assert.equal(await cod(trateazaProiectele(db, lent, 'ana', multe, new Date(ceas += 1000), BUG({ bugetTrimiteMs: 400 }))), 'deadline-exceeded');
  assert.equal(scrise, 1, 'a doua parte nu mai pornește');
});

test('incheie peste buget: refuzat fără versiune, iar o încheiere nouă o pune', async () => {
  const sch = schelet(1);
  const x = fis(3, PARTE_OCTETI + 10);
  const r = await incepe('ana', null, 0, sch, [x]);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [sch, x])) await fa('ana', c);
  assert.deepEqual(await refuz(incheie('ana', r.urcare, BUG({ bugetIncheieMs: 0 }))), { refuz: 'intrerupta' });
  const lent: typeof fisiere = { ...fisiere, citeste: async (cale) => { if (cale.includes(x.f.sha256)) await new Promise((ok) => setTimeout(ok, 200)); return fisiere.citeste(cale); } };
  assert.equal(await cod(trateazaProiectele(db, lent, 'ana', { actiune: 'incheie', urcare: r.urcare }, new Date(ceas += 1000), BUG({ bugetIncheieMs: 150 }))), 'deadline-exceeded');
  assert.equal(await versiuniInCont('ana'), 0);
  assert.equal((await incheie('ana', r.urcare)).stare, 'pusa');
});

test('la plafon: moartă, apoi inactivă, apoi proaspătă (o încheiere căzută de curând nu pleacă prima)', async () => {
  const lim = BUG({ deschise: 2 });
  const id = await (async () => { const { inceput } = await urca('ana', null, 0, schelet(9), []); if (inceput.stare !== 'urca') throw new Error('c'); return inceput.proiect; })();
  const proaspata = await incepe('ana', id, 1, schelet(2), [], 'Raft', lim);
  const inactiva = await incepe('ana', null, 0, schelet(1), [], 'a', lim);
  if (proaspata.stare !== 'urca' || inactiva.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(proaspata.urcare, [schelet(2)])) await fa('ana', c);
  await fa('ana', { actiune: 'sterge', proiect: id });
  assert.equal(await cod(incheie('ana', proaspata.urcare)), 'failed-precondition');
  await incepe('ana', null, 0, schelet(3), [], 'c', lim);
  const are = async (u: string): Promise<boolean> => (await db.doc(`conturi/ana/urcariProiecte/${u}`).get()).exists;
  assert.deepEqual([await are(proaspata.urcare), await are(inactiva.urcare)], [true, false]);
});

test('o urcare scoasă cu o parte în drum rămâne în `scoase`, chiar dacă s-a șters tot ce era', async () => {
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, [], 'a', BUG({ deschise: 1 }));
  if (r.stare !== 'urca') throw new Error('conflict');
  const t = trimiteTinut(cereriTrimite(r.urcare, [sch])[0]!);
  await t.incepe1;
  await incepe('ana', null, 0, schelet(2), [], 'b', BUG({ deschise: 1 }));
  assert.deepEqual(await scoaseDinMarcaj(), [r.urcare]);
  t.elibereaza();
  await t.gata;
});

// Felia 3.Bw-12 (recenzia lui 3.Bw-11): o urcare care a scris de curând nu e „inactivă”, chiar între două loturi.
test('la plafon: urcarea care tocmai a trimis o parte rămâne, iar cea care n-a scris nimic pleacă', async () => {
  const lim = BUG({ deschise: 2 });
  const schA = schelet(1);
  const a = await incepe('ana', null, 0, schA, [fis(11, 900)], 'a', lim);
  if (a.stare !== 'urca') throw new Error('conflict');
  await fa('ana', cereriTrimite(a.urcare, [schA])[0]!);
  const b = await incepe('ana', null, 0, schelet(2), [], 'b', lim);
  if (b.stare !== 'urca') throw new Error('conflict');
  await incepe('ana', null, 0, schelet(3), [], 'c', lim);
  const ramase = (await db.collection('conturi/ana/urcariProiecte').get()).docs.map((d) => d.id);
  assert.ok(ramase.includes(a.urcare), 'A rămâne');
  assert.ok(!ramase.includes(b.urcare), 'B pleacă');
});

test('la plafon: după 10 minute fără nicio scriere, urcarea nu mai e proaspătă', async () => {
  const lim = BUG({ deschise: 2 });
  const schA = schelet(1);
  const a = await incepe('ana', null, 0, schA, [fis(11, 900)], 'a', lim);
  if (a.stare !== 'urca') throw new Error('conflict');
  await fa('ana', cereriTrimite(a.urcare, [schA])[0]!);
  ceas += 11 * 60 * 1000;
  const b = await incepe('ana', null, 0, schelet(2), [], 'b', lim);
  if (b.stare !== 'urca') throw new Error('conflict');
  await incepe('ana', null, 0, schelet(3), [], 'c', lim);
  const ramase = (await db.collection('conturi/ana/urcariProiecte').get()).docs.map((d) => d.id);
  assert.ok(!ramase.includes(a.urcare) && ramase.includes(b.urcare), 'pleacă A, cea mai veche');
});

test('incheie: bugetul se judecă și înaintea loturilor de fișiere (nimic nu se înregistrează peste el)', async () => {
  const sch = schelet(1);
  const r = await incepe('ana', null, 0, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  for (const c of cereriTrimite(r.urcare, [sch])) await fa('ana', c);
  const lent: typeof fisiere = { ...fisiere, citeste: async (cale) => { const o = await fisiere.citeste(cale); if (cale.includes(sch.f.sha256)) await new Promise((ok) => setTimeout(ok, 600)); return o; } };
  assert.equal(await cod(trateazaProiectele(db, lent, 'ana', { actiune: 'incheie', urcare: r.urcare }, new Date(ceas += 1000), BUG({ bugetIncheieMs: 400 }))), 'deadline-exceeded');
  assert.equal((await db.collection('conturi/ana/fisiereProiecte').get()).size, 0);
});

test('incheie: bugetul se judecă și înaintea versiunii (nimic de verificat, nicio versiune nouă)', async () => {
  const sch = schelet(1);
  const id = (await urca('ana', null, 0, sch, [])).incheiat;
  if (id.stare !== 'pusa') throw new Error('v1');
  const r = await incepe('ana', id.proiect, 1, sch, []);
  if (r.stare !== 'urca') throw new Error('conflict');
  assert.deepEqual(await refuz(incheie('ana', r.urcare, BUG({ bugetIncheieMs: 0 }))), { refuz: 'intrerupta' });
  assert.equal((await db.doc(`conturi/ana/proiecte/${id.proiect}`).get()).get('versiune'), 1);
});

test('peste 5 000 de părți într-o cerere: refuz cu codul lui', async () => {
  const parti = Array.from({ length: PARTI_TRIMISE_MAX + 1 }, (_, i) => ({ sha256: i.toString(16).padStart(64, '0'), marime: 3, n: 0, date: 'AAAA' }));
  assert.deepEqual(await refuz(fa('ana', { actiune: 'trimite', urcare: 'u', parti })), { refuz: 'prea-multe-parti' });
});

test('un marcaj de curățare stricat (NaN ori negativ) nu rămâne stricat', async () => {
  for (const [i, rau] of [NaN, -5].entries()) {
    const id = (await urca('ana', null, 0, schelet(20 + i), [])).incheiat;
    if (id.stare !== 'pusa') throw new Error('v1');
    await db.doc('curatareProiecte/ana').set({ dupa: rau });
    await cos('ana', 'sterge', id.proiect);
    const dupa = (await db.doc('curatareProiecte/ana').get()).get('dupa') as number;
    assert.ok(Number.isFinite(dupa) && dupa >= T0.getTime(), `${rau} -> ${dupa}`);
  }
});

test('termenul funcției lasă loc marcajului de scriere', () => {
  const s = Number(/export const proiecte = onCall\(\s*\{[^}]*timeoutSeconds: (\d+)/.exec(readFileSync('functions/src/index.ts', 'utf8'))![1]);
  assert.ok(SCRIERE_MAX_MS >= 2 * s * 1000, `${s}`);
});

// Felia 3.Bw-13 (recenzia lui 3.Bw-12): fereastra de 10 minute și reîmprospătarea între loturi.
const MIN = 60 * 1000;
const urcariRamase = async (): Promise<string[]> => (await db.collection('conturi/ana/urcariProiecte').get()).docs.map((d) => d.id);

test('o urcare lentă (o parte la 9 minute, 36 de minute în total) rămâne proaspătă și se încheie', async () => {
  const lim = BUG({ deschise: 2 });
  const sch = schelet(1);
  const fs = [fis(11, 900), fis(12, 900), fis(13, 900)];
  const a = await incepe('ana', null, 0, sch, fs, 'a', lim);
  if (a.stare !== 'urca') throw new Error('conflict');
  for (const [i, x] of [sch, ...fs].entries()) {
    if (i > 0) ceas += 9 * MIN;
    await fa('ana', cereriTrimite(a.urcare, [x])[0]!, lim);
  }
  ceas += 9 * MIN - 5000;
  const b = await incepe('ana', null, 0, schelet(2), [], 'b', lim);
  if (b.stare !== 'urca') throw new Error('conflict');
  await incepe('ana', null, 0, schelet(3), [], 'c', lim);
  const r = await urcariRamase();
  assert.ok(r.includes(a.urcare) && !r.includes(b.urcare), 'B pleacă, A rămâne');
  assert.equal((await incheie('ana', a.urcare, lim)).stare, 'pusa');
});

for (const [eticheta, dupa, pleacaA] of [['9:59', 10 * MIN - 1000, false], ['10:05', 10 * MIN + 5000, true]] as const) {
  test(`granița celor 10 minute: A a scris acum ${eticheta}, B (mai veche) acum un minut; pleacă ${pleacaA ? 'A' : 'B'}`, async () => {
    const lim = BUG({ deschise: 2 });
    const b = await incepe('ana', null, 0, schelet(2), [fis(21, 900)], 'b', lim);
    const schA = schelet(1);
    const a = await incepe('ana', null, 0, schA, [], 'a', lim);
    if (a.stare !== 'urca' || b.stare !== 'urca') throw new Error('conflict');
    const tA = ceas += 1000;
    await trateazaProiectele(db, fisiere, 'ana', cereriTrimite(a.urcare, [schA])[0], new Date(tA), lim);
    ceas = tA + dupa - 61_000;
    await trateazaProiectele(db, fisiere, 'ana', cereriTrimite(b.urcare, [schelet(2)])[0], new Date(ceas), lim);
    ceas = tA + dupa - 1000; // `incepe` face ceas += 1000
    await incepe('ana', null, 0, schelet(3), [], 'c', lim);
    const r = await urcariRamase();
    assert.equal(r.includes(a.urcare), !pleacaA, 'A');
    assert.equal(r.includes(b.urcare), pleacaA, 'B');
  });
}

test('fereastra la plafon e cea a marcajului (schimbată de probe o dată pentru amândouă)', async () => {
  const lim = BUG({ deschise: 2, scriereMaxMs: 500 });
  const schA = schelet(1);
  const a = await incepe('ana', null, 0, schA, [fis(11, 900)], 'a', lim);
  if (a.stare !== 'urca') throw new Error('conflict');
  await fa('ana', cereriTrimite(a.urcare, [schA])[0]!, lim);
  const b = await incepe('ana', null, 0, schelet(2), [], 'b', lim);
  if (b.stare !== 'urca') throw new Error('conflict');
  await incepe('ana', null, 0, schelet(3), [], 'c', lim);
  const r = await urcariRamase();
  assert.ok(!r.includes(a.urcare) && r.includes(b.urcare), 'A, scrisă de peste 500 ms, e inactivă');
});

test('exact 5 000 de părți într-o cerere trec de plafon (refuzul vine de la urcare)', async () => {
  const parti = Array.from({ length: PARTI_TRIMISE_MAX }, (_, i) => ({ sha256: i.toString(16).padStart(64, '0'), marime: 3, n: 0, date: 'AAAA' }));
  assert.deepEqual(await refuz(fa('ana', { actiune: 'trimite', urcare: 'u', parti })), { refuz: 'intrerupta' });
});

// Felia 3.Bw-14 (recenzia lui 3.Bw-13): fereastra schimbată e aceeași și pentru marcajele în drum, și pentru încheierea moartă.
test('fereastra plafonului judecă și marcajele în drum: unul vechi nu ține urcarea în `scoase`', async () => {
  const lim = BUG({ deschise: 1, scriereMaxMs: 500 });
  const a = await incepe('ana', null, 0, schelet(1), [], 'a', lim);
  if (a.stare !== 'urca') throw new Error('conflict');
  await db.doc(`conturi/ana/urcariProiecte/${a.urcare}`).update({ 'scrieri.x': ceas });
  ceas += 5000;
  await incepe('ana', null, 0, schelet(2), [], 'b', lim);
  const m = await db.doc('curatareProiecte/ana').get();
  assert.ok(!((m.get('scoase') ?? []) as string[]).includes(a.urcare), JSON.stringify(m.data()));
});

test('fereastra plafonului judecă și încheierea moartă: pleacă ea, nu cea inactivă mai veche', async () => {
  const lim = BUG({ deschise: 2, scriereMaxMs: 500 });
  const b = await incepe('ana', null, 0, schelet(2), [], 'b', lim);
  const a = await incepe('ana', null, 0, schelet(1), [], 'a', lim);
  if (a.stare !== 'urca' || b.stare !== 'urca') throw new Error('conflict');
  await db.doc(`conturi/ana/urcariProiecte/${a.urcare}`).update({ incheiere: true, incheiereLa: Timestamp.fromMillis(ceas) });
  ceas += 5000;
  await incepe('ana', null, 0, schelet(3), [], 'c', lim);
  const r = await urcariRamase();
  assert.ok(!r.includes(a.urcare) && r.includes(b.urcare), JSON.stringify(r));
});

