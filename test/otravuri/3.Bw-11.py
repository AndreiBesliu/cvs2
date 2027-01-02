# Lista de otrăvuri a feliei 3.Bw-11 (ADR 0371, precizările; recenzia lui 3.Bw-8…10), 26.12.2026, aleasă de autor: bugetele
# `trimite` și `incheie` pe ceasul lor, ordinea scoaterii la plafon, marcajul curățării (fără `dupa`, cererile venite în
# timpul ei), pasul 1 cu buget, lista lipsă în Diagnoză, numărul părților, și gărzile scrise de recenzie.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. Seturile `server` și `curatare` în
# `firebase emulators:exec --only auth,firestore,storage --project demo-cncvs2`; `ui` fără.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
#
# Echivalentă, deci fără rând: `dupa: acum` din pasul 5 (`curatare.ts`, marcajul păstrat). Un cont ajunge la curățare doar cu
# `dupa` ≤ acum, iar `cereCuratare` nu-l urcă niciodată, deci fără scrierea aceasta `dupa` rămâne tot ≤ acum. La fel,
# `typeof d === 'number'` din `cereCuratare` înlocuit cu `intreg(d)`: un `dupa` lipsă ar ieși 0, pe care interogarea tot îl
# găsește; ce repară cazul e scrierea necondiționată (W05).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'functions/src/proiecte/actiuni.ts'
C = 'functions/src/proiecte/curatare.ts'

o('W01', A, "      if (Date.now() - pornit >= (l.bugetTrimiteMs ?? BUGET_TRIMITE_MS)) throw preaTarziu();\n", '', 'server', '`trimite` scrie și peste buget')
# W02 (scrierea primește cel mult timpul rămas) a ieșit cu 3.Bw-12: scrierea nu are termen (`timeout` nu ajunge la cerere).
o('W03', A, "const inTermen = (): void => { if", "const inTermen = (): void => { return; if", 'server', '`incheie` pune versiunea și peste buget')
o('W04', A, "return incheiata || acum - intreg(d.get('scrisLa')) < SCRIERE_MAX_MS ? 2 : 1;", "return 1;", 'server', 'o încheiere proaspătă pleacă înaintea celor inactive')
o('W05', A, "  return () => {\n    tx.set(r, { dupa: Math.min(dupa, vechi)", "  return () => {\n    if (dupa >= (m.exists ? intreg(d) : Number.POSITIVE_INFINITY) && scoase.length === 0) return;\n    tx.set(r, { dupa: Math.min(dupa, vechi)",
  'curatare', 'un marcaj fără `dupa` rămâne fără: contul nu se mai curăță niciodată')
o('W06', A, "cereri: FieldValue.increment(1), ", "", 'curatare', 'cererile venite în timpul curățării nu se numără')
o('W07', C, " || intreg(marcaj.get('cereri')) !== inst.cereri", "", 'curatare', 'pasul 5 rescrie marcajul peste o cerere nouă')
o('W08', C, "c.bugetScoaseMs ?? BUGET_SCOASE_MS", "BUGET_SCOASE_MS", 'curatare', 'pasul 1 n-ascultă de buget')
o('W09', C, "      if (r.faraLista) faraLista++;\n", '', 'curatare', 'conturile cu lista lipsă nu se numără')
o('W10', 'src/admin/diagnoza/verificari.ts', "if (r.motiv === 'bine' && typeof faraLista === 'number' && faraLista > 0) {", "if (false) {", 'ui',
  'Diagnoza nu arată lista lipsă')
o('W11', 'src/app/proiectContCalcul.ts', " || lot.length >= PARTI_CERUTE", "", 'ui', 'o cerere cu mii de părți mici')
o('W12', 'shared/proiecteCont.ts', " && parti.length <= PARTI_TRIMISE_MAX", "", 'ui', 'serverul primește oricâte părți')
# ── Gărzile pe care recenzia le-a găsit neprobate ─────────────────────────────────────────────────────────────────────
o('X01', A, " && !x.inDrum)", ")", 'server', 'o urcare cu o parte în drum iese din `scoase`')
o('X02', C, "    if ((await colUrcari(db, uid).doc(id).get()).exists) continue;\n", '', 'curatare', 'părțile unei urcări care există se șterg')
o('X03', C, "    await refCuratare(db, uid).set({ scoase: FieldValue.arrayUnion(...expirate.map((u) => u.id)) }, { merge: true });\n    for (const u of expirate) await u.ref.delete();\n",
  "    for (const u of expirate) await u.ref.delete();\n    await refCuratare(db, uid).set({ scoase: FieldValue.arrayUnion(...expirate.map((u) => u.id)) }, { merge: true });\n",
  'curatare', 'documentul pleacă înaintea intrării în `scoase`: o cădere între ele pierde urcarea')
o('X04', A, "set({ dupa: acum, scoase:", "set({ scoase:", 'curatare', 'partea întârziată intră în `scoase` fără `dupa` de azi')

SETURI = {
    'server': ['functions/test/proiecte.emulator.test.ts'],
    'curatare': ['functions/test/proiecte.curatare.emulator.test.ts'],
    'ui': ['test/unit/proiecte.precizari.test.ts'],
}
E2E = []
GREP = {}
