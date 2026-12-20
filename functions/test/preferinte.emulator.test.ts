import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { ZI_MS } from '../../shared/conturi.ts';
import { OCTETI_PREFERINTE, type RaspunsCitestePreferinte, type RaspunsScriePreferinte } from '../../shared/preferinte.ts';
import type { RaspunsSetariAplicatie } from '../../shared/setariAplicatie.ts';
import { COLECTIE_AUDIT } from '../src/audit.ts';
import { trateazaPreferintele } from '../src/preferinte/actiuni.ts';

/**
 * Setările aplicației în cont (ADR 0330, întrebarea 14a, felia 10.4↑g) pe emulatorul Firestore: callable-ul `preferinte`
 * cere omul și contul deschis; citirea merge fără capabilitatea `cloud` (proba trecută, contul dezactivat), scrierea nu;
 * scrierea cere versiunea văzută (altfel ciocnire, cu ce e în cont); textul rămâne neatins; plafonul; cererile greșite nu
 * scriu nimic; alt cont nu vede setările.
 *
 * Din 28.9↑e (ADR 0295, alegerea 3b), și „Mașina mea”, cu cheia `masina`: un document al ei, lângă al cotelor, cu plafonul
 * ei (`$$`-ul ținut poate avea 20 000 de caractere).
 *
 * Din 10.4↑l, citirea întoarce și setările aplicației hotărâte de owner (`setari/aplicatie`: pragul de zoom al cotelor), iar
 * owner-ul le scrie cu acțiunea `aplicatie`, pe versiunea văzută, cu auditul.
 */

const PROIECT = 'demo-cncvs2';
const gazda = process.env['FIRESTORE_EMULATOR_HOST'];
if (!gazda) throw new Error('FIRESTORE_EMULATOR_HOST lipsește: testele rulează prin npm run test:emulator');
process.env['GCLOUD_PROJECT'] ??= PROIECT;
if (getApps().length === 0) initializeApp({ projectId: PROIECT });
const db = getFirestore();

const T0 = new Date(Date.UTC(2026, 10, 26, 21, 0));

beforeEach(async () => {
  assert.equal((await fetch(`http://${gazda}/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' })).status, 200);
  await db.doc('staff/own').set({ rol: 'owner' });
  await db.doc('roluri/suport').set({ nume: 'Suport', permisiuni: ['tichete.raspunde', 'conturi.administreaza'] });
  await db.doc('staff/sup').set({ rol: 'suport' });
  await db.doc('conturi/ana').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() + 10 * ZI_MS) });
  await db.doc('conturi/bob').set({ plan: 'gratuit', probaPana: Timestamp.fromMillis(T0.getTime() - 30 * ZI_MS) });
  await db.doc('conturi/exp').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() - ZI_MS) });
  await db.doc('conturi/dez').set({ plan: 'dezactivat', probaPana: Timestamp.fromMillis(T0.getTime() + 10 * ZI_MS) });
  await db.doc('conturi/own').set({ plan: 'proba', probaPana: Timestamp.fromMillis(T0.getTime() - ZI_MS) });
});

const cod = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
    return 'fără eroare';
  } catch (e) {
    return e instanceof HttpsError ? e.code : `altceva: ${String(e)}`;
  }
};

/** Setările aplicației cât nu le-a scris owner-ul: implicitele. */
const APL = { pragZoomCote: 6 };
const aplicatie = (uid: string | null, setari: unknown, versiune: unknown) =>
  trateazaPreferintele(db, uid, { actiune: 'aplicatie', setari, versiune }, T0) as Promise<RaspunsSetariAplicatie>;
const audit = async () => (await db.collection(COLECTIE_AUDIT).orderBy('cand').get()).docs.map((d) => d.data());

const COTE = JSON.stringify({ v: 1, cifre: { unitate: 'mm', zecimale: 2, separator: 'virgula' }, nou: { camp: 'pe care serverul nu-l știe' } });
const citeste = (uid: string) => trateazaPreferintele(db, uid, { actiune: 'citeste', cheie: 'cote' }, T0) as Promise<RaspunsCitestePreferinte>;
const scrie = (uid: string, vazuta: number, json = COTE) => trateazaPreferintele(db, uid, { actiune: 'scrie', cheie: 'cote', vazuta, json }, T0) as Promise<RaspunsScriePreferinte>;
const exista = async (uid: string): Promise<boolean> => (await db.doc(`conturi/${uid}/preferinte/cote`).get()).exists;

test('fără om, fără cont deschis, cerere greșită: refuzat, fără nicio scriere', async () => {
  assert.equal(await cod(trateazaPreferintele(db, null, { actiune: 'citeste', cheie: 'cote' }, T0)), 'unauthenticated');
  assert.equal(await cod(trateazaPreferintele(db, 'necunoscut', { actiune: 'citeste', cheie: 'cote' }, T0)), 'failed-precondition');
  assert.equal(await cod(trateazaPreferintele(db, 'necunoscut', { actiune: 'scrie', cheie: 'cote', vazuta: 0, json: COTE }, T0)), 'failed-precondition');
  const rele: unknown[] = [
    null, 'citeste', [], { actiune: 'citeste' }, { actiune: 'citeste', cheie: 'freze' }, { actiune: 'citeste', cheie: '__proto__' },
    { actiune: 'zboara', cheie: 'cote' },
    { actiune: 'scrie', cheie: 'cote', json: COTE },
    { actiune: 'scrie', cheie: 'cote', vazuta: -1, json: COTE },
    { actiune: 'scrie', cheie: 'cote', vazuta: 1.5, json: COTE },
    { actiune: 'scrie', cheie: 'cote', vazuta: 0 },
    { actiune: 'scrie', cheie: 'cote', vazuta: 0, json: '[1]' },
    { actiune: 'scrie', cheie: 'cote', vazuta: 0, json: 'null' },
    { actiune: 'scrie', cheie: 'cote', vazuta: 0, json: '{' },
    { actiune: 'scrie', cheie: 'cote', vazuta: 0, json: { v: 1 } },
    { actiune: 'scrie', cheie: 'cote', vazuta: 0, json: JSON.stringify({ x: 'ă'.repeat(OCTETI_PREFERINTE.cote / 2) }) },
  ];
  for (const r of rele) assert.equal(await cod(trateazaPreferintele(db, 'ana', r, T0)), 'invalid-argument', JSON.stringify(r)?.slice(0, 80));
  assert.equal(await exista('ana'), false);
});

test('prima citire: versiunea 0, nimic; scrisă (cu versiunea văzută 0), citirea dă textul neatins, la versiunea 1', async () => {
  assert.deepEqual(await citeste('ana'), { ok: true, versiune: 0, json: null, poateScrie: true, aplicatie: APL });
  assert.deepEqual(await scrie('ana', 0), { ok: true, stare: 'scrisa', versiune: 1 });
  assert.deepEqual(await citeste('ana'), { ok: true, versiune: 1, json: COTE, poateScrie: true, aplicatie: APL });
  const alt = JSON.stringify({ v: 1, cifre: { unitate: 'inch' } });
  assert.deepEqual(await scrie('ana', 1, alt), { ok: true, stare: 'scrisa', versiune: 2 });
  assert.deepEqual(await citeste('ana'), { ok: true, versiune: 2, json: alt, poateScrie: true, aplicatie: APL });
  // Alt cont nu le vede.
  assert.deepEqual(await citeste('bob'), { ok: true, versiune: 0, json: null, poateScrie: true, aplicatie: APL });
});

test('ciocnirea: cu altă versiune decât cea din cont, nimic nu se scrie, iar răspunsul dă ce e în cont', async () => {
  await scrie('ana', 0);
  assert.deepEqual(await scrie('ana', 0, '{"v":1}'), { ok: true, stare: 'conflict', versiune: 1, json: COTE });
  assert.deepEqual(await scrie('ana', 7, '{"v":1}'), { ok: true, stare: 'conflict', versiune: 1, json: COTE });
  assert.deepEqual(await citeste('ana'), { ok: true, versiune: 1, json: COTE, poateScrie: true, aplicatie: APL });
  // Pe un cont fără setări, o versiune văzută peste 0 e tot o ciocnire.
  assert.deepEqual(await scrie('bob', 3), { ok: true, stare: 'conflict', versiune: 0, json: null });
  assert.equal(await exista('bob'), false);
});

test('fără capabilitatea `cloud` (proba trecută, contul dezactivat): citirea merge, scrierea e refuzată; personalul scrie', async () => {
  await db.doc('conturi/exp/preferinte/cote').set({ versiune: 4, json: COTE });
  assert.deepEqual(await citeste('exp'), { ok: true, versiune: 4, json: COTE, poateScrie: false, aplicatie: APL });
  assert.equal(await cod(scrie('exp', 4, '{"v":1}')), 'permission-denied');
  assert.deepEqual(await citeste('exp'), { ok: true, versiune: 4, json: COTE, poateScrie: false, aplicatie: APL });
  assert.equal((await citeste('dez')).poateScrie, false);
  assert.equal(await cod(scrie('dez', 0)), 'permission-denied');
  assert.equal(await exista('dez'), false);
  // Owner-ul, cu proba trecută: personalul are planul lui, cu `cloud`.
  assert.deepEqual(await scrie('own', 0), { ok: true, stare: 'scrisa', versiune: 1 });
});

test('documentul din cont: versiunea, textul și momentul scrierii; un câmp stricat în cont se citește ca versiunea 0, fără text', async () => {
  await scrie('ana', 0);
  const d = (await db.doc('conturi/ana/preferinte/cote').get()).data();
  assert.equal(d?.['versiune'], 1);
  assert.equal(d?.['json'], COTE);
  assert.ok(d?.['schimbatLa'] instanceof Timestamp);
  assert.equal((d?.['schimbatLa'] as Timestamp).toMillis(), T0.getTime());
  await db.doc('conturi/bob/preferinte/cote').set({ versiune: 'trei', json: 7 });
  assert.deepEqual(await citeste('bob'), { ok: true, versiune: 0, json: null, poateScrie: true, aplicatie: APL });
  // O versiune bună cu un text stricat: tot versiunea 0, fără text; scrierea cu versiunea văzută 0 îl înlocuiește.
  await db.doc('conturi/bob/preferinte/cote').set({ versiune: 3, json: 7 });
  assert.deepEqual(await citeste('bob'), { ok: true, versiune: 0, json: null, poateScrie: true, aplicatie: APL });
  assert.deepEqual(await scrie('bob', 0), { ok: true, stare: 'scrisa', versiune: 1 });
});

test('setările aplicației: implicitele până le scrie owner-ul; scrise pe versiunea văzută, cu auditul, le primește orice cont la citire', async () => {
  assert.deepEqual((await citeste('ana')).aplicatie, { pragZoomCote: 6 });
  assert.equal((await db.doc('setari/aplicatie').get()).exists, false);
  assert.deepEqual(await aplicatie('own', { pragZoomCote: 8 }, 0), { ok: true, schimbat: true, versiune: 1 });
  const d = (await db.doc('setari/aplicatie').get()).data();
  assert.deepEqual({ schema: d?.['schema'], prag: d?.['pragZoomCote'], versiune: d?.['versiune'], de: d?.['modificatDe'] }, { schema: 1, prag: 8, versiune: 1, de: 'own' });
  assert.equal((d?.['modificatLa'] as Timestamp).toMillis(), T0.getTime());
  // Orice cont deschis le primește, și unul fără `cloud`.
  assert.deepEqual((await citeste('ana')).aplicatie, { pragZoomCote: 8 });
  assert.deepEqual(await citeste('exp'), { ok: true, versiune: 0, json: null, poateScrie: false, aplicatie: { pragZoomCote: 8 } });
  // Aceleași valori: nimic scris, aceeași versiune, niciun rând nou de audit.
  assert.deepEqual(await aplicatie('own', { pragZoomCote: 8 }, 1), { ok: true, schimbat: false, versiune: 1 });
  // O oră mai târziu, altă valoare: auditul se citește în ordinea lui `cand`.
  const T1 = new Date(T0.getTime() + 3_600_000);
  assert.deepEqual(await trateazaPreferintele(db, 'own', { actiune: 'aplicatie', setari: { pragZoomCote: 12.5 }, versiune: 1 }, T1), { ok: true, schimbat: true, versiune: 2 });
  assert.deepEqual((await citeste('bob')).aplicatie, { pragZoomCote: 12.5 });
  assert.deepEqual((await audit()).map((x) => [x['cine'], x['rol'], x['actiune'], x['tinta'], x['inainte'], x['dupa']]), [
    ['own', 'owner', 'setari.aplicatie', 'setari/aplicatie', null, { pragZoomCote: 8 }],
    ['own', 'owner', 'setari.aplicatie', 'setari/aplicatie', { pragZoomCote: 8 }, { pragZoomCote: 12.5 }],
  ]);
});

test('setările aplicației: doar owner-ul le scrie; versiunea văzută greșită și cererile rele nu scriu nimic', async () => {
  assert.equal(await cod(aplicatie(null, { pragZoomCote: 8 }, 0)), 'unauthenticated');
  assert.equal(await cod(aplicatie('ana', { pragZoomCote: 8 }, 0)), 'permission-denied');
  // Personalul fără rolul de owner, chiar cu administrarea conturilor: tot refuzat.
  assert.equal(await cod(aplicatie('sup', { pragZoomCote: 8 }, 0)), 'permission-denied');
  for (const [setari, versiune] of [[{ pragZoomCote: 0 }, 0], [{ pragZoomCote: 101 }, 0], [{ pragZoomCote: 7.25 }, 0], [{ pragZoomCote: '8' }, 0], [{}, 0],
    [{ pragZoomCote: 8, altceva: 1 }, 0], [{ pragZoomCote: 8 }, -1], [{ pragZoomCote: 8 }, 1.5], [{ pragZoomCote: 8 }, undefined], [null, 0]] as const) {
    assert.equal(await cod(aplicatie('own', setari, versiune)), 'invalid-argument', JSON.stringify([setari, versiune]));
  }
  // Altă versiune decât cea de pe server: refuzat, cu reîncărcarea cerută.
  assert.equal(await cod(aplicatie('own', { pragZoomCote: 8 }, 3)), 'failed-precondition');
  assert.equal((await db.doc('setari/aplicatie').get()).exists, false);
  assert.equal((await audit()).length, 0);
  await aplicatie('own', { pragZoomCote: 8 }, 0);
  assert.equal(await cod(aplicatie('own', { pragZoomCote: 9 }, 0)), 'failed-precondition');
  assert.deepEqual((await citeste('ana')).aplicatie, { pragZoomCote: 8 });
});

test('setările aplicației stricate pe server se citesc ca implicitele; owner-ul le scrie peste, pe versiunea lor', async () => {
  await db.doc('setari/aplicatie').set({ schema: 1, pragZoomCote: 'mare', versiune: 4 });
  assert.deepEqual((await citeste('ana')).aplicatie, { pragZoomCote: 6 });
  assert.deepEqual(await aplicatie('own', { pragZoomCote: 10 }, 4), { ok: true, schimbat: true, versiune: 5 });
  assert.deepEqual((await citeste('ana')).aplicatie, { pragZoomCote: 10 });
});

const MASINA = JSON.stringify({ v: 1, post: 'grblhal', unitati: 'mm', aer: { zSigur: '12', parcare: 'nu', x: '0', y: '0' }, setari: '$110=3000' });
const citesteMasina = (uid: string) => trateazaPreferintele(db, uid, { actiune: 'citeste', cheie: 'masina' }, T0) as Promise<RaspunsCitestePreferinte>;
const scrieMasina = (uid: string, vazuta: number, json = MASINA) =>
  trateazaPreferintele(db, uid, { actiune: 'scrie', cheie: 'masina', vazuta, json }, T0) as Promise<RaspunsScriePreferinte>;

test('„Mașina mea” (felia 28.9↑e): cheia `masina`, un document al ei, cu versiunea ei, lângă al cotelor', async () => {
  assert.deepEqual(await citesteMasina('ana'), { ok: true, versiune: 0, json: null, poateScrie: true, aplicatie: APL });
  await scrie('ana', 0);
  assert.deepEqual(await scrieMasina('ana', 0), { ok: true, stare: 'scrisa', versiune: 1 });
  assert.deepEqual(await citesteMasina('ana'), { ok: true, versiune: 1, json: MASINA, poateScrie: true, aplicatie: APL });
  assert.equal((await db.doc('conturi/ana/preferinte/masina').get()).data()?.['json'], MASINA);
  // Al cotelor, neatins; ciocnirea, pe versiunea mașinii.
  assert.deepEqual(await citeste('ana'), { ok: true, versiune: 1, json: COTE, poateScrie: true, aplicatie: APL });
  assert.deepEqual(await scrieMasina('ana', 0, '{"v":1}'), { ok: true, stare: 'conflict', versiune: 1, json: MASINA });
  // Fără `cloud`: se citește, nu se scrie.
  assert.equal(await cod(scrieMasina('exp', 0)), 'permission-denied');
  assert.equal((await db.doc('conturi/exp/preferinte/masina').get()).exists, false);
});

test('„Mașina mea”: plafonul cheii `masina` primește un `$$` lung, peste cel al cotelor; peste plafonul ei, refuzat', async () => {
  const lung = JSON.stringify({ v: 1, setari: '\u0001'.repeat(20_000) });
  assert.ok(new TextEncoder().encode(lung).length > OCTETI_PREFERINTE.cote);
  assert.deepEqual(await scrieMasina('ana', 0, lung), { ok: true, stare: 'scrisa', versiune: 1 });
  assert.equal((await citesteMasina('ana')).json, lung);
  assert.equal(await cod(scrie('ana', 0, lung)), 'invalid-argument');
  const preaMult = JSON.stringify({ v: 1, setari: 'a'.repeat(OCTETI_PREFERINTE.masina) });
  assert.equal(await cod(scrieMasina('ana', 1, preaMult)), 'invalid-argument');
  assert.equal((await citesteMasina('ana')).versiune, 1);
});
