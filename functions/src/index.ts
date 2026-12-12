/**
 * Funcțiile aplicației noi (codebase-ul `cncvs2`, ADR 0039). Cele ale aplicației vechi stau în codebase-ul `default` și nu
 * se ating de aici: publicarea numește mereu `functions:cncvs2`.
 */
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { onCall, onRequest } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { createRequire } from 'node:module';
import { JOBURI, type NumeJob } from '../../shared/joburi.ts';
import { pornesteBackup, verificaBackup as verifica, type ClientExport } from './joburi/backup.ts';
import { cuMarcaj } from './joburi/marcaj.ts';
import { pastreazaTichetele } from './joburi/pastrare.ts';
import { fisiereDin, type Fisiere } from './fisiere.ts';
import { trateazaRaportClient } from './erori/client.ts';
import { marcheazaEroarea as marcheaza } from './erori/marcheaza.ts';
import { acceptaInvitatia as accepta, administreazaPersonalul as administreaza } from './personal/actiuni.ts';
import { trateazaSugestia } from './sugestii/actiuni.ts';
import { trateazaTichetul } from './tichete/actiuni.ts';
import { trateazaUtilizarea } from './utilizare/actiuni.ts';
import { agregaUtilizarea as agregaUtilizareaZilnic } from './utilizare/agregare.ts';
import { agregaVenituri as agregaVenituriZilnic } from './abonamente/venituri.ts';
import { trateazaContul } from './conturi/actiuni.ts';
import { administreazaConturile as administreazaConturi } from './conturi/admin.ts';
import { trateazaFrezele } from './freze/actiuni.ts';
import { trateazaPreferintele } from './preferinte/actiuni.ts';
import { trateazaProiectele } from './proiecte/actiuni.ts';
import { curataProiectele as curataProiecteleNoaptea } from './proiecte/curatare.ts';
import { trateazaAbonamentele } from './abonamente/actiuni.ts';
import { trateazaWebhook } from './abonamente/webhook.ts';
import { trateazaAbonamentul } from './abonamente/plata.ts';
import { instantaDinProiect } from './instanta.ts';
import { memorieNoua, trateazaFonturiGoogle } from './fonturi/google.ts';
import { REGIUNI } from './regiuni.ts';

initializeApp();

/**
 * Erorile din browser (ADR 0039 §5): App Check impus, fără cont cerut, plafon de rată, răspuns `{ ok }`.
 * Invocarea publică (IAM) o pune firebase-tools doar la CREAREA unui callable, nu la actualizare: un callable a cărui
 * creare a picat la construcție rămâne cu 403 de la frontul Google până e șters și creat din nou (măsurat pe 16.10).
 */
export const logClientError = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 5, memory: '256MiB', timeoutSeconds: 20 },
  async (cerere) => {
    const antet = cerere.rawRequest.headers['x-forwarded-for'];
    return trateazaRaportClient(getFirestore(), cerere.data, {
      uid: cerere.auth?.uid ?? null,
      xff: Array.isArray(antet) ? antet.join(',') : antet,
      ip: cerere.rawRequest.ip,
    });
  },
);

/** „Rezolvat” / „Redeschide” pe un grup de erori (ADR 0040 §4): personalul, cu auditul în aceeași tranzacție. */
export const marcheazaEroarea = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 2, memory: '256MiB', timeoutSeconds: 20 },
  async (cerere) => marcheaza(getFirestore(), cerere.auth?.uid ?? null, cerere.data),
);

/**
 * Personalul (ADR 0049): rolurile custom, invitațiile, conturile create de owner, rolul și scoaterea; doar owner-ul,
 * cu auditul în tranzacția fiecărei acțiuni.
 */
export const administreazaPersonalul = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 2, memory: '256MiB', timeoutSeconds: 30 },
  async (cerere) => administreaza(getFirestore(), getAuth(), cerere.auth?.uid ?? null, cerere.data),
);

/** Invitația pe e-mail (ADR 0049 §4): omul logat cu adresa invitată și verificată intră în personal. */
export const acceptaInvitatia = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 2, memory: '256MiB', timeoutSeconds: 20 },
  async (cerere) => accepta(getFirestore(), cerere.auth?.uid ?? null, cerere.auth?.token ?? null),
);

/**
 * Sugestiile personalului (ADR 0107): scrierea și editarea (autorul, cu `sugestii.scrie`), decizia (doar owner-ul), cu
 * auditul în tranzacția fiecărei acțiuni.
 */
export const sugestii = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 2, memory: '256MiB', timeoutSeconds: 20 },
  async (cerere) => trateazaSugestia(getFirestore(), cerere.auth?.uid ?? null, cerere.auth?.token ?? null, cerere.data),
);

let fisiereProiect: Fisiere | undefined;
/** Fișierele serverului, în bucket-ul implicit al proiectului (din `FIREBASE_CONFIG`), create la prima cerere. */
function fisiere(): Fisiere {
  fisiereProiect ??= fisiereDin(getStorage().bucket());
  return fisiereProiect;
}

/**
 * Raportările clienților (tichetele, ADR 0116 §C): raportarea din editor (contul deschis sau personalul, cel mult 10 pe zi),
 * raportările omului și citirea răspunsurilor, răspunsul și starea (personalul cu `tichete.raspunde`), cu auditul în tranzacție.
 * Proiectul atașat (felia 15.B↑b) vine în cerere (cel mult ~14 MB, sub plafonul de 32 MiB al Cloud Run) și pleacă la fel:
 * memoria (base64, gzip, JSON-ul despachetat, cu ~130 MB măsurați pe Node la plafon) și timpul unei conexiuni lente.
 */
export const tichete = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 2, memory: '512MiB', timeoutSeconds: 120 },
  async (cerere) => trateazaTichetul(getFirestore(), fisiere(), cerere.auth?.uid ?? null, cerere.auth?.token ?? null, cerere.data),
);

/**
 * Contul clientului (ADR 0116): deschiderea (contul nou, cu proba de 14 zile, la prima logare cu adresa verificată; dreptul
 * de acces calculat aici, la fiecare deschidere) și numele afișat, cu auditul în tranzacție.
 */
export const cont = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 5, memory: '256MiB', timeoutSeconds: 20 },
  async (cerere) => trateazaContul(getFirestore(), cerere.auth?.uid ?? null, cerere.auth?.token ?? null, cerere.data),
);

/**
 * Fila Utilizatori și fila Setări (ADR 0116 §19, §20): planul unui cont (cu `conturi.administreaza`), pe planul văzut, și
 * setările conturilor (doar owner-ul), cu auditul în tranzacția fiecărei acțiuni.
 */
export const administreazaConturile = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 2, memory: '256MiB', timeoutSeconds: 20 },
  async (cerere) => administreazaConturi(getFirestore(), cerere.auth?.uid ?? null, cerere.data),
);

/**
 * Utilizarea aplicației (ADR 0262): loturile editorului (contul deschis sau personalul, după lista albă, cel mult
 * `LOTURI_PE_ORA` pe cont și pe oră) și setările din fila Setări (doar owner-ul, cu auditul în tranzacție).
 */
export const utilizare = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 5, memory: '256MiB', timeoutSeconds: 20 },
  async (cerere) => trateazaUtilizarea(getFirestore(), cerere.auth?.uid ?? null, cerere.data),
);

/**
 * Biblioteca de freze în cont (ADR 0300 §7, felia 16.A↑c): lista schimbărilor de la versiunea știută (contul deschis),
 * scrierea și ștergerea cu versiunea văzută (cu capabilitatea `cloud` a planului), sub plafoanele contului.
 */
export const freze = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 5, memory: '256MiB', timeoutSeconds: 30 },
  async (cerere) => trateazaFrezele(getFirestore(), cerere.auth?.uid ?? null, cerere.data),
);

/**
 * Setările aplicației în cont (ADR 0330, întrebarea 14a, felia 10.4↑g): citirea (contul deschis) și scrierea cu versiunea
 * văzută (cu capabilitatea `cloud` a planului). Acum, doar setările cotelor.
 */
export const preferinte = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 5, memory: '256MiB', timeoutSeconds: 20 },
  async (cerere) => trateazaPreferintele(getFirestore(), cerere.auth?.uid ?? null, cerere.data),
);

/**
 * Proiectele în cont (ADR 0371, felia 15.C↑e-1): lista (contul deschis), urcarea unei versiuni în părți și coborârea ei
 * (fișierele o singură dată pe cont, verificate pe amprentă), cu capabilitatea `cloud` a planului pentru scriere, sub
 * plafoanele contului. O cerere duce sau aduce cel mult 6 MiB de părți (~8 MiB în base64, sub plafonul de 32 MiB al Cloud
 * Run); încheierea citește la rând părțile fișierelor mari, deci memoria și timpul sunt cele ale unui fișier de 128 MiB.
 */
export const proiecte = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 5, memory: '1GiB', timeoutSeconds: 300 },
  async (cerere) => trateazaProiectele(getFirestore(), fisiere(), cerere.auth?.uid ?? null, cerere.data),
);

/**
 * Catalogul abonamentelor (ADR 0400 §G, felia 29.A↑b-2): citit și scris din admin, de owner și de cine are
 * `abonamente.administreaza`, pe versiunea văzută, cu auditul. Deocamdată fără Stripe (fără cheie, Q5 a): catalogul se
 * scrie fără id-uri, iar schimbările care cer pași în Stripe se țin „de reluat”; legătura cu Stripe (cheia din Secret
 * Manager) vine în 29.A↑b-3, după ce owner-ul pune secretul.
 */
export const administreazaAbonamentele = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 3, memory: '256MiB', timeoutSeconds: 60 },
  async (cerere) => trateazaAbonamentele(getFirestore(), cerere.auth?.uid ?? null, cerere.data),
);

/**
 * Abonamentul omului (ADR 0400 §B 4, felia 29.A↑c): catalogul pentru panoul „Abonamentul…”, plata (Checkout, cu prețul ales
 * aici din catalog) și portalul clientului. Fără cheia Stripe încă (29.A↑b-3): catalogul se arată, plata e „indisponibilă”.
 */
export const abonament = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 5, memory: '256MiB', timeoutSeconds: 30 },
  async (cerere) => {
    const origine = cerere.rawRequest.headers.origin;
    return trateazaAbonamentul(getFirestore(), cerere.auth?.uid ?? null, cerere.auth?.token ?? null, cerere.data, {
      stripe: null, origine: typeof origine === 'string' ? origine : undefined, instanta: instantaDinProiect(), acum: new Date(),
    });
  },
);

/**
 * Webhook-ul Stripe (ADR 0400 §B 5, felia 29.A↑c): public (îl cheamă Stripe), cu semnătura verificată pe corpul brut,
 * fiecare eveniment o singură dată, abonamentul citit din Stripe și scris în `conturi/{uid}`, cu dreptul. Fără secret și fără
 * cheia Stripe încă: răspunde 503, deci Stripe reia evenimentele după ce owner-ul le pune; secretul vine din Secret Manager
 * în 29.A↑b-3 (un secret declarat înainte să existe ar opri publicarea funcțiilor).
 */
export const stripeWebhook = onRequest(
  { region: REGIUNI.callable, invoker: 'public', maxInstances: 5, memory: '256MiB', timeoutSeconds: 30 },
  async (cerere, raspuns) => {
    if (cerere.method !== 'POST') {
      raspuns.status(405).send('');
      return;
    }
    const antet = cerere.headers['stripe-signature'];
    const r = await trateazaWebhook(getFirestore(), { corp: cerere.rawBody, antet: Array.isArray(antet) ? antet[0] : antet }, {
      secret: process.env['STRIPE_WEBHOOK_SECRET'] ?? null, stripe: null, acum: new Date(),
    });
    raspuns.status(r.status).type('application/json').send(r.corp);
  },
);

const memorieGoogle = memorieNoua();

/**
 * Google Fonts (ADR 0106 §4): catalogul și adresa TTF a unei variante, fără cheie API (metadatele publice și CSS API v2,
 * cerute de aici, unde CORS-ul și agentul nu mai opresc); App Check impus, fără cont cerut. Fontul îl descarcă browserul.
 */
export const fonturiGoogle = onCall(
  { region: REGIUNI.callable, enforceAppCheck: true, maxInstances: 5, memory: '256MiB', timeoutSeconds: 30 },
  async (cerere) => trateazaFonturiGoogle(cerere.data, { cere: fetch, acum: Date.now }, memorieGoogle),
);

/* ── Joburile programate (ADR 0041), fiecare cu marcajul lui de rulare ─────────────────────────────────────────────── */

function definitie(nume: NumeJob): (typeof JOBURI)[number] {
  const d = JOBURI.find((j) => j.nume === nume);
  if (!d) throw new Error(`jobul ${nume} nu e în JOBURI`);
  return d;
}

let client: ClientExport | undefined;
/**
 * Clientul de export al Firestore, creat la prima rulare (nu la încărcarea funcțiilor). Prin `require`: pachetul e
 * CommonJS, iar `import { v1 }` trece de tipuri, dar cade la rulare în ESM (`v1` nu e export numit; prins de emulator).
 */
function clientExport(): ClientExport {
  const { v1 } = createRequire(import.meta.url)('@google-cloud/firestore') as typeof import('@google-cloud/firestore');
  client ??= new v1.FirestoreAdminClient() as unknown as ClientExport;
  return client;
}

/**
 * Contul joburilor de backup (ADR 0044): parametrul `SA_BACKUP`, rezolvat de firebase-tools din `functions/.env.<proiect>` la
 * publicare. Nu `process.env`: analiza funcțiilor nu primește valorile din `.env` (doar pe cele ale Firebase), deci joburile
 * rămâneau pe contul implicit (măsurat pe 18.10, după prima rulare a workflow-ului). Gol = contul implicit (firebase-tools
 * face dintr-un cont gol `null`). Forma valorilor din repo o păzește `test/unit/joburi.test.ts`.
 */
const contBackup = { serviceAccount: defineString('SA_BACKUP', { default: '', description: 'Contul de serviciu al joburilor de backup (ADR 0044); gol = contul implicit.' }) };

const backup = definitie('backupZilnic');
/** Exportul zilnic al bazei, la 03:00 (ora României), în `BUCKET_BACKUP` (din `functions/.env.<proiect>`). */
export const backupZilnic = onSchedule(
  { ...contBackup, schedule: backup.programare, timeZone: backup.fus, region: REGIUNI.job, timeoutSeconds: backup.timeoutSecunde, retryCount: 0, memory: '256MiB' },
  async () => {
    await cuMarcaj(getFirestore(), backup.nume, () => pornesteBackup(clientExport(), process.env['BUCKET_BACKUP'], process.env['GCLOUD_PROJECT'] ?? '', new Date()));
  },
);

const pastrare = definitie('pastrareTichete');
/**
 * Păstrarea tichetelor (ADR 0116 §16), la 04:00: tichetele rezolvate de mai mult de `zilePastrareTichete` (fila Setări), cu
 * poza și proiectul lor, și fișierele rămase fără tichet. Pe contul implicit al funcțiilor (șterge din Firestore și Storage).
 */
export const pastrareTichete = onSchedule(
  { schedule: pastrare.programare, timeZone: pastrare.fus, region: REGIUNI.job, timeoutSeconds: pastrare.timeoutSecunde, retryCount: 0, memory: '256MiB' },
  async () => {
    await cuMarcaj(getFirestore(), pastrare.nume, () => pastreazaTichetele(getFirestore(), fisiere(), new Date()));
  },
);

const agregare = definitie('agregaUtilizarea');
/**
 * Sumele zilei ale utilizării aplicației (ADR 0262 §5, felia A.9a), la 02:30: ieri și alaltăieri, din loturile primite atunci,
 * în `utilizareZi/{zi}`. Pe contul implicit al funcțiilor (citește loturile, scrie sumele).
 */
export const agregaUtilizarea = onSchedule(
  { schedule: agregare.programare, timeZone: agregare.fus, region: REGIUNI.job, timeoutSeconds: agregare.timeoutSecunde, retryCount: 0, memory: '512MiB' },
  async () => {
    await cuMarcaj(getFirestore(), agregare.nume, () => agregaUtilizareaZilnic(getFirestore(), new Date()));
  },
);

const venituri = definitie('agregaVenituri');
/**
 * Sumele veniturilor (ADR 0400 §E 13, felia 29.A↑f-1), la 02:45: abonamentele ținute în conturi (scrise de webhook) și
 * catalogul, în `venituriZi/{zi}`, fără conturi. Pe contul implicit al funcțiilor (citește conturile, scrie sumele).
 */
export const agregaVenituri = onSchedule(
  { schedule: venituri.programare, timeZone: venituri.fus, region: REGIUNI.job, timeoutSeconds: venituri.timeoutSecunde, retryCount: 0, memory: '256MiB' },
  async () => {
    await cuMarcaj(getFirestore(), venituri.nume, () => agregaVenituriZilnic(getFirestore(), new Date()));
  },
);

const curatareProiecte = definitie('curataProiectele');
/**
 * Curățarea proiectelor din cont (ADR 0371 §2, felia 15.C↑e-2), la 04:30: proiectele din coș mai vechi de 30 de zile, urcările
 * expirate și fișierele pe care nu le mai numește nicio versiune păstrată, cu spațiul lor. Doar conturile din
 * `curatareProiecte` cu momentul trecut. Pe contul implicit al funcțiilor (șterge din Firestore și Storage).
 */
export const curataProiectele = onSchedule(
  { schedule: curatareProiecte.programare, timeZone: curatareProiecte.fus, region: REGIUNI.job, timeoutSeconds: curatareProiecte.timeoutSecunde, retryCount: 0, memory: '512MiB' },
  async () => {
    await cuMarcaj(getFirestore(), curatareProiecte.nume, () => curataProiecteleNoaptea(getFirestore(), fisiere(), new Date()));
  },
);

const verificare = definitie('verificaBackup');
/** Verificarea exportului de azi, la 05:00: terminat, fără eroare; altfel eșec în marcaj și în fila Erori. */
export const verificaBackup = onSchedule(
  { ...contBackup, schedule: verificare.programare, timeZone: verificare.fus, region: REGIUNI.job, timeoutSeconds: verificare.timeoutSecunde, retryCount: 0, memory: '256MiB' },
  async () => {
    await cuMarcaj(getFirestore(), verificare.nume, () => verifica(getFirestore(), clientExport(), new Date()));
  },
);
