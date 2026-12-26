# Lista de otrăvuri a feliei 15.C↑e-1 (proiectele în cont: callable-ul `proiecte`; ADR 0371 §1–§4), 12.12.2026, alese de
# autor: forma cererii, dreptul (`cloud`, contul deschis), versiunea văzută (la începere și la încheiere), ce lipsește din
# cont, amprentele (partea unică la trimitere, fișierul în mai multe părți și scheletul la încheiere), părțile lipsă,
# plafoanele (spațiul, proiectele, rata, cât primește o urcare, versiunile păstrate, `deMaturat`), urcarea expirată sau a
# altui cont, fișierele altui cont la coborâre, spațiul folosit, regulile (nimic din client).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit, în
# `firebase emulators:exec --only firestore,storage --project demo-cncvs2`.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'functions/src/proiecte/actiuni.ts'
C = 'shared/proiecteCont.ts'

# Forma cererii.
o('F01', C, '      if (!f || vazute.has(f.sha256)) return null;', '      if (!f) return null;', 'server', 'o resursă repetată (sau scheletul printre resurse) trece')
o('F02', C, '    if (total > VERSIUNE_MAX_OCTETI) return null;', '', 'server', 'o versiune peste 1 GiB trece')
o('F03', C, '    if (proiect === null && vazuta !== 0) return null;\n', '', 'server', 'un proiect nou cu o versiune văzută trece')
o('F04', C, '    if (date.length !== 4 * Math.ceil(marimeParte(marime, n) / 3)) return null;\n', '', 'server', 'o parte de altă lungime trece de formă')
o('F05', C, "  return n.length > 0 && n.length <= NUME_MAX ? n : null;", '  return n;', 'server', 'numele gol sau prea lung trece')

# Dreptul și contul.
o('D01', A, "    if (!(await poateScrie(tx, db, uid, acum))) {\n      throw new HttpsError('permission-denied', 'planul contului nu permite scrierea în cont; proiectele din cont se pot doar vedea și aduce', codRefuz('fara-drept'));",
  "    if (false && !(await poateScrie(tx, db, uid, acum))) {\n      throw new HttpsError('permission-denied', 'planul contului nu permite scrierea în cont; proiectele din cont se pot doar vedea și aduce', codRefuz('fara-drept'));",
  'server', 'proba trecută începe o salvare în cont')
o('D02', A, "  if (!(await refCont(db, uid).get()).exists) throw new HttpsError('failed-precondition', 'contul nu e deschis încă; confirmă adresa', codRefuz('cont-neconfirmat'));\n", '',
  'server', 'coborârea fără cont deschis')

# Versiunea văzută.
o('V01', A, "    if (p !== null && intreg(p.get('versiune')) !== c.vazuta) return { conflict: conflict(p), strans: null };\n", '', 'server',
  'o versiune văzută mai veche nu e conflict la începere')
o('V02', A, "    if (intreg(p.get('versiune')) !== vazuta || (!p.exists && u.get('nou') !== true)) {",
  "    if (!p.exists && u.get('nou') !== true) {", 'server', 'a doua salvare de pe aceeași versiune o acoperă pe prima')
o('V03', A, "  return { ok: true, stare: 'conflict', versiune: pr?.versiune ?? 0, la: pr?.versiuni[0]?.la ?? 0 };",
  "  return { ok: true, stare: 'conflict', versiune: pr?.versiune ?? 0, la: 0 };", 'server', 'conflictul nu spune când a fost pusă versiunea din cont')

# Ce lipsește și amprentele.
o('L01', A, '  const lipsa = toate.filter((x) => !inCont.has(x.sha256));', '  const lipsa = toate;', 'server', 'urcă și fișierele pe care contul le are')
o('L02', A, "    if (partiFisier(p.marime) === 1 && sha256(o) !== p.sha256) throw new HttpsError('invalid-argument', 'partea: octeții nu au amprenta fișierului', codRefuz('fisier-stricat'));",
  '    void sha256;', 'server', 'o parte unică cu alți octeți decât amprenta trece la trimitere')
o('L03', A, "  if (h.digest('hex') !== x.sha256) throw new HttpsError('invalid-argument', 'octeții unui fișier al salvării nu au amprenta lui', codRefuz('fisier-stricat'));\n", '',
  'server', 'un fișier în mai multe părți, schimbat, trece la încheiere')
o('L04', A, "    if (i === 0 && eSchelet && !ZIP.every((b, k) => o[k] === b)) throw new HttpsError('invalid-argument', 'scheletul versiunii nu e o arhivă .cvs2', codRefuz('fisier-stricat'));\n", '',
  'server', 'un schelet care nu e arhivă trece')
o('L05', A, '    if (!primite.has(`${prefix}/${i}`)) throw', '    if (false) throw', 'server', 'o parte lipsă nu se vede')
o('L06', A, '  if (n === 1 && !eSchelet) return;', '  if (n === 1 || !eSchelet) return;', 'server', 'fișierele mari nu se mai citesc la încheiere')
o('L07', A, "  if (o.length !== marimeParte(p.marime, p.n) || o.toString('base64') !== p.date) throw", '  if (false) throw', 'server',
  'base64 necanonic trece (caractere străine ignorate la decodare)')

# Plafoanele.
o('P01', A, '      if (s.folosit + deUrcat + octeti.length > spatiu) throw preaPlin(s.folosit, deUrcat + octeti.length, spatiu);\n', '', 'server', 'spațiul contului nu se judecă la începere')
o('P02', A, "  if (!existaProiectul && s.numar >= l.proiecte) {\n    throw new HttpsError('resource-exhausted', `contul are deja",
  "  if (!existaProiectul && s.numar > l.proiecte) {\n    throw new HttpsError('resource-exhausted', `contul are deja", 'server', 'un proiect în plus peste plafon')
o('P03', A, '  if (inFereastra >= l.urcariPeOra) throw', '  if (inFereastra > l.urcariPeOra) throw', 'server', 'o salvare în plus pe oră')
o('P04', A, '  const fereastraNoua = acum - s.fereastraDe >= ORA_MS;', '  const fereastraNoua = false;', 'server', 'fereastra ratei nu se mai golește')
o('P05', A, "    if (trimis + octeti > 2 * intreg(u.get('nevoie'))) throw", '    if (false) throw', 'server', 'o urcare primește oricât')
o('P06', A, '    const versiuni = [noua, ...vechi].slice(0, l.versiuni);', '    const versiuni = [noua, ...vechi];', 'server', 'toate versiunile se păstrează')
o('P07', A, "...(scoase > 0 ? { deMaturat: true } : {}),", '', 'server', 'o versiune scoasă nu cere curățarea de noapte')
o('P08', A, '      ...(p.exists ? {} : { numar: s.numar + 1 }), ', '      ', 'server', 'proiectele noi nu se numără')
o('P09', A, "      if (adaug > 0) tx.set(refSincron(db, uid), { folosit: FieldValue.increment(adaug) }, { merge: true });\n", '', 'server',
  'fișierele noi nu cresc spațiul folosit')
o('P10', A, '        if (docs[k]?.exists) return;\n', '', 'server', 'un fișier deja în cont se numără de două ori')

# Urcările și fișierele altui cont, expirarea.
o('U01', A, "  if (acum > intreg(u.get('expira'))) throw", '  if (false) throw', 'server', 'urcarea expirată se folosește')
o('U02', A, "    if (!d) throw new HttpsError('not-found', 'un fișier cerut nu e în cont', codRefuz('lipsa-din-cont'));", "    if (!d) continue;", 'server',
  'coborârea sare fișierele care nu sunt în cont')
o('U03', A, "    if (c.n >= partiFisier(marime)) throw new HttpsError('invalid-argument', 'partea cerută nu e a fișierului');\n", '', 'server',
  'o parte în afara fișierului se cere')
o('U04', A, '    if (parti.length > 0 && octeti + m > CERERE_OCTETI) break;', '', 'server', 'coborârea nu se oprește la plafonul răspunsului')
# 3.Bs (23.12): mutată pe codul de azi (90be93fcd: între ștergerea urcării și răspuns, cererea curățării de noapte)
o('U05', A, '    tx.delete(ru);\n    if (scoase > 0) curata();', '    if (scoase > 0) curata();', 'server',
  'urcarea încheiată rămâne și se mai poate folosi')

SETURI = {
    'server': ['functions/test/proiecte.emulator.test.ts'],
}
