# Lista de otrăvuri a feliei 3.Bw-14 (recenzia lui 3.Bw-13), 02.01.2027: cele patru scăpări ale recenzentului (A–D). Se
# rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. Seturile `server` și `curatare` în
# `firebase emulators:exec --only auth,firestore,storage`; `ui` fără.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'functions/src/proiecte/actiuni.ts'
C = 'functions/src/proiecte/curatare.ts'
R = 'src/app/refuzProiecte.ts'

o('A01', R, "  const d = (e as { details?: unknown }).details as",
  "  if (cod === 'functions/deadline-exceeded') return { cheie: 'proiecte.cont.refuz.lent' };\n  const d = (e as { details?: unknown }).details as", 'ui',
  'termenul se spune înaintea codului din detalii')
o('B01', A, "some((t) => acum - intreg(t) < fereastra);", "some((t) => acum - intreg(t) < SCRIERE_MAX_MS);", 'server',
  'marcajele în drum nu ascultă de fereastra plafonului')
o('C01', A, "acum - ms(d.get('incheiereLa')) >= fereastra", "acum - ms(d.get('incheiereLa')) >= SCRIERE_MAX_MS", 'server',
  'încheierea moartă nu ascultă de fereastra plafonului')
o('D01', C, "  for (const m of marcaje.docs) {\n    // Lista lipsă se numără și într-o noapte oprită de o urcare (Diagnoza o arată în fiecare noapte).\n    const vazut = { faraLista: false };\n",
  "  const vazut = { faraLista: false };\n  for (const m of marcaje.docs) {\n", 'curatare',
  'lista lipsă a unui cont rămâne și la cele de după')

SETURI = {
    'server': ['functions/test/proiecte.emulator.test.ts'],
    'curatare': ['functions/test/proiecte.curatare.emulator.test.ts'],
    'ui': ['test/unit/refuzServer.test.ts'],
}
E2E = []
GREP = {}
