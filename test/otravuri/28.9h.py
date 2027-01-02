# Lista de otrăvuri a feliei 28.9↑h (audit R4 și M4): timpul pe posturile atelierelor, citit cu dialectul postului.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


T = 'src/sim/timp.ts'
R = 'src/jobs/rezumat.ts'
SETURI = {'dialect': ['test/unit/timp.dialecte.test.ts']}

o('H01', T, "    if (c === ';' || c === panaLaCapat) break;", "    if (c === ';') break;", 'dialect',
  'apostroful NcStudio nu mai e comentariu')
o('H02', T, "    if (ignorate.has(text.trim()) || (blocuri === 0 && pornire.has(text.trim()))) continue;",
  "    if (blocuri === 0 && pornire.has(text.trim())) continue;", 'dialect', '`%` și numărul de program nu se mai sar')
o('H03', T, "    if (ignorate.has(text.trim()) || (blocuri === 0 && pornire.has(text.trim()))) continue;",
  "    if (ignorate.has(text.trim())) continue;", 'dialect', 'M6 de la pornirea Syntec se numără ca oprire')
o('H04', T, "    if (v.P !== undefined && dialect.pauzaMs) v.P /= 1000;\n", "", 'dialect', 'G4 P3000 citit ca 3000 s')
o('H05', T, "            gInch = valoare === 70;", "            gInch = valoare === 71;", 'dialect', 'G71 citit ca inch')
o('H06', T, "      if (ax === 'oprit' && dialect.intarziereAx) {", "      if (dialect.intarziereAx) {", 'dialect',
  'întârzierea controlerului pusă și la oprirea axului')
o('H07', R, "    intarziereAx: k.asteptareAxControler ?? 0,", "    intarziereAx: 0,", 'dialect', 'RichAuto fără cele 3 s')
o('H08', R, "    pauzaMs: k.pauza?.unitate === 'ms',", "    pauzaMs: false,", 'dialect', 'pauza în ms citită în secunde')
o('H09', 'src/jobs/calculCam.ts',
  "      ? unesteRezumate(e.fisiere.map((f) => rezumatJob(f, f.scula ? [f.scula] : sculeProgram(program), p.setariMasina, coduriBanca(program), contract)))\n      : rezumatJob(e.exportat, sculeProgram(program), p.setariMasina, coduriBanca(program), contract),",
  "      ? unesteRezumate(e.fisiere.map((f) => rezumatJob(f, f.scula ? [f.scula] : sculeProgram(program), p.setariMasina, coduriBanca(program))))\n      : rezumatJob(e.exportat, sculeProgram(program), p.setariMasina, coduriBanca(program)),", 'dialect',
  'rezumatul foii citit iar ca GRBL')
o('H10', R, "    pornire: prima ? k.scula.pornire.map((l) => l.replaceAll('{n}', String(prima.numar))) : [],", "    pornire: [],", 'dialect',
  'pornirea Syntec nu mai e scutită')

# Recenzia lui 28.9↑h: rezumatul dopului pe dialectul postului și întoarcerea la scula de la pornire.
SETURI['dop'] = ['test/unit/timp.dialecte.test.ts']
o('H11', 'src/jobs/calculCam.ts', ": rezumatJob(ed.exportat, sculeProgram(d.program), p.setariMasina, [], contract);",
  ": rezumatJob(ed.exportat, sculeProgram(d.program), p.setariMasina, []);", 'dop', 'rezumatul dopului citit ca GRBL')
o('H12', 'src/sim/timp.ts', '(blocuri === 0 && pornire.has(text.trim()))', 'pornire.has(text.trim())', 'dop', 'întoarcerea la scula de la pornire nu mai oprește')

