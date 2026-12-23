# Lista de otrăvuri a feliei 20.1↑j (STL-ul mare: rețeaua împărțită pe benzi o singură dată, fiecare bandă doar cu
# triunghiurile ei și cu cutia rețelei întregi), 14.12.2026, alese de autor: `src/model3d/camp.ts`, `src/jobs/calculModel.ts`,
# `src/app/campuriModel.ts`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/model3d/camp.ts'
J = 'src/jobs/calculModel.ts'
A = 'src/app/campuriModel.ts'

o('J00', C, "  const benzi = Array.from(cate, (k) => new Float32Array(9 * k)), loc = new Uint32Array(nb);",
  "  const benzi = Array.from(cate, (k) => new Float32Array(9 * k)),  loc = new Uint32Array(nb);", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('J01', C, "    const b0 = Math.floor(ja / banda), b1 = Math.floor(jb / banda);",
  "    const b0 = Math.floor(ja / banda), b1 = b0;", 'unit', 'un triunghi peste două benzi intră doar în prima')
o('J02', C, "    const b0 = Math.floor(ja / banda), b1 = Math.floor(jb / banda);",
  "    const b0 = Math.floor(ja / banda), b1 = Math.floor((jb - 1) / banda);", 'unit', 'ultimul rând al triunghiului scăpat la granița benzii')
o('J03', C, "    const ja = Math.max(0, prima(ymin, c)), jb = Math.min(ny - 1, ultima(ymax, c));",
  "    const ja = Math.max(0, prima(ymin, c) + 1), jb = Math.min(ny - 1, ultima(ymax, c));", 'unit', 'primul rând atins sărit')
o('J04', C, "  const ox = origine[0], oy = origine[1], oz = origine[2];",
  "  const ox = origine[0], oy = 0, oz = origine[2];", 'unit', 'rândurile judecate fără originea cutiei')
o('J05', C, "    if (Math.max(0, prima(xmin, c)) > Math.min(nx - 1, ultima(xmax, c))) continue;",
  "    if (Math.max(0, prima(xmin, c)) >= Math.min(nx - 1, ultima(xmax, c))) continue;", 'unit', 'triunghiurile de o singură coloană scăpate')
o('J06', C, "    for (let b = b0; b <= bb[t]!; b++) { benzi[b]!.set(T.subarray(o, o + 9), loc[b]!); loc[b] = loc[b]! + 9; }",
  "    for (let b = b0; b <= bb[t]!; b++) { benzi[b]!.set(T.subarray(o, o + 9), loc[b]!); }", 'unit', 'triunghiurile unei benzi scrise unul peste altul')
# 3.Bs (23.12): J07 și J08 mutate pe codul de azi (1cdf858bc, 20.1↑j-2: cutia trimisă se citește și la cererea `ascunse`);
# J07 lasă cutia doar ascunsului, deci banda câmpului ia iar cutia bucății ei.
o('J07', J, "  const p = pregateste(c.asezare), cutie = (c.tip === 'camp' || c.tip === 'ascunse') && c.cutie !== undefined ? c.cutie : cutieAsezata(c.retea, p);",
  "  const p = pregateste(c.asezare), cutie = c.tip === 'ascunse' && c.cutie !== undefined ? c.cutie : cutieAsezata(c.retea, p);", 'unit',
  'banda câmpului ia cutia bucății ei, nu a rețelei întregi')
o('J08', J, "  if ((c.tip === 'camp' || c.tip === 'ascunse') && c.cutie !== undefined && !cutieBuna(c.cutie)) return",
  "  if (false && (c.tip === 'camp' || c.tip === 'ascunse') && c.cutie !== undefined && !cutieBuna(c.cutie)) return", 'unit', 'o cutie cu NaN primită')
o('J09', J, "    if (!(Number.isInteger(c.banda) && c.banda >= 1)) return", "    if (!(c.banda >= 0)) return", 'unit', 'o bandă de 0 rânduri primită')
o('J10', A, "  if (impartita.nx !== nx || impartita.ny !== ny || impartita.benzi.length !== benzi.length) {",
  "  if (impartita.nx !== nx || impartita.ny !== ny) {", 'unit', 'o împărțire cu o bandă lipsă primită')
o('J11', A, "  if (!impartita.ok) return { motivCamp: `workerul a refuzat împărțirea (${impartita.motiv})` };",
  "  if (!impartita.ok) return { motivCamp: undefined as never };", 'unit', 'refuzul împărțirii fără motiv')
o('J12', A, "          { tip: 'camp', retea: bucati[k]!, asezare: f.asezare, celula: f.celula, j0, j1, cutie: cutieIntreaga },",
  "          { tip: 'camp', retea: bucati[k]!, asezare: f.asezare, celula: f.celula, j0, j1 },", 'unit', 'banda trimisă fără cutia întreagă')
o('J13', A, "          { tip: 'camp', retea: bucati[k]!, asezare: f.asezare, celula: f.celula, j0, j1, cutie: cutieIntreaga },",
  "          { tip: 'camp', retea: bucati[0]!, asezare: f.asezare, celula: f.celula, j0, j1, cutie: cutieIntreaga },", 'unit', 'fiecare bandă cu bucata primei benzi')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/model3d.benzi.test.ts', 'test/unit/model3d.campuri.test.ts'],
}
