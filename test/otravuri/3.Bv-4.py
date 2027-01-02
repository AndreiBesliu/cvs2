# Lista de otrăvuri a feliei 3.Bv-4 (recenzia lui 3.Bv-3; ADR 0155, „Completări”), 27.12.2026, aleasă de autor: salvarea fără
# bucata textului (cu plafonul de revizii), acordul de plecare luat înapoi la închiderea ferestrei și la un gest, proiectul
# nou anulat cu fereastra închisă, butoanele și întrebarea de la 3 s, bara de jos la Ctrl+S, din cont doar dalele hărților
# lipsă, gesturile pe care probele de dinainte nu le prindeau. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după
# commit (setul `e2e` cere `.tmp/pw.config.ts`, cu portul liber).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PL = 'src/app/proiectLocal.ts'
PR = 'src/app/Proiectele.tsx'
PB = 'src/app/proiecteBaza.ts'
RE = 'src/app/reincarca.ts'
CC = 'src/app/proiectContCalcul.ts'

o('L01', PL, "() => { if (d.rev > 2 ** 52) throw Error('rev'); return jsonCanonic(d); }", "(e: unknown) => Promise.reject(e)", 'e2e',
  'fără bucata textului, salvarea cade cu totul')
o('L02', PL, "if (d.rev > 2 ** 52) throw Error('rev'); ", '', 'e2e', 'fără bucată, se scrie o versiune pe care ușa n-o mai primește')
o('I01', PR, '    return () => { inchisa.current = true; plecare.current = false; };\n', '    return () => { inchisa.current = true; };\n', 'e2e',
  'fereastra închisă lasă acordul de plecare dat')
o('I02', PR, '        if (inchisa.current) return;\n        treciPeProiect(p.id);\n', '        treciPeProiect(p.id);\n', 'e2e',
  'proiectul nou te mută și după ce ai închis fereastra')
o('I03', PR, 'addEventListener(tip, () => { gest.abort(); plecare.current = false; },', 'addEventListener(tip, () => { gest.abort(); },', 'e2e',
  'un gest după „Deschide oricum” nu ia acordul înapoi')
o('G03', PR, '        treciPeProiect(p.id);\n        // O reîncărcare oprită de alt ascultător lasă butoanele folosibile (felia 3.Bv-4).\n        setOcupat(false);\n',
  '        treciPeProiect(p.id);\n', 'e2e', 'după o reîncărcare oprită, „Creează” lasă butoanele oprite')
o('Q05', PR, '      void asteaptaSalvarea().then(() => { if (!nesalvat()) setPleaca(null); }, () => undefined);\n', '', 'e2e',
  'întrebarea rămâne și după ce salvarea s-a terminat')
o('C04', PR, '          cip(r.cip);\n', '', 'e2e', 'bara de jos nu spune „Salvat în …” după Ctrl+S din fereastră')
o('P04', PB, "  for (const tip of ['pointerdown', 'keydown']) addEventListener(tip, laLocAcum,", "  for (const tip of ['pointerdown']) addEventListener(tip, laLocAcum,", 'e2e',
  'o tastă pe pagina rămasă nu pune adresa la loc')
o('P05', RE, "for (const tip of ['pointerdown', 'keydown']) {", "for (const tip of ['keydown']) {", 'r', 'un clic pe pagina rămasă nu ia acordul „Reîncarcă” înapoi')
o('D03', CC, "return ale.length === 0 ? prime : [...prime, ...await adu(randuriDeAdus(randuri, ale.join()))];", 'return prime;', 'c',
  'o hartă lipsă vine fără dalele ei')
o('D04', CC, "return randuri.filter((r) => cerute.has(r.amprenta));", "return randuri.filter((r) => cerute.has(r.amprenta) || r.fel === 'dala');", 'c',
  'vin și dalele hărților din browser')

SETURI = {
    'c': ['test/unit/proiecte.cont.test.ts'],
    'r': ['test/unit/reincarca.test.ts'],
}
E2E = ['test/e2e/salvare.spec.ts', 'test/e2e/proiecte.legat.spec.ts', '-g', 'salvare\\.spec|3\\.Bv-4']
