import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where } from 'firebase/firestore';

/**
 * Regulile Firestore (`firestore.rules`, ADR 0039 §7, ADR 0049, ADR 0107, ADR 0116) pe emulator: cine citește ce, după permisiunile
 * rolului lui (rolurile custom din `roluri/{id}`, owner-ul fix), nimeni nu scrie din client, colecțiile aplicației vechi
 * sunt refuzate. Tokenurile emulatorului nu sunt semnate: se probează regulile, nu autenticitatea tokenurilor.
 */

let env: RulesTestEnvironment | undefined;

// Rolurile custom (id-uri de 20 de caractere, ca cele date de server).
const SUPORT = 'RSuport0000000000000';
const AUDIT = 'RAudit00000000000000';
const GOL = 'RGol0000000000000000';
const STRICAT = 'RStricat000000000000';
const LIPSA = 'RLipsa00000000000000';
const SCRIE = 'RScrie00000000000000';
const CITESTE = 'RCiteste000000000000';
// Conturile clienților (ADR 0116 §19): lista, și lista cu planul.
const CONT_CIT = 'RContCit000000000000';
const CONT_ADM = 'RContAdm000000000000';
const TIC_CIT = 'RTicCit0000000000000';
const TIC_RASP = 'RTicRasp000000000000';
const UTIL_CIT = 'RUtilizareCiteste000';
const VEN_CIT = 'RVenituriCiteste0000';

before(async () => {
  const e = await initializeTestEnvironment({
    projectId: 'demo-cncvs2',
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
  });
  env = e;
  await e.clearFirestore();
  await e.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `roluri/${SUPORT}`), { nume: 'Suport', permisiuni: ['erori.citeste', 'erori.rezolva'] });
    await setDoc(doc(db, `roluri/${AUDIT}`), { nume: 'Audit', permisiuni: ['audit.citeste', 'diagnoza.citeste'] });
    await setDoc(doc(db, `roluri/${GOL}`), { nume: 'Gol', permisiuni: [] });
    await setDoc(doc(db, `roluri/${STRICAT}`), { nume: 'Stricat', permisiuni: 'erori.citeste' });
    await setDoc(doc(db, 'staff/sup'), { rol: SUPORT });
    await setDoc(doc(db, 'staff/aud'), { rol: AUDIT });
    await setDoc(doc(db, 'staff/gol'), { rol: GOL });
    await setDoc(doc(db, 'staff/strica'), { rol: STRICAT });
    await setDoc(doc(db, 'staff/lipsa'), { rol: LIPSA });
    await setDoc(doc(db, 'staff/own'), { rol: 'owner' });
    await setDoc(doc(db, 'staff/fals'), { rol: 'stapan' });
    // Sugestiile (ADR 0107): doi autori, un cititor al tuturor; o sugestie fără autor și una a unui om fără drepturi.
    await setDoc(doc(db, `roluri/${SCRIE}`), { nume: 'Scrie', permisiuni: ['sugestii.scrie'] });
    await setDoc(doc(db, `roluri/${CITESTE}`), { nume: 'Citește', permisiuni: ['sugestii.citeste'] });
    await setDoc(doc(db, 'staff/scr'), { rol: SCRIE });
    await setDoc(doc(db, 'staff/scr2'), { rol: SCRIE });
    await setDoc(doc(db, 'staff/cit'), { rol: CITESTE });
    await setDoc(doc(db, 'sugestii/s1'), { autor: 'scr', titlu: 'a', stare: 'noua' });
    await setDoc(doc(db, 'sugestii/s2'), { autor: 'scr2', titlu: 'b', stare: 'acceptata' });
    await setDoc(doc(db, 'sugestii/s3'), { titlu: 'fără autor', stare: 'noua' });
    await setDoc(doc(db, 'sugestii/s4'), { autor: 'gol', titlu: 'a unui rol gol', stare: 'noua' });
    for (const s of ['s1', 's2', 's3', 's4']) await setDoc(doc(db, `sugestii/${s}/poze/plansa`), { tip: 'image/jpeg', marime: 3 });
    await setDoc(doc(db, 'limiteSugestii/scr'), { zi: '2026-10-29', numar: 1 });
    // Treptele vechi (ADR 0040) nu mai dau nimic.
    await setDoc(doc(db, 'staff/vechi'), { rol: 'admin' });
    await setDoc(doc(db, 'invitatiiPersonal/i1'), { email: 'a@b.ro', rol: SUPORT });
    await setDoc(doc(db, 'errorLogs/g1'), { numar: 1, rezolvat: false });
    await setDoc(doc(db, 'errorLogs/g1/aparitii/a1'), { mesaj: 'x' });
    await setDoc(doc(db, 'limiteErori/client_1'), { numar: 1 });
    await setDoc(doc(db, 'audit/a1'), { cine: 'sup', actiune: 'erori.marcheaza' });
    await setDoc(doc(db, 'marcaje/backupZilnic'), { job: 'backupZilnic', esecuriLaRand: 0 });
    await setDoc(doc(db, 'meta/deployment'), { schema: 1, app: 'cncvs2', projectId: 'demo-cncvs2', tinte: {} });
    await setDoc(doc(db, 'meta/altceva'), { x: 1 });
    await setDoc(doc(db, 'stripeDiagnoza/webhook'), { refuzuri: {} });
    await setDoc(doc(db, 'stripeDiagnoza/altceva'), { x: 1 });
    // Conturile clienților (ADR 0116) și setările lor.
    await setDoc(doc(db, 'conturi/om'), { email: 'om@exemplu.ro', plan: 'proba' });
    await setDoc(doc(db, 'conturi/sup'), { email: 'sup@exemplu.ro', plan: 'gratuit' });
    // Biblioteca de freze a contului (ADR 0300 §7): o freză și contorul.
    await setDoc(doc(db, 'conturi/om/freze/f1'), { versiune: 1, json: '{"id":"f1"}' });
    await setDoc(doc(db, 'conturi/om/sincron/freze'), { versiune: 1, numar: 1, sterse: 0, purjatPana: 0 });
    // Abonamentele (ADR 0400): catalogul, starea legăturii cu Stripe, un eveniment al webhook-ului.
    await setDoc(doc(db, 'abonamente/catalog'), { versiune: 1, niveluri: [], reduceri: [] });
    await setDoc(doc(db, 'abonamente/sincronizare'), { ramasi: [] });
    await setDoc(doc(db, 'stripeEvenimente/evt_1'), { fel: 'invoice.paid', rezultat: 'scris', uid: 'om' });
    // Copia unui obiect Stripe (ADR 0400 §G 23, felia 29.A↑f-7): o citește doar callable-ul.
    await setDoc(doc(db, 'stripeObiecte/price_1'), { fel: 'pret', activ: true, la: 1 });
    // Copia unei facturi (ADR 0400 §E 13, felia 29.A↑f-9): o citește „Venituri: citește”.
    await setDoc(doc(db, 'stripePlati/in_1'), { fel: 'esuata', suma: 4999, moneda: 'eur', la: 1, live: false, uid: 'om' });
    // Setările aplicației în cont (ADR 0330, felia 10.4↑g): setările cotelor.
    await setDoc(doc(db, 'conturi/om/preferinte/cote'), { versiune: 1, json: '{"v":1}' });
    // „Mașina mea” în cont (ADR 0295, felia 28.9↑e).
    await setDoc(doc(db, 'conturi/om/preferinte/masina'), { versiune: 1, json: '{"v":1}' });
    // Proiectele în cont (ADR 0371, felia 15.C↑e-1): un proiect, un fișier verificat, o urcare, spațiul folosit.
    await setDoc(doc(db, 'conturi/om/proiecte/p1'), { nume: 'Raft', versiune: 1, versiuni: [] });
    await setDoc(doc(db, `conturi/om/fisiereProiecte/${'a'.repeat(64)}`), { marime: 10, parti: 1, prefix: 'proiecte/om/u1/x' });
    await setDoc(doc(db, 'conturi/om/urcariProiecte/u1'), { proiect: 'p1', vazuta: 1, nevoie: 10, trimis: 0 });
    await setDoc(doc(db, 'conturi/om/sincron/proiecte'), { folosit: 10, numar: 1 });
    await setDoc(doc(db, 'curatareProiecte/om'), { dupa: 1 });
    await setDoc(doc(db, 'setari/conturi'), { zileOffline: 7 });
    await setDoc(doc(db, 'setari/raspunsuriRapide'), { schema: 1, lista: [{ eticheta: 'Am primit', ro: 'Ne uităm.', en: '' }], versiune: 1 });
    await setDoc(doc(db, `roluri/${CONT_CIT}`), { nume: 'Conturi: citește', permisiuni: ['conturi.citeste'] });
    await setDoc(doc(db, `roluri/${CONT_ADM}`), { nume: 'Conturi: administrează', permisiuni: ['conturi.administreaza'] });
    await setDoc(doc(db, 'staff/ccit'), { rol: CONT_CIT });
    await setDoc(doc(db, 'staff/cadm'), { rol: CONT_ADM });
    // Raportările clienților (ADR 0116 §C): un cititor, unul care răspunde; tichetul unui client, al altuia, unul fără autor.
    await setDoc(doc(db, `roluri/${TIC_CIT}`), { nume: 'Tichete: citește', permisiuni: ['tichete.citeste'] });
    await setDoc(doc(db, `roluri/${TIC_RASP}`), { nume: 'Tichete: răspunde', permisiuni: ['tichete.raspunde'] });
    await setDoc(doc(db, 'staff/tcit'), { rol: TIC_CIT });
    await setDoc(doc(db, 'staff/trasp'), { rol: TIC_RASP });
    await setDoc(doc(db, 'tichete/t1'), { autor: 'om', fel: 'problema', stare: 'nou' });
    await setDoc(doc(db, 'tichete/t2'), { autor: 'om2', fel: 'idee', stare: 'deschis' });
    await setDoc(doc(db, 'tichete/t3'), { fel: 'intrebare', stare: 'nou' });
    for (const x of ['t1', 't2', 't3']) await setDoc(doc(db, `tichete/${x}/poze/plansa`), { tip: 'image/jpeg', marime: 3 });
    await setDoc(doc(db, 'limiteTichete/om'), { zi: '2026-11-02', numar: 1 });
    // Utilizarea aplicației (ADR 0262): setările, un lot al unui client și contorul lui pe oră.
    await setDoc(doc(db, 'setari/utilizare'), { schema: 1, colectare: true, versiune: 1 });
    // Setările aplicației (felia 10.4↑l): pragul de zoom al cotelor.
    await setDoc(doc(db, 'setari/aplicatie'), { schema: 1, pragZoomCote: 8, versiune: 1 });
    await setDoc(doc(db, 'utilizare/k3j9x0a1b2c3d4e5-1'), { schema: 1, uid: 'om', sesiune: 'k3j9x0a1b2c3d4e5', nr: 1, evenimente: [] });
    await setDoc(doc(db, 'limiteUtilizare/om_1'), { numar: 1, ora: 1 });
    // Disocierea (felia A.11e): legătura cont → pseudonim, doar a serverului.
    await setDoc(doc(db, 'utilizareDisociate/om'), { schema: 1, pseudonim: 'p0123456789abcdef0123456789abcdef' });
    // Sumele zilei (felia A.9a) și cine le citește.
    await setDoc(doc(db, 'utilizareZi/2026-11-22'), { schema: 1, zi: '2026-11-22', segmente: {} });
    await setDoc(doc(db, `roluri/${UTIL_CIT}`), { nume: 'Utilizare: citește', permisiuni: ['utilizare.citeste'] });
    await setDoc(doc(db, 'staff/ucit'), { rol: UTIL_CIT });
    // Sumele veniturilor (ADR 0400 §E 13, felia 29.A↑f-1) și cine le citește.
    await setDoc(doc(db, 'venituriZi/2026-12-08'), { schema: 1, zi: '2026-12-08', mrr: 999, peNivel: {} });
    await setDoc(doc(db, `roluri/${VEN_CIT}`), { nume: 'Venituri: citește', permisiuni: ['venituri.citeste'] });
    await setDoc(doc(db, 'staff/vcit'), { rol: VEN_CIT });
    // Tot catalogul, fără să fie owner: setările rămân ale owner-ului.
    await setDoc(doc(db, 'roluri/RTot0000000000000000'), {
      nume: 'Tot', permisiuni: ['erori.citeste', 'erori.rezolva', 'diagnoza.citeste', 'audit.citeste', 'documentatie.citeste', 'sugestii.scrie', 'sugestii.citeste', 'conturi.citeste', 'conturi.administreaza', 'tichete.citeste', 'tichete.raspunde'],
    });
    await setDoc(doc(db, 'staff/tot'), { rol: 'RTot0000000000000000' });
    // Colecțiile aplicației vechi, pe care regulile vechi le dădeau omului lor.
    await setDoc(doc(db, 'users/om'), { nume: 'om' });
    await setDoc(doc(db, 'customers/om'), { stripeId: 'cus_x' });
  });
});

// Cu un filtru de nume care nu prinde niciun test de aici, `before` nu rulează, dar `after` da.
after(async () => { await env?.cleanup(); });

function ca(uid: string | null) {
  if (!env) throw new Error('mediul regulilor nu e pornit');
  return (uid === null ? env.unauthenticatedContext() : env.authenticatedContext(uid)).firestore();
}

/** Cei fără niciun drept: fără cont, fără document de personal, rol necunoscut, treapta veche, rol gol / stricat / lipsă. */
const FARA_NIMIC = [null, 'om', 'fals', 'vechi', 'gol', 'strica', 'lipsa'];

test('jurnalul de erori îl citesc cei cu erori.citeste și owner-ul, grupurile și aparițiile; ceilalți nu', async () => {
  for (const uid of ['sup', 'own']) {
    const db = ca(uid);
    await assertSucceeds(getDoc(doc(db, 'errorLogs/g1')));
    await assertSucceeds(getDocs(collection(db, 'errorLogs')));
    await assertSucceeds(getDoc(doc(db, 'errorLogs/g1/aparitii/a1')));
    await assertSucceeds(getDocs(collection(db, 'errorLogs/g1/aparitii')));
  }
  for (const uid of [...FARA_NIMIC, 'aud']) {
    const db = ca(uid);
    await assertFails(getDoc(doc(db, 'errorLogs/g1')));
    await assertFails(getDocs(collection(db, 'errorLogs')));
    await assertFails(getDoc(doc(db, 'errorLogs/g1/aparitii/a1')));
  }
});

test('o permisiune scoasă din rol nu mai deschide nimic de la cererea următoare (fără copii de ținut la zi)', async () => {
  await assertSucceeds(getDoc(doc(ca('sup'), 'errorLogs/g1')));
  await env?.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `roluri/${SUPORT}`), { nume: 'Suport', permisiuni: ['erori.rezolva'] }); });
  await assertFails(getDoc(doc(ca('sup'), 'errorLogs/g1')));
  await env?.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `roluri/${SUPORT}`), { nume: 'Suport', permisiuni: ['erori.citeste', 'erori.rezolva'] }); });
  await assertSucceeds(getDoc(doc(ca('sup'), 'errorLogs/g1')));
});

test('nimeni nu scrie jurnalul din client, nici owner-ul: doar serverul, prin Admin SDK', async () => {
  for (const uid of [null, 'om', 'sup', 'own']) {
    const db = ca(uid);
    await assertFails(setDoc(doc(db, 'errorLogs/nou'), { numar: 1 }));
    await assertFails(updateDoc(doc(db, 'errorLogs/g1'), { rezolvat: true }));
    await assertFails(deleteDoc(doc(db, 'errorLogs/g1')));
    await assertFails(setDoc(doc(db, 'errorLogs/g1/aparitii/a2'), { mesaj: 'fals' }));
    await assertFails(getDoc(doc(db, 'limiteErori/client_1')));
    await assertFails(setDoc(doc(db, 'limiteErori/client_1'), { numar: 0 }));
  }
});

test('staff: fiecare își citește documentul lui; owner-ul citește și listează tot personalul; nu-l scrie nimeni din client', async () => {
  for (const uid of ['sup', 'om', 'gol', 'vechi']) await assertSucceeds(getDoc(doc(ca(uid), `staff/${uid}`)));
  await assertSucceeds(getDoc(doc(ca('own'), 'staff/sup')));
  await assertSucceeds(getDocs(collection(ca('own'), 'staff')));
  await assertFails(getDoc(doc(ca('sup'), 'staff/own')));
  await assertFails(getDocs(collection(ca('sup'), 'staff')));
  await assertFails(getDocs(collection(ca('vechi'), 'staff')));
  await assertFails(getDoc(doc(ca(null), 'staff/sup')));
  await assertFails(setDoc(doc(ca('om'), 'staff/om'), { rol: 'owner' }));
  await assertFails(updateDoc(doc(ca('sup'), 'staff/sup'), { rol: 'owner' }));
  await assertFails(setDoc(doc(ca('own'), 'staff/nou'), { rol: SUPORT }));
  await assertFails(deleteDoc(doc(ca('own'), 'staff/sup')));
});

test('roluri: fiecare își citește rolul lui (nu și pe altele); owner-ul le citește și le listează; nu le scrie nimeni din client', async () => {
  await assertSucceeds(getDoc(doc(ca('sup'), `roluri/${SUPORT}`)));
  await assertSucceeds(getDoc(doc(ca('gol'), `roluri/${GOL}`)));
  await assertFails(getDoc(doc(ca('sup'), `roluri/${AUDIT}`)));
  await assertFails(getDocs(collection(ca('sup'), 'roluri')));
  for (const uid of [null, 'om', 'fals', 'vechi']) await assertFails(getDoc(doc(ca(uid), `roluri/${SUPORT}`)));
  await assertSucceeds(getDoc(doc(ca('own'), `roluri/${AUDIT}`)));
  await assertSucceeds(getDocs(collection(ca('own'), 'roluri')));
  await assertFails(setDoc(doc(ca('own'), 'roluri/RNou0000000000000000'), { nume: 'x', permisiuni: ['audit.citeste'] }));
  await assertFails(updateDoc(doc(ca('sup'), `roluri/${SUPORT}`), { permisiuni: ['audit.citeste'] }));
  await assertFails(deleteDoc(doc(ca('own'), `roluri/${GOL}`)));
});

test('invitațiile le citește doar owner-ul; nu le scrie nimeni din client', async () => {
  await assertSucceeds(getDoc(doc(ca('own'), 'invitatiiPersonal/i1')));
  await assertSucceeds(getDocs(collection(ca('own'), 'invitatiiPersonal')));
  for (const uid of [...FARA_NIMIC, 'sup', 'aud']) await assertFails(getDoc(doc(ca(uid), 'invitatiiPersonal/i1')));
  await assertFails(setDoc(doc(ca('own'), 'invitatiiPersonal/i2'), { email: 'x@y.ro', rol: 'owner' }));
  await assertFails(setDoc(doc(ca('om'), 'invitatiiPersonal/i1'), { email: 'om@y.ro', rol: 'owner' }));
});

test('sugestiile: cei cu sugestii.citeste și owner-ul le citesc și le listează pe toate; autorul, doar pe ale lui', async () => {
  for (const uid of ['cit', 'own']) {
    await assertSucceeds(getDoc(doc(ca(uid), 'sugestii/s1')));
    await assertSucceeds(getDoc(doc(ca(uid), 'sugestii/s3')));
    assert.equal((await assertSucceeds(getDocs(collection(ca(uid), 'sugestii')))).size, 4, uid);
  }
  // Autorul: documentul lui și lista filtrată pe el (chiar întoarce rândul lui); nu și ale altora, nici lista întreagă.
  await assertSucceeds(getDoc(doc(ca('scr'), 'sugestii/s1')));
  const ale = await assertSucceeds(getDocs(query(collection(ca('scr'), 'sugestii'), where('autor', '==', 'scr'))));
  assert.deepEqual(ale.docs.map((d) => d.id), ['s1']);
  await assertFails(getDoc(doc(ca('scr'), 'sugestii/s2')));
  await assertFails(getDoc(doc(ca('scr'), 'sugestii/s3')));
  await assertFails(getDocs(collection(ca('scr'), 'sugestii')));
  await assertFails(getDocs(query(collection(ca('scr'), 'sugestii'), where('autor', '==', 'scr2'))));
  await assertFails(getDocs(query(collection(ca('scr'), 'sugestii'), where('stare', '==', 'noua'))));
  // Fără permisiuni: nimic, nici sugestia pe care o are ca autor (un rol gol), nici fără cont.
  for (const uid of [...FARA_NIMIC, 'sup', 'aud']) {
    await assertFails(getDoc(doc(ca(uid), 'sugestii/s4')));
    await assertFails(getDocs(collection(ca(uid), 'sugestii')));
  }
  await assertFails(getDocs(query(collection(ca('gol'), 'sugestii'), where('autor', '==', 'gol'))));
});

test('sugestiile: o permisiune scoasă din rol nu mai deschide nici sugestiile proprii, de la cererea următoare', async () => {
  await assertSucceeds(getDoc(doc(ca('scr'), 'sugestii/s1')));
  await env?.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `roluri/${SCRIE}`), { nume: 'Scrie', permisiuni: [] }); });
  await assertFails(getDoc(doc(ca('scr'), 'sugestii/s1')));
  await assertFails(getDocs(query(collection(ca('scr'), 'sugestii'), where('autor', '==', 'scr'))));
  await env?.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `roluri/${SCRIE}`), { nume: 'Scrie', permisiuni: ['sugestii.scrie'] }); });
  await assertSucceeds(getDoc(doc(ca('scr'), 'sugestii/s1')));
});

test('poza unei sugestii (ADR 0111): o citește, câte una, cine poate citi sugestia; nu se listează; nu o scrie nimeni din client', async () => {
  for (const uid of ['cit', 'own']) await assertSucceeds(getDoc(doc(ca(uid), 'sugestii/s2/poze/plansa')));
  await assertSucceeds(getDoc(doc(ca('scr'), 'sugestii/s1/poze/plansa')));
  // Autorul altei sugestii, o sugestie fără autor, un rol fără drept (chiar autorul ei): nu.
  await assertFails(getDoc(doc(ca('scr'), 'sugestii/s2/poze/plansa')));
  await assertFails(getDoc(doc(ca('scr'), 'sugestii/s3/poze/plansa')));
  for (const uid of [...FARA_NIMIC, 'sup', 'aud']) await assertFails(getDoc(doc(ca(uid), 'sugestii/s4/poze/plansa')));
  for (const uid of ['cit', 'own', 'scr']) await assertFails(getDocs(collection(ca(uid), 'sugestii/s1/poze')));
  for (const uid of [null, 'scr', 'cit', 'own']) {
    await assertFails(setDoc(doc(ca(uid), 'sugestii/s1/poze/plansa'), { tip: 'image/png', marime: 1 }));
    await assertFails(setDoc(doc(ca(uid), 'sugestii/s1/poze/alta'), { tip: 'image/png', marime: 1 }));
    await assertFails(deleteDoc(doc(ca(uid), 'sugestii/s1/poze/plansa')));
  }
});

test('sugestiile și contoarele lor zilnice: nimeni nu le scrie din client, nici autorul, nici owner-ul; contoarele nu se citesc', async () => {
  for (const uid of [null, 'scr', 'cit', 'own']) {
    const db = ca(uid);
    await assertFails(setDoc(doc(db, 'sugestii/noua'), { autor: uid ?? 'x', titlu: 'x', stare: 'noua' }));
    await assertFails(updateDoc(doc(db, 'sugestii/s1'), { stare: 'acceptata' }));
    await assertFails(updateDoc(doc(db, 'sugestii/s1'), { titlu: 'altul' }));
    await assertFails(deleteDoc(doc(db, 'sugestii/s1')));
    await assertFails(getDoc(doc(db, 'limiteSugestii/scr')));
    await assertFails(setDoc(doc(db, 'limiteSugestii/scr'), { zi: '2026-10-29', numar: 0 }));
  }
});

// Editorul nu citește Firestore (ADR 0116, 15.B↑a): autorul își vede raportările prin callable (`mele`), care nu spune cine a
// răspuns. O citire directă a documentului i-ar fi arătat uid-ul și adresa celui din echipă (felia 3.Bw-3).
test('tichetele: cei cu tichete.citeste sau tichete.raspunde și owner-ul le citesc și le listează pe toate; autorul, nu', async () => {
  for (const uid of ['tcit', 'trasp', 'own', 'tot']) {
    await assertSucceeds(getDoc(doc(ca(uid), 'tichete/t1')));
    await assertSucceeds(getDoc(doc(ca(uid), 'tichete/t3')));
    assert.equal((await assertSucceeds(getDocs(collection(ca(uid), 'tichete')))).size, 3, uid);
  }
  // Clientul (fără document de personal) nu citește nici tichetul lui, nici lista filtrată pe el.
  await assertFails(getDoc(doc(ca('om'), 'tichete/t1')));
  await assertFails(getDocs(query(collection(ca('om'), 'tichete'), where('autor', '==', 'om'))));
  await assertFails(getDoc(doc(ca('om'), 'tichete/t2')));
  await assertFails(getDoc(doc(ca('om'), 'tichete/t3')));
  await assertFails(getDocs(collection(ca('om'), 'tichete')));
  await assertFails(getDocs(query(collection(ca('om'), 'tichete'), where('autor', '==', 'om2'))));
  await assertFails(getDocs(query(collection(ca('om'), 'tichete'), where('stare', '==', 'nou'))));
  // Fără cont, personalul fără drept pe tichete (chiar cu drept pe sugestii sau pe conturi), rolurile goale sau stricate: nu.
  for (const uid of [...FARA_NIMIC, 'sup', 'aud', 'scr', 'cit', 'ccit', 'cadm']) {
    await assertFails(getDoc(doc(ca(uid), 'tichete/t2')));
    await assertFails(getDocs(collection(ca(uid), 'tichete')));
  }
});

test('poza unui tichet: o citește, câte una, cine poate citi tichetul; nu se listează; nu o scrie nimeni din client', async () => {
  for (const uid of ['tcit', 'trasp', 'own']) await assertSucceeds(getDoc(doc(ca(uid), 'tichete/t2/poze/plansa')));
  await assertFails(getDoc(doc(ca('om'), 'tichete/t1/poze/plansa')));
  await assertFails(getDoc(doc(ca('om'), 'tichete/t2/poze/plansa')));
  await assertFails(getDoc(doc(ca('om'), 'tichete/t3/poze/plansa')));
  for (const uid of [...FARA_NIMIC, 'sup', 'scr', 'cit']) await assertFails(getDoc(doc(ca(uid), 'tichete/t2/poze/plansa')));
  for (const uid of ['tcit', 'own', 'om']) await assertFails(getDocs(collection(ca(uid), 'tichete/t1/poze')));
  for (const uid of [null, 'om', 'trasp', 'own']) {
    await assertFails(setDoc(doc(ca(uid), 'tichete/t1/poze/plansa'), { tip: 'image/png', marime: 1 }));
    await assertFails(deleteDoc(doc(ca(uid), 'tichete/t1/poze/plansa')));
  }
});

test('tichetele și contoarele lor zilnice: nimeni nu le scrie din client, nici autorul, nici owner-ul; contoarele nu se citesc', async () => {
  for (const uid of [null, 'om', 'tcit', 'trasp', 'own']) {
    const db = ca(uid);
    await assertFails(setDoc(doc(db, 'tichete/nou'), { autor: uid ?? 'x', fel: 'problema', stare: 'nou' }));
    await assertFails(updateDoc(doc(db, 'tichete/t1'), { stare: 'rezolvat' }));
    await assertFails(updateDoc(doc(db, 'tichete/t1'), { necititeAutor: 0 }));
    await assertFails(deleteDoc(doc(db, 'tichete/t1')));
    await assertFails(getDoc(doc(db, 'limiteTichete/om')));
    await assertFails(setDoc(doc(db, 'limiteTichete/om'), { zi: '2026-11-02', numar: 0 }));
  }
});

test('auditul îl citesc cei cu audit.citeste și owner-ul; nu-l scrie nimeni din client', async () => {
  for (const uid of ['aud', 'own']) {
    await assertSucceeds(getDoc(doc(ca(uid), 'audit/a1')));
    await assertSucceeds(getDocs(collection(ca(uid), 'audit')));
  }
  for (const uid of [...FARA_NIMIC, 'sup']) await assertFails(getDoc(doc(ca(uid), 'audit/a1')));
  for (const uid of ['aud', 'own']) {
    await assertFails(setDoc(doc(ca(uid), 'audit/a2'), { cine: uid }));
    await assertFails(deleteDoc(doc(ca(uid), 'audit/a1')));
  }
});

test('marcajele joburilor le citesc cei cu diagnoza.citeste și owner-ul; nu le scrie nimeni din client', async () => {
  for (const uid of ['aud', 'own']) {
    await assertSucceeds(getDoc(doc(ca(uid), 'marcaje/backupZilnic')));
    await assertSucceeds(getDocs(collection(ca(uid), 'marcaje')));
  }
  for (const uid of [...FARA_NIMIC, 'sup']) await assertFails(getDoc(doc(ca(uid), 'marcaje/backupZilnic')));
  await assertFails(setDoc(doc(ca('own'), 'marcaje/backupZilnic'), { esecuriLaRand: 0 }));
  await assertFails(updateDoc(doc(ca('aud'), 'marcaje/backupZilnic'), { esecuriLaRand: 0 }));
});

test('diagnoza Stripe (stripeDiagnoza/webhook) o citesc cei cu diagnoza.citeste; nu o scrie nimeni din client; restul colecției e refuzat', async () => {
  for (const uid of ['aud', 'own']) await assertSucceeds(getDoc(doc(ca(uid), 'stripeDiagnoza/webhook')));
  for (const uid of [...FARA_NIMIC, 'sup']) await assertFails(getDoc(doc(ca(uid), 'stripeDiagnoza/webhook')));
  await assertFails(getDoc(doc(ca('own'), 'stripeDiagnoza/altceva')));
  await assertFails(setDoc(doc(ca('own'), 'stripeDiagnoza/webhook'), { refuzuri: {} }));
  await assertFails(updateDoc(doc(ca('aud'), 'stripeDiagnoza/webhook'), { refuzuri: {} }));
});

test('amprenta publicării (meta/deployment) o citesc cei cu diagnoza.citeste; nu o scrie nimeni din client; restul lui meta e refuzat', async () => {
  for (const uid of ['aud', 'own']) await assertSucceeds(getDoc(doc(ca(uid), 'meta/deployment')));
  for (const uid of [...FARA_NIMIC, 'sup']) await assertFails(getDoc(doc(ca(uid), 'meta/deployment')));
  await assertFails(setDoc(doc(ca('own'), 'meta/deployment'), { schema: 1 }));
  await assertFails(updateDoc(doc(ca('own'), 'meta/deployment'), { projectId: 'altul' }));
  await assertFails(deleteDoc(doc(ca('own'), 'meta/deployment')));
  await assertFails(getDoc(doc(ca('own'), 'meta/altceva')));
  await assertFails(getDocs(collection(ca('own'), 'meta')));
});

test('conturile clienților (ADR 0116): fiecare își citește documentul lui; fila Utilizatori (conturi.citeste, conturi.administreaza, owner-ul) le citește și le listează pe toate', async () => {
  await assertSucceeds(getDoc(doc(ca('om'), 'conturi/om')));
  await assertSucceeds(getDoc(doc(ca('sup'), 'conturi/sup')));
  for (const uid of ['ccit', 'cadm', 'own', 'tot']) {
    await assertSucceeds(getDoc(doc(ca(uid), 'conturi/om')));
    await assertSucceeds(getDocs(collection(ca(uid), 'conturi')));
  }
  // Un rol fără permisiunile conturilor (erori, audit, sugestii) nu vede conturile altora și nu le listează.
  for (const uid of [...FARA_NIMIC.filter((u) => u !== 'om'), 'sup', 'aud', 'scr', 'cit']) {
    await assertFails(getDoc(doc(ca(uid), 'conturi/om')));
    await assertFails(getDocs(collection(ca(uid), 'conturi')));
  }
  // Nici omul contului nu listează, nici măcar cu filtrul pe adresa lui.
  await assertFails(getDocs(query(collection(ca('om'), 'conturi'), where('email', '==', 'om@exemplu.ro'))));
});

test('o permisiune de conturi scoasă din rol nu mai deschide lista, de la cererea următoare', async () => {
  await assertSucceeds(getDocs(collection(ca('ccit'), 'conturi')));
  await env?.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `roluri/${CONT_CIT}`), { nume: 'Conturi: citește', permisiuni: [] });
  });
  await assertFails(getDocs(collection(ca('ccit'), 'conturi')));
  await assertFails(getDoc(doc(ca('ccit'), 'conturi/om')));
  await env?.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `roluri/${CONT_CIT}`), { nume: 'Conturi: citește', permisiuni: ['conturi.citeste'] });
  });
});

test('setările conturilor (ADR 0116 §20) le citește doar owner-ul, și doar documentul `conturi`; restul colecției `setari` e refuzat', async () => {
  await assertSucceeds(getDoc(doc(ca('own'), 'setari/conturi')));
  for (const uid of [null, 'om', 'sup', 'ccit', 'cadm', 'tot']) await assertFails(getDoc(doc(ca(uid), 'setari/conturi')));
  await assertFails(getDoc(doc(ca('own'), 'setari/altceva')));
  await assertFails(getDocs(collection(ca('own'), 'setari')));
});

test('conturile și setările nu le scrie nimeni din client, nici omul contului, nici fila Utilizatori, nici owner-ul: doar callable-urile', async () => {
  await assertFails(setDoc(doc(ca('om'), 'conturi/om'), { email: 'om@exemplu.ro', plan: 'gratuit' }));
  await assertFails(updateDoc(doc(ca('om'), 'conturi/om'), { plan: 'gratuit' }));
  await assertFails(setDoc(doc(ca('nou'), 'conturi/nou'), { email: 'nou@exemplu.ro', plan: 'proba' }));
  await assertFails(deleteDoc(doc(ca('om'), 'conturi/om')));
  for (const uid of ['cadm', 'tot', 'own']) {
    await assertFails(updateDoc(doc(ca(uid), 'conturi/om'), { plan: 'gratuit' }));
    await assertFails(deleteDoc(doc(ca(uid), 'conturi/om')));
  }
  await assertFails(setDoc(doc(ca('own'), 'setari/conturi'), { zileOffline: 60 }));
  await assertFails(updateDoc(doc(ca('own'), 'setari/conturi'), { zileOffline: 60 }));
});

test('biblioteca de freze din cont (ADR 0300 §7): nimeni din client n-o citește și n-o scrie, nici omul contului, nici owner-ul: doar callable-ul', async () => {
  for (const uid of [null, 'om', 'sup', 'ccit', 'cadm', 'tot', 'own']) {
    await assertFails(getDoc(doc(ca(uid), 'conturi/om/freze/f1')));
    await assertFails(getDocs(collection(ca(uid), 'conturi/om/freze')));
    await assertFails(getDoc(doc(ca(uid), 'conturi/om/sincron/freze')));
    await assertFails(setDoc(doc(ca(uid), 'conturi/om/freze/f2'), { versiune: 2, json: '{"id":"f2"}' }));
    await assertFails(updateDoc(doc(ca(uid), 'conturi/om/freze/f1'), { json: null }));
    await assertFails(deleteDoc(doc(ca(uid), 'conturi/om/freze/f1')));
    await assertFails(setDoc(doc(ca(uid), 'conturi/om/sincron/freze'), { versiune: 9 }));
  }
});

test('setările aplicației din cont (ADR 0330, felia 10.4↑g): nimeni din client nu le citește și nu le scrie, nici omul contului, nici owner-ul: doar callable-ul', async () => {
  for (const uid of [null, 'om', 'sup', 'ccit', 'cadm', 'tot', 'own']) {
    await assertFails(getDoc(doc(ca(uid), 'conturi/om/preferinte/cote')));
    await assertFails(getDocs(collection(ca(uid), 'conturi/om/preferinte')));
    await assertFails(setDoc(doc(ca(uid), 'conturi/om/preferinte/cote'), { versiune: 2, json: '{}' }));
    await assertFails(updateDoc(doc(ca(uid), 'conturi/om/preferinte/cote'), { json: '{}' }));
    await assertFails(deleteDoc(doc(ca(uid), 'conturi/om/preferinte/cote')));
    // „Mașina mea” (felia 28.9↑e), la fel.
    await assertFails(getDoc(doc(ca(uid), 'conturi/om/preferinte/masina')));
    await assertFails(setDoc(doc(ca(uid), 'conturi/om/preferinte/masina'), { versiune: 2, json: '{}' }));
    await assertFails(deleteDoc(doc(ca(uid), 'conturi/om/preferinte/masina')));
  }
});

test('proiectele din cont (ADR 0371, felia 15.C↑e-1): nimeni din client nu le citește și nu le scrie, nici omul contului, nici owner-ul: doar callable-ul', async () => {
  const sha = 'a'.repeat(64);
  for (const uid of [null, 'om', 'sup', 'ccit', 'cadm', 'tot', 'own']) {
    for (const c of ['conturi/om/proiecte', 'conturi/om/fisiereProiecte', 'conturi/om/urcariProiecte']) await assertFails(getDocs(collection(ca(uid), c)));
    for (const d of ['conturi/om/proiecte/p1', `conturi/om/fisiereProiecte/${sha}`, 'conturi/om/urcariProiecte/u1', 'conturi/om/sincron/proiecte']) {
      await assertFails(getDoc(doc(ca(uid), d)));
      await assertFails(updateDoc(doc(ca(uid), d), { versiune: 9 }));
      await assertFails(deleteDoc(doc(ca(uid), d)));
    }
    await assertFails(setDoc(doc(ca(uid), 'conturi/om/proiecte/p2'), { nume: 'Al doilea', versiune: 1 }));
    await assertFails(setDoc(doc(ca(uid), `conturi/om/fisiereProiecte/${'b'.repeat(64)}`), { marime: 1, parti: 1 }));
    await assertFails(setDoc(doc(ca(uid), 'conturi/om/urcariProiecte/u2'), { proiect: 'p1', nevoie: 0 }));
    await assertFails(setDoc(doc(ca(uid), 'conturi/om/sincron/proiecte'), { folosit: 0 }));
    // Marcajele curățării de noapte (15.C↑e-2): le scriu doar callable-ul și jobul.
    await assertFails(getDoc(doc(ca(uid), 'curatareProiecte/om')));
    await assertFails(getDocs(collection(ca(uid), 'curatareProiecte')));
    await assertFails(setDoc(doc(ca(uid), 'curatareProiecte/om'), { dupa: 0 }));
    await assertFails(deleteDoc(doc(ca(uid), 'curatareProiecte/om')));
  }
});

test('răspunsurile rapide (ADR 0261) le citesc owner-ul și cei cu tichete.raspunde; un rol doar cu tichete.citeste, nu; nu le scrie nimeni din client', async () => {
  for (const uid of ['own', 'trasp', 'tot']) await assertSucceeds(getDoc(doc(ca(uid), 'setari/raspunsuriRapide')));
  for (const uid of [null, 'om', 'sup', 'tcit', 'ccit', 'cadm', 'aud']) await assertFails(getDoc(doc(ca(uid), 'setari/raspunsuriRapide')));
  // Cine le citește nu citește și setările conturilor, nici colecția.
  await assertFails(getDoc(doc(ca('trasp'), 'setari/conturi')));
  await assertFails(getDocs(collection(ca('trasp'), 'setari')));
  await assertFails(getDocs(collection(ca('own'), 'setari')));
  for (const uid of ['own', 'trasp']) {
    await assertFails(setDoc(doc(ca(uid), 'setari/raspunsuriRapide'), { schema: 1, lista: [], versiune: 2 }));
    await assertFails(updateDoc(doc(ca(uid), 'setari/raspunsuriRapide'), { versiune: 9 }));
    await assertFails(deleteDoc(doc(ca(uid), 'setari/raspunsuriRapide')));
  }
});

test('setările utilizării (ADR 0262 §8) le citește doar owner-ul; nu le scrie nimeni din client', async () => {
  await assertSucceeds(getDoc(doc(ca('own'), 'setari/utilizare')));
  for (const uid of [null, 'om', 'sup', 'aud', 'ccit', 'cadm', 'trasp', 'tot']) await assertFails(getDoc(doc(ca(uid), 'setari/utilizare')));
  await assertFails(setDoc(doc(ca('own'), 'setari/utilizare'), { schema: 1, colectare: false, versiune: 2 }));
  await assertFails(updateDoc(doc(ca('own'), 'setari/utilizare'), { colectare: false }));
  await assertFails(deleteDoc(doc(ca('own'), 'setari/utilizare')));
});

test('setările aplicației (felia 10.4↑l) le citește doar owner-ul; nu le scrie nimeni din client', async () => {
  await assertSucceeds(getDoc(doc(ca('own'), 'setari/aplicatie')));
  for (const uid of [null, 'om', 'sup', 'aud', 'ccit', 'cadm', 'trasp', 'tot']) await assertFails(getDoc(doc(ca(uid), 'setari/aplicatie')));
  await assertFails(setDoc(doc(ca('own'), 'setari/aplicatie'), { schema: 1, pragZoomCote: 20, versiune: 2 }));
  await assertFails(updateDoc(doc(ca('own'), 'setari/aplicatie'), { pragZoomCote: 20 }));
  await assertFails(deleteDoc(doc(ca('own'), 'setari/aplicatie')));
});

test('abonamentele (ADR 0400), evenimentele webhook-ului Stripe și copiile obiectelor: nimeni din client nu le citește sau scrie, nici owner-ul, nici omul evenimentului', async () => {
  for (const uid of [null, 'om', 'own', 'tot', 'cadm']) {
    for (const cale of ['abonamente/catalog', 'abonamente/sincronizare', 'stripeEvenimente/evt_1', 'stripeObiecte/price_1']) {
      await assertFails(getDoc(doc(ca(uid), cale)));
      await assertFails(setDoc(doc(ca(uid), cale), { x: 1 }));
    }
    await assertFails(getDocs(collection(ca(uid), 'stripeEvenimente')));
    await assertFails(getDocs(collection(ca(uid), 'stripeObiecte')));
    await assertFails(getDocs(collection(ca(uid), 'abonamente')));
  }
});

test('pseudonimele disocierii (felia A.11e): nimeni din client nu le citește sau scrie, nici owner-ul, nici omul lor', async () => {
  for (const uid of [null, 'om', 'own', 'tot', 'ucit', 'cadm']) {
    await assertFails(getDoc(doc(ca(uid), 'utilizareDisociate/om')));
    await assertFails(getDocs(collection(ca(uid), 'utilizareDisociate')));
    await assertFails(setDoc(doc(ca(uid), 'utilizareDisociate/om'), { pseudonim: 'x' }));
  }
});

test('sumele zilei ale utilizării (felia A.9a): le citește „Utilizare: citește” (și owner-ul); nu le scrie nimeni din client', async () => {
  for (const uid of ['own', 'ucit']) {
    await assertSucceeds(getDoc(doc(ca(uid), 'utilizareZi/2026-11-22')));
    await assertSucceeds(getDocs(query(collection(ca(uid), 'utilizareZi'), where('zi', '>=', '2026-11-01'))));
  }
  for (const uid of [null, 'om', 'aud', 'tot', 'trasp', 'cadm']) {
    await assertFails(getDoc(doc(ca(uid), 'utilizareZi/2026-11-22')));
    await assertFails(getDocs(collection(ca(uid), 'utilizareZi')));
  }
  for (const uid of ['own', 'ucit']) {
    await assertFails(setDoc(doc(ca(uid), 'utilizareZi/2026-11-23'), { schema: 1, zi: '2026-11-23', segmente: {} }));
    await assertFails(updateDoc(doc(ca(uid), 'utilizareZi/2026-11-22'), { zi: 'x' }));
    await assertFails(deleteDoc(doc(ca(uid), 'utilizareZi/2026-11-22')));
  }
});

test('sumele veniturilor (felia 29.A↑f-1): le citește „Venituri: citește” (și owner-ul); nu le scrie nimeni din client', async () => {
  for (const uid of ['own', 'vcit']) {
    await assertSucceeds(getDoc(doc(ca(uid), 'venituriZi/2026-12-08')));
    await assertSucceeds(getDocs(query(collection(ca(uid), 'venituriZi'), where('zi', '>=', '2026-12-01'))));
  }
  // Nici cine citește utilizarea sau administrează catalogul ori conturile: veniturile au permisiunea lor.
  for (const uid of [null, 'om', 'aud', 'tot', 'ucit', 'cadm']) {
    await assertFails(getDoc(doc(ca(uid), 'venituriZi/2026-12-08')));
    await assertFails(getDocs(collection(ca(uid), 'venituriZi')));
  }
  for (const uid of ['own', 'vcit']) {
    await assertFails(setDoc(doc(ca(uid), 'venituriZi/2026-12-09'), { schema: 1, zi: '2026-12-09', mrr: 1 }));
    await assertFails(updateDoc(doc(ca(uid), 'venituriZi/2026-12-08'), { mrr: 0 }));
    await assertFails(deleteDoc(doc(ca(uid), 'venituriZi/2026-12-08')));
  }
});

test('plățile (felia 29.A↑f-9): le citește „Venituri: citește” (și owner-ul), nici omul facturii; nu le scrie nimeni din client', async () => {
  for (const uid of ['own', 'vcit']) {
    await assertSucceeds(getDoc(doc(ca(uid), 'stripePlati/in_1')));
    await assertSucceeds(getDocs(query(collection(ca(uid), 'stripePlati'), where('fel', '==', 'esuata'), orderBy('la', 'desc'), limit(20))));
  }
  for (const uid of [null, 'om', 'aud', 'tot', 'ucit', 'cadm']) {
    await assertFails(getDoc(doc(ca(uid), 'stripePlati/in_1')));
    await assertFails(getDocs(collection(ca(uid), 'stripePlati')));
  }
  for (const uid of ['own', 'vcit', 'om']) {
    await assertFails(setDoc(doc(ca(uid), 'stripePlati/in_2'), { fel: 'platita', suma: 1, moneda: 'eur', la: 2, live: false, uid: 'om' }));
    await assertFails(updateDoc(doc(ca(uid), 'stripePlati/in_1'), { fel: 'platita' }));
    await assertFails(deleteDoc(doc(ca(uid), 'stripePlati/in_1')));
  }
});

test('loturile utilizării și contoarele lor nu le citește și nu le scrie nimeni din client, nici omul lotului, nici owner-ul', async () => {
  for (const uid of [null, 'om', 'aud', 'tot', 'own', 'ucit']) {
    await assertFails(getDoc(doc(ca(uid), 'utilizare/k3j9x0a1b2c3d4e5-1')));
    await assertFails(getDocs(collection(ca(uid), 'utilizare')));
    await assertFails(getDocs(query(collection(ca(uid), 'utilizare'), where('uid', '==', 'om'))));
    await assertFails(getDoc(doc(ca(uid), 'limiteUtilizare/om_1')));
    await assertFails(setDoc(doc(ca(uid), 'utilizare/k3j9x0a1b2c3d4e5-2'), { schema: 1, uid: uid ?? 'x', evenimente: [] }));
    await assertFails(deleteDoc(doc(ca(uid), 'utilizare/k3j9x0a1b2c3d4e5-1')));
    await assertFails(setDoc(doc(ca(uid), 'limiteUtilizare/om_1'), { numar: 0 }));
  }
});

test('colecțiile aplicației vechi sunt refuzate, chiar și omului lor', async () => {
  await assertFails(getDoc(doc(ca('om'), 'users/om')));
  await assertFails(setDoc(doc(ca('om'), 'users/om'), { nume: 'altul' }));
  await assertFails(getDoc(doc(ca('om'), 'customers/om')));
  await assertFails(getDocs(collection(ca('own'), 'users')));
});
