# Lista de otrăvuri a feliei 28.9↑f-5 (recenziile lui 28.9↑f-4, 51108828504 și 51108835147), aleasă de autor: separatorul de
# la capătul antetului care lărgește iar rândul (cu virgula ca separator), regula lungimii oprită, virgula zecimală necitită
# între ghilimele, mesajul cu sfatul vechi despre antet. Prinse de proba pe proprietate (`frezeFisier.proprietate.test.ts`)
# și de fișierele din browser (antetul cu virgula adăugată, numerele între ghilimele).
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CSV = 'src/io/frezeFisier.ts'
FRO = 'src/i18n/freze.ro.ts'

o('U01', CSV, "  if (sep === ',' && r.length > cuNume) return true;", "  if (sep === ',' && r.length > antet.length) return true;", 'unit',
  'separatorul de la capătul antetului lărgește iar rândul: `…,98,4250,` intră cu plonjarea 4250 sub un antet cu virgula la capăt')
o('U02', CSV, "  while (n > 0 && antet[n - 1]!.trim() === '') n--;\n", "", 'unit',
  'coloanele fără nume de la capătul antetului se numără ca bune (aceeași scăpare, din `coloaneCuNume`)')
o('U03', CSV, "  if (sep === ',' && r.length > cuNume) return true;", "  if (sep === ';' && r.length > cuNume) return true;", 'unit',
  'cu virgula ca separator, regula lungimii nu se mai aplică: rândul rupt intră deplasat')
o('U04', CSV, "  const t = c.replace(',', '.');", "  const t = c;", 'unit',
  'numărul dintre ghilimele, „"98,4250"”, nu se citește: rândul urmând sfatul se sare fără motiv numărat')

o('E01', CSV, "  while (n > 0 && antet[n - 1]!.trim() === '') n--;\n", "", 'e2e',
  'cu virgula adăugată doar la antet, I și J intră deplasate (avansul 98 cu plonjarea 4250, avansul 1 cu plonjarea 500)')
o('E02', CSV, "  const t = c.replace(',', '.');", "  const t = c;", 'e2e',
  'importul cu numerele între ghilimele nu primește frezele')
o('E03', FRO, "    one: 'Una dintre ele are mai multe celule decât coloanele cu nume ale antetului sau o valoare sub o coloană fără nume: de obicei un număr cu virgulă într-un CSV cu virgule, rupt în două. Scrie numerele cu punct sau pune-le între ghilimele.',",
  "    one: 'Una dintre ele are mai multe celule decât antetul sau o valoare sub o coloană fără nume: de obicei un număr cu virgulă într-un CSV cu virgule, rupt în două. Scrie numerele cu punct sau pune-le între ghilimele; dacă rândurile se termină cu virgulă, pune una și la capătul antetului.',", 'e2e',
  'mesajul dă iar sfatul despre virgula de la capătul antetului, care, urmat, lasă rândul rupt să intre')

SETURI = {'unit': ['test/unit/frezeFisier.proprietate.test.ts', 'test/unit/export.turatiePunct.test.ts', 'test/unit/frezeFisier.test.ts']}
E2E = ['test/e2e/export.turatie.spec.ts']
