# Lista de otrăvuri a feliei 20.1↑i-1 (cititorul 3DS; ADR 0350 §5), 15.12.2026, alese de autor. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/model3d/model3ds.ts'
C = 'src/app/citireModel.ts'
W = 'src/jobs/calculModel.ts'

o('T00', R, "  let T = new Float32Array(9 * 1024), n = 0,", "  let T = new Float32Array(9 * 1024),  n = 0,", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('T01', R, "d.getUint16(0, true) !== 0x4d4d)", "d.getUint16(0, true) === 0)", 'unit', 'orice început e primit')
o('T02', R, "  if (lung < 6 || lung > octeti.length) return", "  if (lung < 6) return", 'unit', 'bucata principală mai lungă decât fișierul')
o('T03', R, "      if (L < 6 || L > la - p ||", "      if (L < 6 ||", 'unit', 'o bucată mai lungă decât locul ei')
o('T04', R, "            if (v >= nv) return false;", "            if (v > nv) return false;", 'unit', 'indicele egal cu numărul vârfurilor')
o('T05', R, "        if (2 + 12 * nv > b - a) return false;", "        if (2 + 4 * nv > b - a) return false;", 'unit', 'lista vârfurilor trunchiată')
o('T06', R, "          if (n >= maxim) { preaMare = true; return false; }", "          if (n > maxim) { preaMare = true; return false; }", 'unit', 'plafonul triunghiurilor cu unul în plus')
o('T07', R, "      if (id === 0x4600 || id === 0x4700) sarite++;", "      if (id === 0x4600) sarite++;", 'unit', 'camerele nenumărate')
o('T08', R, "T[o + 3 * q + 2] = V[3 * v + 2]!;", "T[o + 3 * q + 2] = V[3 * v + 1]!;", 'unit', 'z luat din y')
o('T09', R, "    while (p < la && octeti[p] !== 0) p++;", "    while (p < la && octeti[p] !== 0) p += 2;", 'unit', 'numele obiectului sărit greșit')
o('T10', R, "  const m = strange(T, n);", "  const m = n;", 'unit', 'triunghiurile fără arie rămân')
o('T11', C, "o[0] === 0x4d && o[1] === 0x4d", "o[0] === 0x4d && o[1] === 0x4e", 'unit', '3DS-ul nerecunoscut după antet')
o('T12', W, "c.format === '3ds' ? citeste3ds(c.fisier) :", "c.format === '3ds' ? citesteStl(c.fisier) :", 'unit', 'workerul citește 3DS-ul ca STL')

SETURI = {
    'unit': ['test/unit/model3d.3ds.test.ts', 'test/unit/model3d.corpus.test.ts', 'test/unit/model3d.formate.test.ts'],
}
E2E = []
