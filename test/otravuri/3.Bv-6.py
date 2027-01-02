# Lista de otrăvuri a feliei 3.Bv-6 (recenzia lui 3.Bv-5; ADR 0155, „Completări”), 02.01.2027, aleasă de autor: întrebarea
# veche de plecare nu mai pornește după altă cerere sau „Renunță”, iar revizia 2⁵² se mai scrie. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), după commit (setul `e2e` cere `.tmp/pw.config.ts`, cu portul liber).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PL = 'src/app/proiectLocal.ts'
PR = 'src/app/Proiectele.tsx'

o('N04', PL, '        if (d.rev > 2 ** 52) {\n', '        if (d.rev >= 2 ** 52) {\n', 'e2e', 'revizia 2⁵², cea mai mare primită de ușă, nu se mai scrie')
o('Q02', PR, '    scoateIntrebarea();\n    setOcupat(true);\n', '    setOcupat(true);\n', 'e2e', 'o cerere nouă lasă întrebarea veche să plece')
o('Q03', PR, '{ intrebareVie.current = null; setPleaca(null); };', '{ setPleaca(null); };', 'e2e', '„Renunță” nu mai oprește plecarea de după salvare')

E2E = ['test/e2e/salvare.spec.ts', '-g', '3\\.Bv-[456]']
SETURI = {}
