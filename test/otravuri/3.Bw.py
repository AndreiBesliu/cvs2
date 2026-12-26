# Lista de otrăvuri a feliei 3.Bw (auditul din 21.12, felia 7; ADR 0156), 26.12.2026, aleasă de autor: salvarea și curățarea
# de noapte care se calcă (numărul urcărilor înaintea verificării, reverificarea la încheiere), partea care trebuie să fie a
# unui fișier cerut, autorul unui tichet fără citire din Firestore, codurile refuzurilor și textul lor în limba omului.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. Seturile `server`, `curatare`, `abonament` și `reguli` în
# `firebase emulators:exec --only auth,firestore,storage --project demo-cncvs2`; `e2e` cu `scripts/otravuri-emulatoare.py`.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'functions/src/proiecte/actiuni.ts'
P = 'functions/src/abonamente/plata.ts'
R = 'firestore.rules'
RP = 'src/app/refuzProiecte.ts'
RA = 'src/app/refuzAbonament.ts'
FP = 'src/app/Proiectele.tsx'

# ── Cursa salvării cu curățarea ──────────────────────────────────────────────────────────────────────────────────────
o('K01', A, "  const creste = (tx: Transaction): void => { tx.set(refSincron(db, uid), { nrUrcari: FieldValue.increment(1) }, { merge: true }); };",
  "  const creste = (_tx: Transaction): void => {};", 'curatare',
  'numărul urcărilor nu crește înaintea verificării: lotul curățării dintre verificare și urcare șterge fișierul')
o('K02', A, "  if (toate.some((x) => !lipsite.has(x.sha256) && !inCont.has(x.sha256))) {", "  if (toate.some(() => false)) {", 'curatare',
  'încheierea nu mai cere fișierele găsite în cont: versiunea numește un fișier scos')
o('K03', A, "  if (toate.some((x) => !lipsite.has(x.sha256) && !inCont.has(x.sha256))) {", "  if (toate.some((x) => !inCont.has(x.sha256))) {", 'server',
  'și fișierele de urcat sunt cerute în cont: nicio salvare cu fișiere noi nu se mai încheie')
# ── 3.Bw-7: refuzul fără contor, urcarea expirată, partea rescrisă ──────────────────────────────────────────────────
o('N01', A, "    plafoane(s, p !== null && p.exists, l, acum);\n", '', 'curatare',
  'rata și plafonul proiectelor se judecă după creșterea contorului: un refuz oprește curățarea')
o('N02', A, "    if (s.folosit + nevoie(toate) > spatiu) return { conflict: null, strans: { folosit: s.folosit, spatiu } };\n", '', 'curatare',
  'spațiul nu se judecă înaintea creșterii: refuzul „plin” oprește curățarea')
o('N03', A, "    if (pre.strans.folosit + deAdus > pre.strans.spatiu) throw preaPlin(pre.strans.folosit, deAdus, pre.strans.spatiu);\n", '', 'curatare',
  'aproape plin: refuzul spațiului vine abia după contor')
o('N04', A, "    const deAdus = nevoie(toate.filter((x) => !are.has(x.sha256)));", "    const deAdus = nevoie(toate);", 'curatare',
  'aproape plin: ce e deja în cont se socotește din nou și salvarea e refuzată')
o('N05', A, "      if (!(await tx.get(colUrcari(db, uid).doc(id))).exists) throw", "      if (false) throw", 'curatare',
  'o urcare expirată, scoasă de curățare, mai pune fișiere fără părți')
o('N06', A, "    if (u.get('incheiere') === true) throw", "    if (false) throw", 'server', 'o parte se rescrie cât merge încheierea')
o('N07', A, "    tx.update(ru, { incheiere: true });", "    void ru;", 'server', 'încheierea nu mai marchează urcarea')
o('N08', A, "    if (Object.values(marcaje).some((t) => acum - intreg(t) < SCRIERE_MAX_MS)) throw", "    if (false) throw", 'server',
  'încheierea pornește cât o parte încă se scrie')
o('N09', A, "tx.update(ref, { trimis: trimis + octeti, [`scrieri.${scriere}`]: acum });", "tx.update(ref, { trimis: trimis + octeti });", 'server',
  'scrierile în curs nu se mai marchează')
o('N10', A, "    await colUrcari(db, uid).doc(c.urcare).update({ [`scrieri.${scriere}`]: FieldValue.delete() })", "    await Promise.resolve()", 'server',
  'marcajul nu se scoate: urcarea nu se mai poate încheia')
# ── 3.Bw-8: calea strâmtă, marcajul vechi, urcările deschise, termenul încheierii ─────────────────────────────────
o('N11', A, "    await db.runTransaction(async (tx) => { creste(tx); });\n", '', 'curatare',
  'aproape plin: numărul urcărilor nu crește, lotul curățării șterge fișierul tocmai verificat')
o('N12', A, "some((t) => acum - intreg(t) < SCRIERE_MAX_MS)", "some(() => true)", 'server', 'un marcaj rămas blochează urcarea toată ziua')
o('N13', A, "  const scriere = randomUUID();\n  await db.runTransaction(async (tx) => {\n", "  let scriere = '';\n  await db.runTransaction(async (tx) => {\n    scriere = randomUUID();\n",
  'server', 'fiecare reîncercare a tranzacției pune alt marcaj, rămas sus')
o('N14', A, "      for (const d of [...expirate, ...peste]) tx.delete(d.ref);\n", '', 'server', 'urcările scoase își păstrează documentul')
o('N15', A, "    for (const id of scoase) await stergePartileUrcarii", "    for (const id of []) await stergePartileUrcarii", 'server',
  'părțile urcărilor scoase rămân în Storage')
o('N16', A, "if (!pastrate.has(x.nume.slice(0, x.nume.lastIndexOf('/')))) await f.sterge(x.nume);", "await f.sterge(x.nume);", 'server',
  'se șterg și părțile fișierelor puse în cont din urcarea scoasă')
o('N17', A, "- (l.deschise ?? URCARI_DESCHISE) + 1));", "- (l.deschise ?? URCARI_DESCHISE)));", 'server', 'plafonul urcărilor deschise lasă una în plus')
o('N18', A, "const expirate = vechi.filter((d) => intreg(d.get('expira')) < acum);", "const expirate: typeof vechi = [];", 'server',
  'urcările expirate nu pleacă la începere')
o('N19', 'functions/src/proiecte/curatare.ts', "    await stergePartileUrcarii(db, f, uid, u.id);\n", '', 'curatare',
  'curățarea lasă părțile urcării expirate, iar oprirea pasului 4 le ține pentru totdeauna')
o('T09', 'src/cloud/contEditor.ts', "cerere.actiune === 'incheie' ? 320_000 : 120_000", "cerere.actiune === 'incheie' ? 120_000 : 120_000", 'ui',
  'clientul renunță la încheiere înaintea serverului')
o('T10', 'src/app/PanouAbonament.tsx', "if (config === null) return Promise.reject(new Error(t('abonament.refuz.instanta')));", "if (config === null) return Promise.reject(new Error(t('abonament.offline')));", 'ui',
  'instanța fără conturi se spune „fără internet”')

# ── Partea unui fișier cerut ──────────────────────────────────────────────────────────────────────────────────────────
o('S01', A, "    if (lipsa.get(p.sha256) !== p.marime) throw", "    if (false) throw", 'server', 'o parte trece cu orice mărime și pentru orice fișier')
o('S02', A, "    if (lipsa.get(p.sha256) !== p.marime) throw", "    if (!lipsa.has(p.sha256)) throw", 'server', 'mărimea declarată nu se mai cere')
# ── Autorul și tichetul ──────────────────────────────────────────────────────────────────────────────────────────────
o('R01', R, "      allow read: if are('tichete.citeste') || are('tichete.raspunde');\n\n      // Poza planșei",
  "      allow read: if are('tichete.citeste') || are('tichete.raspunde') || (request.auth != null && resource.data.autor == request.auth.uid);\n\n      // Poza planșei",
  'reguli', 'autorul iar citește documentul, cu cine din echipă a răspuns')
o('R02', R, "        allow get: if are('tichete.citeste') || are('tichete.raspunde');",
  "        allow get: if are('tichete.citeste') || are('tichete.raspunde') || (request.auth != null && get(/databases/$(database)/documents/tichete/$(id)).data.autor == request.auth.uid);",
  'reguli', 'autorul iar citește poza din Firestore')
# ── Codurile (server) ────────────────────────────────────────────────────────────────────────────────────────────────
o('C01', A, "codRefuz('plin-spatiu', { folosit: folosit + adaug, spatiu })", "codRefuz('plin-spatiu', { folosit: adaug, spatiu })", 'server',
  'spațiul arătat nu cuprinde ce e deja în cont')
o('C02', A, "codRefuz('plin-numar', { maxim: l.proiecte }));\n  }", "codRefuz('plin-spatiu'));\n  }", 'server', 'plafonul proiectelor spune alt cod')
o('C03', A, "codRefuz('prea-des', { maxim: l.urcariPeOra })", "codRefuz('prea-des')", 'server', 'rata nu mai poartă plafonul')
o('C04', A, "new HttpsError('failed-precondition', 'proiectul e în coș; readu-l întâi', codRefuz('in-cos'))", "new HttpsError('failed-precondition', 'proiectul e în coș; readu-l întâi')",
  'server', 'proiectul din coș fără cod: textul devine cel general')
o('C05', P, "'confirmă întâi adresa de e-mail', codRefuz('email-neconfirmat')", "'confirmă întâi adresa de e-mail'", 'abonament', 'adresa neconfirmată fără cod')
# ── Textul (aplicația) ───────────────────────────────────────────────────────────────────────────────────────────────
o('T01', RP, "  if (refuz !== null) {\n", "  if (refuz !== null && cod !== 'functions/resource-exhausted') {\n", 'ui',
  'plafoanele nu mai au textul codului lor')
o('T02', RP, "  return { cheie: 'proiecte.cont.refuz.necunoscut' };", "  return null;", 'ui', 'un cod necunoscut lasă mesajul serverului la vedere')
o('T03', RP, "Object.hasOwn(CHEI, d.refuz)", "d.refuz in CHEI", 'ui', 'un cod ca „constructor” trece de tabel')
o('T04', RA, "  return { cheie: 'abonament.refuz.necunoscut' };", "  return null;", 'ui', 'abonamentul: un cod necunoscut lasă mesajul serverului')
o('T05', RA, "  if (cod === 'cont/altul') return { cheie: 'abonament.refuz.altul' };\n", '', 'ui', 'contul schimbat arată mesajul intern, în română')
o('T06', RP, "  if (!cod.startsWith('functions/')) return null;\n", '', 'ui', 'o eroare a browserului primește mesajul contului')
o('T07', RA, "  if (cod === 'cont/indisponibil') return { cheie: 'abonament.refuz.instanta' };\n", '', 'ui',
  'instanța fără conturi arată mesajul brut')
o('T08', RP, "if (cod === 'cont/indisponibil') return { cheie: 'proiecte.cont.refuz.instanta' };", "if (cod === 'cont/indisponibil') return { cheie: 'proiecte.cont.refuz.retea' };", 'ui',
  'instanța fără conturi, spusă ca o legătură căzută')
o('E01', FP, "  return r === null ? motiv(e) : t(r.cheie, r.val);", "  return motiv(e);", 'e2e', 'fereastra Proiectele arată iar mesajul serverului')

SETURI = {
    # Câte un singur fișier de emulator pe set: două în același `node --test` rulează în paralel pe același emulator și își
    # golesc unul altuia documentele (verdictele lor nu contează).
    'server': ['functions/test/proiecte.emulator.test.ts'],
    'curatare': ['functions/test/proiecte.curatare.emulator.test.ts'],
    'abonament': ['functions/test/abonament.emulator.test.ts'],
    'reguli': ['functions/test/reguli.emulator.test.ts'],
    'ui': ['test/unit/refuzServer.test.ts'],
}
E2E = ['test/e2e-emulator/proiecte.emulator.spec.ts']
GREP = {'E01': 'un refuz al contului'}
