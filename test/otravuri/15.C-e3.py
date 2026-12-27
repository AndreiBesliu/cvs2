# Lista de otrăvuri a feliei 15.C↑e-3 (fereastra „Proiectele” cu proiectele din cont; ADR 0371 §1–§3), 13.12.2026, alese de
# autor. Partea pură („pur”, `test/unit/proiecte.cont.test.ts`): loturile urcării și ale coborârii, asamblarea, starea față de
# cont, base64-ul, scheletul fără resurse, legătura din listă. Fereastra („e2e”, pe emulatoare, cu
# `scripts/otravuri-emulatoare.py`): salvarea peste versiunea văzută, aducerea resurselor, legătura după salvare și după
# aducere, proiectul din cont refolosit la a doua salvare, întrebarea versiunii mai noi.
# Unitarele: `scripts/otravuri.py LISTA lot …`, dintr-o clonă, după commit. E2e: în
# `firebase emulators:exec --only auth,firestore,functions,storage --project demo-cncvs2`, cu
# `python3 -X utf8 scripts/otravuri-emulatoare.py LISTA baza ID …`.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/app/proiectContCalcul.ts'
F = 'src/app/fisierCvs2.ts'
L = 'src/app/proiecteLista.ts'
B = 'src/app/proiectCont.ts'
W = 'src/app/Proiectele.tsx'
D = 'src/app/proiecteBaza.ts'

# Partea pură.
o('P01', P, '      if (lot.length > 0 && (octeti + m > buget || lot.length >= PARTI_CERUTE)) {', '      if (lot.length > 0 && (octeti + m > buget + PARTE_OCTETI || lot.length >= PARTI_CERUTE)) {', 'pur', 'un lot trece de buget')
o('P02', P, '    for (let n = 0; n < partiFisier(f.marime); n += 1) {\n      const m', '    for (let n = 0; n < partiFisier(f.marime); n += 2) {\n      const m', 'pur',
  'o parte din două nu se trimite')
o('P03', P, '  for (let i = 0; i < toate.length; i += max) loturi.push(toate.slice(i, i + max));',
  '  for (let i = 0; i < toate.length; i += max) loturi.push(toate.slice(i, i + max - 1));', 'pur', 'o parte pe lot nu se cere')
o('P04', P, '    if (o.length !== marimeParte(f.marime, p.n)) return false;\n', '', 'pur', 'o parte de altă lungime se primește')
o('P05', P, '    if (!f || p.marime !== f.marime || ', '    if (!f || ', 'pur', 'o parte a unui fișier de altă mărime se primește')
o('P06', P, '    return f && f.primite.size === partiFisier(f.marime) ? f.octeti : null;', '    return f && f.primite.size > 0 ? f.octeti : null;', 'pur',
  'fișierul se dă înainte să fi venit toate părțile')
o('P07', P, "  if (leg.uid !== uid) return 'alt-cont';\n", '', 'pur', 'legătura cu alt cont se judecă la fel')
o('P08', P, 'aiciNou = ultimaRev !== null && ultimaRev > leg.rev;', 'aiciNou = ultimaRev !== null && ultimaRev >= leg.rev;', 'pur',
  'proiectul abia salvat pare mai nou aici')
o('P09', P, '  for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode(...o.subarray(i, i + 0x8000));',
  '  for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode(...o.subarray(i, i + 0x7fff));', 'pur', 'base64 pierde un octet pe bucată')
o('F01', F, '    ...(c.resurseAfara === true ? [] : resurse.map(', '    ...(c.resurseAfara === false ? [] : resurse.map(', 'pur', 'scheletul ține și resursele')
o('L01', L, "\n    && (o['cont'] === undefined || esteLegaturaCont(o['cont']));", ';', 'pur', 'o legătură stricată trece')
o('L02', L, "numar(o['versiune'], 1)", "numar(o['versiune'], 0)", 'pur', 'versiunea 0 trece')

# Fereastra, pe emulatoare.
o('E01', B, 'vazuta: o.peste ?? leg?.versiune ?? 0, schelet', 'vazuta: leg?.versiune ?? 0, schelet', 'e2e', '„Scrie ca versiune nouă” întreabă din nou')
o('E02', B, "  return randuri.filter((r) => !aici.has(r.amprenta) && !(r.fel === 'dala' && daleAici.has(r.amprenta)));", '  return randuri.filter(() => false);', 'e2e',
  'resursele nu se aduc')
o('E03', B, '  await punResursele(resurse);\n', '', 'e2e', 'resursele aduse nu se pun în baze')
o('E04', B, '  await leagaDeCont(proiect.id, { uid: o.uid, id: o.inCont.id, versiune: o.inCont.versiune, rev });\n', '', 'e2e', 'proiectul adus nu e legat')
o('E05', B, '  await leagaDeCont(o.id, { uid: o.uid, id: pusa.proiect, versiune: pusa.versiune, rev: v.rev });\n', '', 'e2e', 'proiectul salvat nu e legat')
o('E06', B, "    actiune: 'incepe', proiect: leg?.id ?? null,", "    actiune: 'incepe', proiect: null,", 'e2e', 'a doua salvare face alt proiect în cont')
o('E07', W, '          return citesteCont().then(() => { setStare(\'\'); setConflict({ p, versiune: r.versiune, la: r.la }); });',
  "          return citesteCont().then(() => { setStare(''); });", 'e2e', 'versiunea mai nouă din cont nu întreabă nimic')
o('E08', D, '      magazin.put((cont === null ? rest : { ...rest, cont }) satisfies ProiectListat);', '      magazin.put(rest satisfies ProiectListat);', 'e2e',
  'legătura nu se scrie în listă')

SETURI = {
    'pur': ['test/unit/proiecte.cont.test.ts'],
}
E2E = ['test/e2e-emulator/proiecte.emulator.spec.ts']
GREP = {x['id']: 'două browsere ale aceluiași cont' for x in O if x['set'] == 'e2e'}
