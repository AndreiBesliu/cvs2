# Lista de otrăvuri a feliei 3.Bv-2 (recenzia lui 3.Bv; ADR 0155, „Completări”), 26.12.2026, aleasă de autor: textele ținute
# doar pentru ultima salvare, plafonul rev la scriere, curățarea care se oprește când nu poate citi, „Reîncarcă” cu salvarea
# blocată, acordul de plecare luat înapoi (cu adresa și proiectul filei), proiectul nou abia după întrebare, lipsa aleasă
# ținută pe legătură, regula numerelor nefinite în oracol. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit
# (setul `e2e` cere `.tmp/pw.config.ts`, cu portul liber). „Salvează în cont” cu resurse din cont e probată doar pe emulatoare
# (`proiecte.emulator.spec.ts`), deci fără otravă aici.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PL = 'src/app/proiectLocal.ts'
CU = 'src/app/curatareResurse.ts'
RE = 'src/app/reincarca.ts'
PR = 'src/app/Proiectele.tsx'
PB = 'src/app/proiecteBaza.ts'
LG = 'src/app/proiectLegat.ts'
OR = 'test/oracles/document.ts'

o('M01', PL, '  texte = new Map();\n', '', 't', 'textele se adună de la o salvare la alta: cresc cu istoricul de anulare')
o('R01', PL, "  if (doc.rev > 2 ** 52) throw Error('rev');\n", '', 't', 'depozitul scrie o versiune pe care ușa n-o mai primește')
o('F01', CU, '    cadere(e);\n    return;\n', '    throw e;\n', 'f', 'eroarea de mediu iese din curățare și ajunge la raportor')
o('F02', CU, '    cadere(e);\n    return;\n', '    cadere(e);\n', 'f', 'cu versiunile necitite, curățarea șterge mai departe')
o('P01', RE, '  if (inCurs) return;\n', '', 'e2e', 'fiecare clic pe „Reîncarcă” pune la coadă încă o întrebare')
o('P02', RE, 'Promise.race([salvare, new Promise((gata) => { setTimeout(gata, ASTEPTARE_MS); })])', 'Promise.resolve(salvare)', 'e2e',
  'cu salvarea blocată, „Reîncarcă” nu mai răspunde')
o('A01', PR, '                setTimeout(() => { plecare.current = false; }, 1000);\n', '', 'e2e',
  'reîncărcarea oprită de altcineva: acordul rămâne, iar fila se închide apoi fără întrebare')
o('A02', PB, '    history.replaceState(history.state, \'\', `${location.pathname}${location.search}${inainte}`);\n', '', 'e2e',
  'fila rămâne pe proiectul vechi cu adresa celui nou')
o('A03', PB, '    for (const p of laLoc) p();\n', '', 'e2e', 'proiectul ținut al filei rămâne cel nou după o reîncărcare oprită')
o('N01', PR, '    cerePlecarea(() => {\n      setOcupat(true);\n', '    void adaugaProiect(nume, prefix, Date.now());\n    cerePlecarea(() => {\n      setOcupat(true);\n', 'e2e',
  'proiectul se face înaintea întrebării: la „Renunță” rămâne unul gol')
o('K01', LG, ' && stiuta !== l.lipsaStiuta) return', ') return', 'e2e', 'lipsa aleasă se întreabă din nou la fiecare Ctrl+S')
o('K02', LG, 'marime: dupa.size }, lipsaStiuta));', 'marime: dupa.size }));', 'e2e', 'legătura nu ține lipsa aleasă')
o('O01', OR, "rez.length === 0 && areNefinitO(doc) ? ['[finit] un număr nefinit în document'] : rez);", "rez);", 'o',
  'oracolul nu mai judecă numerele nefinite pe v1 și v3–v10')

SETURI = {
    't': ['test/unit/proiect.text.test.ts'],
    'f': ['test/unit/curatare.resurse.test.ts'],
    'o': ['test/unit/usa.nefinite.test.ts'],
}
E2E = ['test/e2e/salvare.spec.ts', 'test/e2e/proiecte.legat.spec.ts', 'test/e2e/pwa.spec.ts', '-g', 'salvare\\.spec|3\\.Bv']
