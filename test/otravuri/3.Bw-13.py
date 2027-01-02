# Lista de otrăvuri a feliei 3.Bw-13 (ADR 0156, 0371; recenzia lui 3.Bw-12), 27.12.2026: fereastra de 10 minute la plafon și
# reîmprospătarea între loturi (R01, R02 ale recenziei), noaptea oprită, textul pentru 504 și plafonul de părți. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. Seturile `server` și `curatare` în
# `firebase emulators:exec --only auth,firestore,storage`; `ui` fără.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'functions/src/proiecte/actiuni.ts'
C = 'functions/src/proiecte/curatare.ts'
FR = "acum - intreg(d.get('scrisLa')) < fereastra"

o('R01', A, FR, "acum - intreg(d.get('scrisLa')) < 60_000", 'server', 'fereastra de un minut: o urcare lentă pare inactivă')
o('R02', A, "tx.update(ref, { trimis: trimis + octeti, scrisLa: clipa, ",
  "tx.update(ref, { trimis: trimis + octeti, ...(u.get('scrisLa') === undefined ? { scrisLa: clipa } : {}), ", 'server',
  'clipa ultimei scrieri ține de prima trimitere')
o('R03', A, "const fereastra = l.scriereMaxMs ?? SCRIERE_MAX_MS;", "const fereastra = SCRIERE_MAX_MS;", 'server',
  'plafonul nu ascultă de fereastra încheierii')
o('R04', C, "    } finally {\n      if (vazut.faraLista) faraLista++;\n    }\n", "    }\n    if (vazut.faraLista && eroare === null) faraLista++;\n", 'curatare',
  'noaptea oprită ascunde lista lipsă')
o('R05', 'src/app/refuzProiecte.ts', "return { cheie: 'proiecte.cont.refuz.lent' };", "return { cheie: 'proiecte.cont.refuz.retea' };", 'ui',
  '504-ul e arătat ca lipsă de internet')
o('R06', 'shared/proiecteCont.ts', "parti.length <= PARTI_TRIMISE_MAX", "parti.length < PARTI_TRIMISE_MAX", 'server',
  'exact 5 000 de părți sunt refuzate')

SETURI = {
    'server': ['functions/test/proiecte.emulator.test.ts'],
    'curatare': ['functions/test/proiecte.curatare.emulator.test.ts'],
    'ui': ['test/unit/refuzServer.test.ts'],
}
E2E = []
GREP = {}
