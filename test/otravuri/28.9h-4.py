# Lista de otrăvuri a feliei 28.9↑h-4 (audit M7, M8, M10): miile fără separator, același diametru pe fișă, greșeala
# laserului fără majuscule. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


D = 'src/ui/DialogExport.tsx'
SETURI = {}
E2E = ['test/e2e/export.numere.spec.ts', 'test/e2e/exportFrezeNota.spec.ts']

o('N01', D, "{ maximumFractionDigits: 0, useGrouping: false });\n  const zec", "{ maximumFractionDigits: 0 });\n  const zec", 'e2e',
  'miile grupate în Rezultat (setările mașinii, lungimea tăiată)')
o('N02', D, "const fmtFreza = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 3, useGrouping: false });",
  "const fmtFreza = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 3 });", 'e2e',
  'miile grupate în nota bibliotecii')
o('N03', 'src/i18n/export.ro.ts', 'axul la 18000 rot/min', 'axul la 18 000 rot/min', 'e2e', 'nota regimului cu miile despărțite')
o('N04', 'src/ui/FisaLucruTipar.tsx', '{ maximumFractionDigits: 3, useGrouping: false });', '{ maximumFractionDigits: 2, useGrouping: false });', 'e2e',
  'tabelul frezelor de pe fișă cu două zecimale')
o('N05', D, "freza: `T${sau(p.numarScula)} Ø${diametru(p.diametruScula)}`", "freza: `T${sau(p.numarScula)} Ø${sau(p.diametruScula)}`", 'e2e',
  'diametrul de pe fișă cum l-a tastat omul')
o('N06', 'src/app/stil.css', ".dx-laser th .eroare {\n  letter-spacing: 0;\n  text-transform: none;\n}", ".dx-laser th .eroare {\n  letter-spacing: 0;\n}", 'e2e',
  'greșeala stratului cu majuscule')

# Recenzia lui 28.9↑h: M7 întreg (laturile, simularea), numele foii și avertismentele deja traduse.
SETURI['numere'] = ['test/unit/export.numere.test.ts']
o('N07', 'src/ui/exportRand.ts', "minimumFractionDigits: 3, maximumFractionDigits: 3, useGrouping: false });\n  return LATURI_FOAIE",
  "minimumFractionDigits: 3, maximumFractionDigits: 3 });\n  return LATURI_FOAIE", 'numere', 'laturile ieșirii cu miile grupate')
o('N08', 'src/ui/exportRand.ts', "maximumFractionDigits: zecimale, useGrouping: false });", "maximumFractionDigits: zecimale });", 'numere',
  'numerele simulării cu miile grupate')
o('N09', 'src/ui/motivCalcul.ts', "  const rest = motiv.slice(prefix.length);", "  const rest = motiv;", 'numere', 'numele foii primește virgula')
o('N10', D, "stare.foi?.foi.flatMap((f) => [f.nume, ...f.identice]) ?? []", "[]", 'e2e', 'fereastra nu spune numele foilor')
o('N11', 'src/ui/motivCalcul.ts', "romana && !traduse.includes(avertisment), foi);", "romana, foi);", 'numere', 'avertismentele traduse trec iar prin virgulă')
