# Lista de otrăvuri a feliei 18.1↑h-16 (senderul pe octeți, ADR 0324), 12.12.2026, alese de autor: încărcarea pe octeți
# (capătul, ordinea refuzurilor, octetul peste 0x7F, `\r`, lungimea, `m` mic, linia până la WCS, barierele, începuturile),
# citirea unei linii (textul, costul), grupul barierelor, fluxul (costul, bariera, capătul) și emulatorul fără jurnal. Fiecare
# trebuie prinsă de `sender.octeti.test.ts` (încărcarea de dinainte, ca martor), `sender.program.test.ts`,
# `sender.flux.test.ts`, `sender.milioane.test.ts` (1 M de linii) sau probele emulatorului. Plus un martor, care trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PR = 'src/machine/program.ts'
FL = 'src/machine/flux.ts'
EM = 'src/machine/emulator.ts'

o('S00', PR, "export const LUNGIME_MAXIMA_LINIE = 70;", "export const LUNGIME_MAXIMA_LINIE = 70; // martor", 'sender', 'martorul (trebuie să scape)')
o('S01', PR, "  if (octeti[octeti.length - 1] !== 10) return { ok: false, cod: 'fara-final', linie: numar };",
  "  if (octeti[octeti.length - 1] !== 10) return { ok: false, cod: 'fara-final', linie: numar + 1 };", 'sender',
  'linia refuzului „fără capăt”, alta')
o('S02', PR, "      if (o > 0x7f) inalt = true;", "      if (o > 0x80) inalt = true;", 'sender', 'octetul 0x80 trece')
o('S03', PR, "    if (inalt) return { ok: false, cod: 'non-ascii', linie: i };\n    if (cr) return { ok: false, cod: 'cr', linie: i };",
  "    if (cr) return { ok: false, cod: 'cr', linie: i };\n    if (inalt) return { ok: false, cod: 'non-ascii', linie: i };", 'sender',
  '`\\r` judecat înaintea octetului peste 0x7F, pe aceeași linie')
o('S04', PR, "      else if (o === 13) cr = true;", "      else if (o === 12) cr = true;", 'sender', '`\\r` nu mai e văzut')
o('S05', PR, "      else if (o === 77 || o === 109) m = true;", "      else if (o === 77) m = true;", 'sender',
  'un `m6` mic, după WCS, nu mai devine text (bariera și M6 străin pierdute)')
o('S06', PR, "    if (m || wcs === null) {", "    if (m) {", 'sender', 'liniile de dinaintea WCS-ului fără `M` nu mai sunt citite')
# S07, mutată în 3.Bn-4: din 3.Bn, rândul e într-un bloc (cu oprirea axului la M6).
o('S07', PR, "        bariere.set(i, br);", "", 'sender', 'barierele nu se țin')
o('S08', PR, "    if (b - a > LUNGIME_MAXIMA_LINIE) return { ok: false, cod: 'linie-lunga', linie: i };",
  "    if (b - a >= LUNGIME_MAXIMA_LINIE) return { ok: false, cod: 'linie-lunga', linie: i };", 'sender',
  'o linie de exact 70 de octeți refuzată')
o('S09', PR, "  inceputuri[numar] = a;", "", 'sender', 'capătul ultimei linii lipsește (textul și costul ei)')
o('S10', PR, "Math.min(b, k + 4096)", "Math.min(b - 1, k + 4096)", 'sender', 'textul liniei pierde ultimul caracter')
o('S11', PR, "  return (p.inceputuri[i + 1] ?? 0) - (p.inceputuri[i] ?? 0);", "  return (p.inceputuri[i + 1] ?? 0) - (p.inceputuri[i] ?? 0) - 1;",
  'sender', 'costul liniei fără `\\n`')
o('S12', PR, "    if (b) { ultima = k; if (b.includes('M6')) m6 = true; continue; }", "    if (b) { ultima = k; continue; }", 'sender',
  'grupul barierelor nu mai vede schimbarea sculei')
o('S13', FL, "      if (s.suma + costLinie(p, s.urm) > s.capacitate) break;", "      if (s.suma + costLinie(p, s.urm) - 1 > s.capacitate) break;",
  'sender', 'fluxul umple bufferul cu un octet peste')
o('S14', FL, "      if (barieraLinie(p, s.urm)) {", "      if (barieraLinie(p, s.urm + 1)) {", 'sender', 'bariera citită pe linia următoare')
o('S15', FL, "    if (s.faza === 'trimite' && s.urm >= n) s.faza = 'terminare';", "    if (s.faza === 'trimite' && s.urm > n) s.faza = 'terminare';",
  'sender', 'programul nu mai trece în terminare')
o('S16', EM, "    this.cuJurnal = opt.jurnal ?? true;", "    this.cuJurnal = opt.jurnal ?? false;", 'emulator',
  'jurnalul oprit implicit (transcrierile probelor, goale)')
o('S17', EM, "    this.cuJurnal = opt.jurnal ?? true;", "    this.cuJurnal = true;", 'sender', 'jurnalul ținut și cerut fără el')
o('S18', 'test/unit/sender.milioane.test.ts', "  if (env['CI'] === 'true' && !env['FELIA']) return 'lipseste';", "", 'sender',
  'în CI, fără variabilă, probele mari ar fi sărite în gol')

SETURI = {
    'sender': ['test/unit/sender.octeti.test.ts', 'test/unit/sender.program.test.ts', 'test/unit/sender.flux.test.ts',
               'test/unit/sender.milioane.test.ts'],
    'emulator': ['test/unit/emulator.grbl.test.ts', 'test/unit/emulator.flux.test.ts', 'test/unit/sender.flux.test.ts'],
}
