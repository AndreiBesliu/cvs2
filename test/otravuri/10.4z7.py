# Lista de otrăvuri a feliei 10.4↑z-7 (ADR 0332, completarea din 14.12: literele românești exacte în PDF și EPS), alese de
# autor: tabelul lui Helvetica și codarea scriitorilor (prinse de unitare), apoi oracolul Python (setul „oracol”: corpusul
# scris din nou, EPS-ul prin Ghostscript și `export2d_note.py`, prin `test/otravuri/oracol-note.ts`).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


HV = 'src/io/helvetica.ts'
PD = 'src/io/pdfExport.ts'
EP = 'src/io/epsExport.ts'

# Tabelul lui Helvetica.
o('R01', HV, "  'ă': [0x80, 556, 'abreve'],", "  'ă': [0x80, 500, 'abreve'],", 'unit', 'lățimea lui ă greșită')
o('R02', HV, "const CU_SEDILA: Readonly<Record<string, string>> = { 'ş': 'ș', 'Ş': 'Ș', 'ţ': 'ț', 'Ţ': 'Ț' };",
  "const CU_SEDILA: Readonly<Record<string, string>> = {};", 'unit', 'sedila nu se scrie ca virgulă: ş devine „?”')
o('R03', HV, "export const cuRomanesti = (coduri: readonly number[]): boolean => coduri.some((k) => k >= 0x80 && k <= 0x85);",
  "export const cuRomanesti = (coduri: readonly number[]): boolean => coduri.some((k) => k > 0x80 && k <= 0x85);", 'unit',
  'un text doar cu ă nu cere codarea')
# Codarea scriitorilor.
o('R04', PD, "/Encoding ${romane ? CODARE_ROMANA : '/WinAnsiEncoding'} >>", "/Encoding /WinAnsiEncoding >>", 'unit', 'PDF-ul fără /Differences')
o('R05', PD, "/Differences [${ROMANESTI[0]![0]} ", "/Differences [${ROMANESTI[0]![0] + 1} ", 'unit', 'glifele puse cu un cod mai sus')
o('R06', PD, "  const romane = v.entitati.some((e) => e.fel === 'text' && cuRomanesti(inHelvetica(e.text).coduri));\n",
  "  const romane = cuText;\n", 'unit', 'codarea și fără litere românești: alți octeți pentru toate cotele cu text')
o('R07', EP, "  if (!romane) return PROLOG_TEXT;", "  if (romane) return PROLOG_TEXT;", 'unit', 'EPS-ul fără vectorul de codare când trebuie')
o('R08', EP, "  const puse = ROMANESTI.map(([k, g]) => `dup ${k} /${g} put`).join(' ');",
  "  const puse = ROMANESTI.map(([k, g]) => `dup ${k + 1} /${g} put`).join(' ');", 'unit', 'EPS-ul cu glifele pe alte coduri')
# Oracolul Python, pe corpusul scris din nou.
o('O01', HV, "  'Ș': [0x83, 667, 'Scommaaccent'], 'ț': [0x84, 278, 'tcommaaccent'], 'Ț': [0x85, 611, 'Tcommaaccent'],",
  "  'Ș': [0x83, 667, 'Scommaaccent'], 'ț': [0x84, 278, 'tcommaaccent'], 'Ț': [0x85, 611, 'Tcommaaccent'], 'ș': [0x82, 556, 'scommaaccent'],",
  'oracol', 'lățimea lui ș greșită: nota mutată în PDF')
o('O02', EP, "  return PROLOG_TEXT.map((l) => (l === '/Encoding ISOLatin1Encoding def' ? `/Encoding ISOLatin1Encoding 256 array copy ${puse} def` : l));",
  "  return PROLOG_TEXT.map((l) => (l === '/Encoding ISOLatin1Encoding def' ? `/Encoding ISOLatin1Encoding 256 array copy def` : l));", 'oracol',
  'EPS-ul: vectorul copiat, dar fără glife (unitarele nu-l văd; Ghostscript scrie altceva)')

SETURI = {
    'unit': ['test/unit/export.vectori.note.test.ts', 'test/unit/cote.export.test.ts'],
    'oracol': ['test/otravuri/oracol-note.ts'],
}
