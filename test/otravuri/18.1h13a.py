# Lista de otrăvuri a feliei 18.1↑h-13a (consumatorii citesc blocurile de tăieri fără să desfacă programul, ADR 0324), 12.12.2026,
# alese de autor: parcurgerea pe rând (`miscariPeRand`: axele, avansul, ultima tăiere, verificarea, obiectul refolosit), cele
# două treceri ale simulării (numărătoarea, scrierea, grupurile reluate) și fiecare consumator trecut pe parcurgere (simularea,
# coliziunea, animația, traseul, ieșirea din foaie, tăișul). Fiecare trebuie prinsă de `ir.blocuri.test.ts` (consumatorii, pe
# blocuri față de programul desfăcut) sau de probele simulării (cele două treceri, care dau același rezultat pe amândouă). Plus
# un martor, care nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BL = 'src/ir/blocuri.ts'
PR = 'src/sim/program.ts'
CO = 'src/sim/coliziune.ts'
AN = 'src/sim/animatie.ts'
TD = 'src/app/traseuDesen.ts'
TA = 'src/app/traseuAlegere.ts'
IE = 'src/cam/iesire.ts'
RG = 'src/cam/regimFreza.ts'

o('P00', BL, "  const la = { X: 0, Y: 0, Z: 0 }, t = { tip: 'taiere' as const, la, avans: 0 };",
  "  const la = { X: 0, Y: 0, Z: 0 }, t = { tip: 'taiere' as const, la, avans: 0 }; // martor",
  'blocuri', 'martorul (trebuie să scape)')
o('P01', BL, "      la.X = puncte[3 * k]!; la.Y = puncte[3 * k + 1]!; la.Z = puncte[3 * k + 2]!;",
  "      la.X = puncte[3 * k + 1]!; la.Y = puncte[3 * k]!; la.Z = puncte[3 * k + 2]!;", 'blocuri',
  'parcurgerea: X și Y schimbate')
o('P02', BL, "      t.avans = avansuri[k]!;",
  "      t.avans = avansuri[0]!;", 'blocuri', 'parcurgerea: avansul primei tăieri pe tot blocul')
o('P03', BL, "    for (let k = 0; k < avansuri.length; k++) {\n      la.X",
  "    for (let k = 0; k < avansuri.length - 1; k++) {\n      la.X", 'blocuri', 'parcurgerea pierde ultima tăiere a blocului')
o('P04', BL, "    if (m.tip !== 'taieri') { yield m; continue; }\n    verificaBloc(m);\n    const { puncte",
  "    if (m.tip !== 'taieri') { yield m; continue; }\n    const { puncte", 'blocuri',
  'parcurgerea nu mai verifică blocul (un bloc stricat trece)')
o('P05', BL, "      t.avans = avansuri[k]!;\n      yield t;",
  "      t.avans = avansuri[k]!;\n      yield { tip: 'taiere' as const, la: { ...la }, avans: t.avans };", 'blocuri',
  'parcurgerea face câte un obiect pe tăiere (milioane de obiecte, nu unul refolosit)')
o('P06', BL, "    if (m.tip !== 'taieri') { yield m; continue; }",
  "    if (m.tip !== 'taieri' || m.avansuri.length === 1) { yield m; continue; }", 'blocuri',
  'parcurgerea dă blocul de o tăiere nedesfăcut')
o('P07', PR, "    if (v) { v[o] = a; v[o + 1] = b; v[o + 2] = c; v[o + 3] = d; v[o + 4] = e; v[o + 5] = f; v[o + 6] = g; v[o + 7] = h; v[o + 8] = i; v[o + 9] = j; }",
  "    if (v) { v[o] = a; v[o + 1] = b; v[o + 2] = c; v[o + 3] = d; v[o + 4] = e; v[o + 5] = f; v[o + 6] = g; v[o + 7] = h; v[o + 8] = i; v[o + 9] = i; }",
  'sim', 'mutarea: raza arcului pierdută (al zecelea număr)')
o('P08', PR, "    this.n = o + STRIDE;",
  "    if (v) this.n = o + STRIDE;", 'sim', 'prima trecere nu numără (tablourile ies goale)')
o('P09', PR, "  for (const g of numarate.grupuri) { g.out.date = new Float64Array(g.out.n); g.out.n = 0; }",
  "  for (const g of numarate.grupuri) { g.out.date = new Float64Array(g.out.n); }", 'sim',
  'a doua trecere nu pornește de la capăt (scrie după numărătoare, în afara tabloului)')
o('P10', PR, "    const o = reluate ? reluate[k] : new Mutari();",
  "    const o = reluate ? reluate[0] : new Mutari();", 'sim',
  'a doua trecere scrie toate grupurile în primul (după o schimbare de sculă sau la bancă)')
o('P11', PR, "    const o = reluate ? reluate[k] : new Mutari();",
  "    const o = new Mutari();", 'sim', 'a doua trecere nu ia grupurile primei (mutările ies goale)')
o('P12', PR, "  const apoi = rest.map((g) => ({ scula: g.scula, mutari: tablou(g.out) }));",
  "  const apoi = rest.map((g, i) => ({ scula: g.scula, mutari: tablou((rest[i - 1] ?? g).out) }));", 'sim',
  'mutările grupurilor de după, decalate cu unul')
o('P13', PR, "  let q = -1;", "  let q = 0;", 'sim',
  'simularea: indicele refuzului decalat (nu mai e cel din programul desfăcut)')
o('P14', CO, "    for (const mi of miscariPeRand(p.miscari)) {\n      if (mi.tip === 'schimba-scula') { u = unealta(mi.scula); continue; }",
  "    for (const mi of p.miscari) {\n      if (mi.tip === 'schimba-scula') { u = unealta(mi.scula); continue; }", 'blocuri',
  'coliziunea: cutia mișcărilor sare blocurile')
o('P15', CO, "  for (const mi of miscariPeRand(p.miscari)) {\n    if (mi.tip === 'eticheta') {",
  "  for (const mi of p.miscari) {\n    if (mi.tip === 'eticheta') {", 'blocuri',
  'coliziunea: judecata sare blocurile')
o('P16', AN, "  let i = -1;", "  let i = 0;", 'blocuri', 'animația: timpul fiecărei mișcări decalat cu una')
o('P17', AN, "  const n = numarMiscari(program.miscari);", "  const n = program.miscari.length;", 'blocuri',
  'animația numără obiectele, nu mișcările desfăcute')
o('P18', TD, "  for (const m of miscariPeRand(miscari0)) {", "  for (const m of miscari0) {", 'blocuri',
  'traseul pe pânză sare blocurile')
o('P19', TA, "  for (const m of miscariPeRand(miscari0)) {", "  for (const m of miscari0) {", 'blocuri',
  'elementul de sub cursor sare blocurile')
o('P20', IE, "  for (const m of miscariPeRand(program.miscari)) {", "  for (const m of program.miscari) {", 'blocuri',
  'ieșirea din foaie sare blocurile')
o('P21', IE, "JSON.stringify([desfaMiscari(program.miscari), program.scula.diametru",
  "JSON.stringify([program.miscari, program.scula.diametru", 'blocuri',
  'amprenta ieșirii din foaie, pe blocuri (alta decât a programului desfăcut)')
o('P22', RG, "  for (const m of miscariPeRand(p.miscari)) {", "  for (const m of p.miscari) {", 'blocuri',
  'tăișul sare blocurile (o adâncime peste tăiș din relief trece)')

SIM = ['test/unit/simulare.program.test.ts', 'test/unit/simulare.scule.test.ts', 'test/unit/banca.simulare.test.ts',
       'test/unit/simulare.corpus.test.ts']
SETURI = {
    'blocuri': ['test/unit/ir.blocuri.test.ts'],
    'sim': ['test/unit/ir.blocuri.test.ts'] + SIM,
}
