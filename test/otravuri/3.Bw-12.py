# Lista de otrăvuri a feliei 3.Bw-12 (ADR 0371, precizările; recenzia lui 3.Bw-11), 27.12.2026, aleasă de autor: urcarea
# proaspătă la plafon (clipa ultimei scrieri), bugetul `incheie` înaintea loturilor și a versiunii, Diagnoza la un job căzut și
# pe mai multe nopți, refuzul peste plafonul părților, marcajul de curățare stricat, termenul clientului la trimitere și marginea
# marcajului față de termenul funcției. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# Seturile `server` și `curatare` în `firebase emulators:exec --only auth,firestore,storage`; `ui` fără.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'functions/src/proiecte/actiuni.ts'
C = 'functions/src/proiecte/curatare.ts'
CE = 'src/cloud/contEditor.ts'

o('Z01', A, "return incheiata || acum - intreg(d.get('scrisLa')) < SCRIERE_MAX_MS ? 2 : 1;", "return incheiata ? 2 : 1;", 'server',
  'urcarea care tocmai a scris e socotită inactivă')
o('Z02', A, "scrisLa: clipa, ", "", 'server', 'trimiterea nu ține clipa ultimei scrieri')
o('Z03', A, "acum - intreg(d.get('scrisLa')) < SCRIERE_MAX_MS", "acum - intreg(d.get('scrisLa')) < Infinity", 'server',
  'o scriere veche ține urcarea proaspătă')
o('Z04', A, "    inTermen();\n    await db.runTransaction(async (tx) => {\n      // O urcare", "    await db.runTransaction(async (tx) => {\n      // O urcare", 'server',
  'bugetul nu se judecă înaintea loturilor de fișiere')
o('Z05', A, "  inTermen();\n  return db.runTransaction", "  return db.runTransaction", 'server', 'bugetul nu se judecă înaintea versiunii')
o('Z06', 'src/admin/diagnoza/verificari.ts', "if (r.motiv === 'bine' && typeof faraLista", "if (typeof faraLista", 'ui',
  'un job căzut cu liste lipsă arată doar atenție')
o('Z07', A, "d?.actiune === 'trimite' && Array.isArray", "d?.actiune === 'nimic' && Array.isArray", 'server', 'peste plafonul părților, refuzul n-are cod')
o('Z08', 'src/app/refuzProiecte.ts', "'prea-multe-parti': 'proiecte.cont.refuz.parti',", "'prea-multe-parti': 'proiecte.cont.refuz.necunoscut',", 'ui',
  'codul nou primește textul general')
o('Z09', A, "typeof d === 'number' && Number.isFinite(d) && d >= 0", "typeof d === 'number'", 'server', 'un marcaj stricat rămâne stricat')
o('Z10', C, "    if (faraLista || rest.length > 0", "    if (rest.length > 0", 'curatare', 'atenția din Diagnoză ține o singură noapte')
o('Z11', CE, "cerere.actiune === 'incheie' || cerere.actiune === 'trimite'", "cerere.actiune === 'incheie'", 'ui',
  'clientul renunță la trimitere înaintea serverului')
o('Z12', A, "export const SCRIERE_MAX_MS = 10 * 60 * 1000;", "export const SCRIERE_MAX_MS = 5 * 60 * 1000;", 'server',
  'marginea marcajului e sub de două ori termenul funcției')

SETURI = {
    'server': ['functions/test/proiecte.emulator.test.ts'],
    'curatare': ['functions/test/proiecte.curatare.emulator.test.ts'],
    'ui': ['test/unit/proiecte.precizari.test.ts', 'test/unit/refuzServer.test.ts'],
}
E2E = []
GREP = {}
