# Lista de otrăvuri a feliei 15.C↑e-4 (versiunile și coșul contului în fereastra „Proiectele”, spațiul proiectelor din cont în
# /admin; ADR 0371 §1, §4), 13.12.2026, alese de autor. Partea pură („pur”): zilele rămase în coșul contului, setarea spațiului
# (citirea, cererea, marginile, implicitul). Serverul („srv”, `functions/test/conturiAdmin.emulator.test.ts`, în
# `firebase emulators:exec --only auth,firestore --project demo-cncvs2`): scrierea setărilor prin unire, schimbarea doar a
# spațiului, citirea proiectelor unui cont. Fereastra și adminul („e2e”, pe emulatoare, cu `scripts/otravuri-emulatoare.py`):
# versiunea veche adusă nelegată, coșul, ștergerea de tot după întrebare, salvarea din nou; câmpul spațiului și istoricul lui;
# rândul proiectelor din Utilizatori.
# Unitarele și serverul: `scripts/otravuri.py LISTA lot …`, dintr-o clonă, după commit. E2e: în
# `firebase emulators:exec --only auth,firestore,functions,storage --project demo-cncvs2`, cu
# `python3 -X utf8 scripts/otravuri-emulatoare.py LISTA ID …`.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/app/proiectContCalcul.ts'
C = 'shared/conturiPlan.ts'
K = 'shared/conturi.ts'
R = 'shared/proiecteCont.ts'
A = 'functions/src/conturi/admin.ts'
B = 'src/app/proiectCont.ts'
W = 'src/app/Proiectele.tsx'
S = 'src/admin/setari/FilaSetari.tsx'
I = 'src/admin/setari/istoric.ts'
U = 'src/admin/utilizatori/FilaUtilizatori.tsx'

# Partea pură.
o('P01', P, 'Math.max(0, Math.ceil((stersLa + ZILE_COS_CONT * ZI_MS - acum) / ZI_MS))', 'Math.max(0, Math.floor((stersLa + ZILE_COS_CONT * ZI_MS - acum) / ZI_MS))',
  'pur', 'zilele rămase se rotunjesc în jos')
o('P02', P, 'Math.max(0, Math.ceil((stersLa + ZILE_COS_CONT * ZI_MS - acum) / ZI_MS))', 'Math.ceil((stersLa + ZILE_COS_CONT * ZI_MS - acum) / ZI_MS)', 'pur',
  'după 30 de zile, zile negative')
o('C01', C, " && inMargini('spatiuProiecteMb', spatiuProiecteMb)\n", '\n', 'pur', 'un spațiu în afara marginilor se cere')
o('C02', C, "spatiuProiecteMb: ia('spatiuProiecteMb') };", 'spatiuProiecteMb: SETARI_IMPLICITE.spatiuProiecteMb };', 'pur', 'spațiul salvat nu se citește')
o('C03', K, 'spatiuProiecteMb: { min: 10, max: 100_000 }', 'spatiuProiecteMb: { min: 1, max: 100_000 }', 'pur', 'marginea de jos a spațiului')
o('C04', R, 'export const SPATIU_IMPLICIT_MB = 500;', 'export const SPATIU_IMPLICIT_MB = 400;', 'pur', 'alt spațiu implicit')

# Serverul.
o('S01', A, "    tx.set(ref, { schema: 1, ...setari, modificatLa: cand, modificatDe: uid }, { merge: true });",
  "    tx.set(ref, { schema: 1, ...setari, modificatLa: cand, modificatDe: uid });", 'srv', 'salvarea setărilor șterge grația abonamentelor')
o('S02', A, '\n      && inainte.spatiuProiecteMb === setari.spatiuProiecteMb) {', ') {', 'srv', 'doar spațiul schimbat nu se scrie')
o('S03', A, "    if (!eu.permisiuni.has('conturi.citeste') && !eu.permisiuni.has('conturi.administreaza')) {", '    if (false) {', 'srv',
  'proiectele unui cont, pentru oricine')
o('S04', A, "proiecte: intreg(s?.['numar'])", "proiecte: intreg(s?.['nrUrcari'])", 'srv', 'alt număr de proiecte')
o('S05', A, 'spatiu: spatiuDin(setari) };', 'spatiu: spatiuDin(undefined) };', 'srv', 'spațiul implicit în loc de cel setat')
o('S06', A, "  if (!esteUid(tinta)) throw argument('uid-ul contului');\n  return db.runTransaction(async (tx) => {\n    const eu = await drepturiIn(tx, db, uid);\n    if (!eu.permisiuni.has('conturi.citeste')",
  "  return db.runTransaction(async (tx) => {\n    const eu = await drepturiIn(tx, db, uid);\n    if (!eu.permisiuni.has('conturi.citeste')", 'srv', 'un uid stricat ajunge la Firestore')

# Fereastra și adminul, pe emulatoare.
VC = ('test/e2e-emulator/proiecte.emulator.spec.ts', 'versiunile și coșul din cont')
o('E01', B, '  const legat = v.v === o.inCont.versiune;', '  const legat = true;', 'e2e', 'versiunea veche vine legată')
o('E02', B, '  const ceruta = o.versiune ?? o.inCont.versiune;', '  const ceruta = o.inCont.versiune;', 'e2e', 'se aduce ultima versiune în locul celei cerute')
o('E03', W, "onClick={() => { cosulContului(pc, 'readu'); }}", "onClick={() => { cosulContului(pc, 'sterge'); }}", 'e2e', '„Readu” nu readuce')
o('E04', B, '    if (inceput.versiune === 0 && o.peste === undefined && leg) return salveazaInCont({ ...o, peste: 0 });\n', '', 'e2e',
  'după ștergerea de tot, salvarea întreabă de o versiune inexistentă')
o('E05', W, "onClick={() => { setIntrebare(`cont:${pc.id}`); }}", "onClick={() => { cosulContului(pc, 'stergeDeTot'); }}", 'e2e',
  'ștergerea de tot fără întrebare')
o('E06', W, '    const veche = versiune !== undefined && versiune !== pc.versiune;', '    const veche = false;', 'e2e', 'versiunea veche vine cu numele proiectului')
o('U01', S, 'spatiuProiecteMb: Number(spatiu) });', 'spatiuProiecteMb: initiale.spatiuProiecteMb });', 'e2e', 'câmpul spațiului nu se salvează')
o('U02', I, "['zilePastrareTichete', 'tichete'], ['spatiuProiecteMb', 'spatiu'],", "['zilePastrareTichete', 'tichete'],", 'e2e', 'istoricul nu spune spațiul')
o('U03', U, "{t('admin.util.proiecte', { n: r.proiecte, folosit: mb(r.folosit), spatiu: mb(r.spatiu) })}",
  "{t('admin.util.proiecte', { n: r.proiecte, folosit: mb(r.spatiu), spatiu: mb(r.spatiu) })}", 'e2e', 'spațiul folosit arată spațiul contului')

SETURI = {
    'pur': ['test/unit/proiecte.cont.test.ts', 'test/unit/conturi.test.ts', 'test/unit/conturiPlan.test.ts'],
    'srv': ['functions/test/conturiAdmin.emulator.test.ts'],
}
E2E = ['test/e2e-emulator/proiecte.emulator.spec.ts', 'test/e2e-emulator/utilizatori.emulator.spec.ts']
SETARI = ('test/e2e-emulator/utilizatori.emulator.spec.ts', 'setările: implicitele până la prima salvare')
CITESTE = ('test/e2e-emulator/utilizatori.emulator.spec.ts', 'un rol care doar citește conturile vede fila Utilizatori')
GREP = {**{x['id']: VC for x in O if x['id'].startswith('E')}, 'U01': SETARI, 'U02': SETARI, 'U03': CITESTE}
