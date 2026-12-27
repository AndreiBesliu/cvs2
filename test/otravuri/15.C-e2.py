# Lista de otrăvuri a feliei 15.C↑e-2 (coșul din cont și curățarea de noapte; ADR 0371 §2), 12.12.2026, alese de autor: coșul
# (ștergerea fără `cloud`, numărarea, refuzul scrierii în coș, readucerea sub plafon și cu `cloud`, ștergerea de tot doar din
# coș), marcajele curățării, curățarea (coșul de 30 de zile, urcările expirate, fișierele numite de versiunile păstrate și de
# urcările valabile, spațiul scăzut, Storage orfan și cel păstrat, instantaneul cu `nrUrcari`, `deMaturat`, marcajul la capăt)
# și conflictul la încheiere. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit, în
# `firebase emulators:exec --only firestore,storage --project demo-cncvs2`.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'functions/src/proiecte/actiuni.ts'
C = 'functions/src/proiecte/curatare.ts'

# Coșul.
o('K01', A, "      tx.set(rs, { numar: Math.max(0, s.numar - 1), schimbatLa: cand }, { merge: true });\n", '', 'server', 'un proiect din coș se numără încă')
o('K02', A, '    if (inCos(p)) throw refuzCos();\n    if (p !== null', '    if (p !== null', 'server', 'se scrie peste un proiect din coș')
o('K03', A, "      if (s.numar >= l.proiecte) throw new HttpsError('resource-exhausted', `contul are deja ${s.numar} proiecte (cel mult ${l.proiecte})`, codRefuz('plin-numar', { maxim: l.proiecte }));\n      tx.update(rp, { stersLa: FieldValue.delete() });",
  "      tx.update(rp, { stersLa: FieldValue.delete() });", 'server', 'readus peste plafon')
o('K04', A, "      if (!scrie) throw new HttpsError('permission-denied', 'planul contului nu permite scrierea în cont', codRefuz('fara-drept'));\n      if (s.numar",
  '      if (s.numar', 'server', 'readus fără `cloud`')
o('K05', A, "      throw new HttpsError('failed-precondition', 'doar un proiect din coș se șterge de tot; șterge-l întâi', codRefuz('doar-din-cos'));",
  "      tx.delete(rp); return { ok: true, proiect, stersLa: null, sters: true };", 'server', 'șters de tot din afara coșului')
o('K06', A, "    tx.set(rs, { deMaturat: true, folosit: Math.max(0, s.folosit - liste), schimbatLa: cand }, { merge: true });\n    curata();\n    return { ok: true, proiect, stersLa: null, sters: true };",
  "    tx.set(rs, { deMaturat: true, folosit: Math.max(0, s.folosit - liste), schimbatLa: cand }, { merge: true });\n    return { ok: true, proiect, stersLa: null, sters: true };", 'server', 'ștergerea de tot nu cere curățarea')
o('K07', A, '  return () => {\n    tx.set(r, { dupa: Math.min(dupa, vechi)', '  return () => {\n    if (r) return;\n    tx.set(r, { dupa: Math.min(dupa, vechi)', 'server', 'niciun marcaj al curățării')
o('K08', A, "      tx.set(rs, { deMaturat: true, schimbatLa: Timestamp.fromMillis(acum) }, { merge: true });\n      curata();\n      return conflict(p);",
  "      return conflict(p);", 'server', 'un conflict la încheiere lasă părțile pentru totdeauna')

# Curățarea.
o('C01', C, ".where('stersLa', '<=', Timestamp.fromMillis(acum - ZILE_COS_CONT * ZI_MS)).get();", ".where('stersLa', '<=', Timestamp.fromMillis(acum)).get();",
  'server', 'proiectele din coș pleacă înaintea celor 30 de zile')
o('C02', C, '    for (const u of expirate) await u.ref.delete();\n', '', 'server', 'urcările expirate rămân')
o('C03', C, "    for (const r of l.resurse) folosite.add(r.sha256);\n", '', 'server', 'resursele versiunilor păstrate se scot')
o('C04', C, "  for (const id of [...listeVersiuni, ...urcariValabile]) {", '  for (const id of [...listeVersiuni]) {', 'server',
  'fișierele numite doar de o urcare valabilă se scot')
o('C05', C, "      tx.set(refSincron(db, uid), { folosit: FieldValue.increment(-suma) }, { merge: true });\n", '', 'server', 'spațiul nu scade')
o('C06', C, "      if (intreg(s.get('nrUrcari')) !== inst.nrUrcari) throw new Oprit();\n      const suma", '      const suma', 'server',
  'o urcare începută după instantaneu nu oprește ștergerea')
o('C07', C, "      if (!pastreaza) await f.sterge(o.nume);", '      void pastreaza;', 'server', 'Storage orfan rămâne')
o('C08', C, "(urcariValabile.has(n[0]!) || pastrate.has(", '(pastrate.has(', 'server', 'părțile unei urcări valabile se scot din Storage')
o('C09', C, "    tx.set(refSincron(db, uid), { deMaturat: false }, { merge: true });\n", '', 'server', '`deMaturat` rămâne')
o('C10', C, '    else if (urmatoare.length === 0) tx.delete(refCuratare(db, uid));', '    else if (urmatoare.length === 0) return;', 'server',
  'marcajul nu pleacă: curățarea reia contul în fiecare noapte')
o('C11', C, "      if (e instanceof Oprit) { oprite++; continue; }", "      if (e instanceof Oprit) { conturi++; continue; }", 'server',
  'contul oprit se numără ca fiind curățat')
o('C12', C, "        ? listeVersiuni.has((n[1] ?? '').replace(/\\.json$/, '')) || urcariValabile.has((n[1] ?? '').replace(/\\.json$/, ''))",
  "        ? urcariValabile.has((n[1] ?? '').replace(/\\.json$/, ''))", 'server', 'listele versiunilor păstrate se scot din Storage')

SETURI = {
    'server': ['functions/test/proiecte.curatare.emulator.test.ts'],
}
