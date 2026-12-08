# Lista de otrăvuri a feliei 21.B↑a (ADR 0393 §1–§2): ascunsul de sus al unui model 3D, din numărul de înfășurare pe coloana
# centrului fiecărei celule, cu regula marginii, verificarea pe coloană și cererea `ascunse` a workerului modelului. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/model3d/ascunse.ts'
W = 'src/jobs/calculModel.ts'

o('A00', A, 'class Treceri {', 'const NEFOLOSIT_A = 1;\nclass Treceri {', 'u', 'martorul (trebuie să scape)')
o('A01', A, '  return -orient2d(ax, ay, bx, by, cx, cy);', '  return orient2d(ax, ay, bx, by, cx, cy);', 'u',
  'semnul lui orient2d luat ca atare (intrările și ieșirile se schimbă între ele, iar regula marginii se întoarce)')
o('A02', A, '  return dy < 0 || (dy === 0 && dx > 0);', '  return dy <= 0;', 'u',
  'regula marginii ia muchia în ambele sensuri (un centru pe o muchie comună se trece de două ori)')
o('A03', A, '  return dy < 0 || (dy === 0 && dx > 0);', '  return dy < 0;', 'u',
  'regula marginii nu ia nicio muchie orizontală (un centru pe ea nu se trece deloc)')
o('A04', A, '    if (arie === 0) continue;', '', 'u', 'triunghiurile cu proiecția fără arie (pereții verticali) se iau și ele')
o('A05', A, "    if (s < 0) { const tx = bx, ty = by, tz = bz; bx = cx; by = cy; bz = cz; cx = tx; cy = ty; cz = tz; }", '', 'u',
  'triunghiurile în sens orar nu se întorc înaintea testului (cele cu normala în jos nu se mai trec)')
o('A06', A, '    if (k > 0 && w === 0) aer += z[k - 1]! - z[k]!;', '    if (k > 0 && w % 2 === 0) aer += z[k - 1]! - z[k]!;', 'u',
  'paritatea în locul înfășurării (suprapunerea a două corpuri devine aer)')
o('A07', A, '  return aer + Math.max(0, z[n - 1]!);', '  return aer;', 'u', 'aerul de sub ultima trecere, până la bază, nu se numără (sub masă)')
o('A08', A, '    if (w < 0) return null;', '', 'u', 'înfășurarea negativă e primită (o rețea întoarsă nu se mai întoarce)')
o('A09', A, '  if (w !== 0) return null;', '', 'u', 'o coloană care nu se închide e primită (foaia deschisă nu mai e nejudecată)')
o('A10', A, '    const aer = aerColoana(zs, ss, m, 1) ?? aerColoana(zs, ss, m, -1);', '    const aer = aerColoana(zs, ss, m, 1);', 'u',
  'fără încercarea cu semnele întoarse (rețeaua cu normalele înăuntru devine nejudecată)')
o('A11', A, "      while (u > 0 && (zs[u - 1]! < z || (zs[u - 1]! === z && ss[u - 1]! < s))) {",
  "      while (u > 0 && (zs[u - 1]! < z || (zs[u - 1]! === z && ss[u - 1]! > s))) {", 'u',
  'la aceeași cotă, ieșirea întâi (două corpuri care se ating par să lase aer, sau suma iese negativă)')
o('A12', A, '        tr.pune((j - j0) * nx + i, az + wb * (bz - az) + wc * (cz - az), s);', '        tr.pune((j - j0) * nx + i, az, s);', 'u',
  'cota trecerii e a primului vârf, nu cea din centru (octaedrul pierde |dx| + |dy|)')
o('A13', A, '    const ia = Math.max(0, Math.ceil(xmin / c - 0.5) - 1), ib = Math.min(nx - 1, Math.floor(xmax / c - 0.5) + 1);',
  '    const ia = Math.max(0, Math.ceil(xmin / c - 0.5)), ib = Math.min(nx - 1, Math.floor(xmax / c - 0.5) - 1);', 'u',
  'ultima coloană de centre din cutia triunghiului se sare')
o('A14', A, '  const prag = PRAG_ASCUNS / s;', '  const prag = PRAG_ASCUNS;', 'u',
  'pragul numerelor nu se împarte la scara elementului')
o('A15', A, '  return { aria: n * a, volum: aer * a * s, nejudecate: nej };', '  return { aria: n * a, volum: aer * a, nejudecate: nej };', 'u',
  'volumul nu se înmulțește cu scara')
o('W01', W, "  if (c.tip === 'ascunse') {", "  if (c.tip === 'ascunse' && c.j0 < 0) {", 'u',
  'workerul răspunde cu câmpul la cererea `ascunse`')
o('W02', W, "    return { raspuns: { tip: c.tip, ok: false, motiv: 'banda' }, transfer: [] };",
  "    return { raspuns: { tip: 'camp', ok: false, motiv: 'banda' }, transfer: [] };", 'u',
  'refuzul benzii spune `camp` și la cererea `ascunse`')

SETURI = {
    'u': ['test/unit/ascunse.test.ts'],
}
E2E = []
