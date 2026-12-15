# Lista de otrăvuri a feliei 20.1↑i-2 (cititorul VRML 2.0; ADR 0350 §5), 15.12.2026, alese de autor. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/model3d/vrml.ts'
C = 'src/app/citireModel.ts'
W = 'src/jobs/calculModel.ts'

o('V00', R, "const ADANCIME = 200;", "const ADANCIME =  200;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('V01', R, "/^#VRML V2\\.0[ \\t]/", "/^#VRML V[12]\\.0[ \\t]/", 'unit', 'VRML 1.0 primit')
o('V02', R, "let r = ori(m, mutare(t[0]! + c[0]!, t[1]! + c[1]!, t[2]! + c[2]!));", "let r = ori(m, mutare(t[0]!, t[1]!, t[2]!));", 'unit', 'centrul uitat la început')
o('V03', R, "umbla(copii(x, 'children'), ori(r, mutare(-c[0]!, -c[1]!, -c[2]!)), adanc + 1);", "umbla(copii(x, 'children'), r, adanc + 1);", 'unit', 'centrul nescăzut la capăt')
o('V04', R, "r = ori(ori(ori(ori(r, rotire(numere(x, 'rotation'))), so),", "r = ori(ori(ori(r, so),", 'unit', 'rotirea uitată')
o('V05', R, "t * a * b - s * c, t * a * c + s * b, 0,", "t * a * b + s * c, t * a * c + s * b, 0,", 'unit', 'semnul rotirii greșit')
o('V06', R, "        if (!Number.isInteger(v) || v < 0 || v >= nv) throw new Stricat();", "        if (!Number.isInteger(v) || v < 0 || v > nv) throw new Stricat();", 'unit', 'indicele egal cu numărul punctelor')
o('V07', R, "      for (let q = a + 1; q + 1 < k; q++) {", "      for (let q = a + 1; q + 1 < k && q < a + 2; q++) {", 'unit', 'doar primul triunghi al unui poligon')
o('V08', R, "    if (p.length % 3 !== 0) throw new Stricat();", "", 'unit', 'puncte nu câte trei, primite')
o('V09', R, "      if (!n) throw new Stricat();", "      if (!n) return null;", 'unit', 'USE nedefinit, tăcut')
o('V10', R, "else if (x.t === 'LOD') umbla(copii(x, 'level').slice(0, 1), m, adanc + 1);", "else if (x.t === 'LOD') umbla(copii(x, 'level'), m, adanc + 1);", 'unit', 'toate nivelurile LOD-ului')
o('V11', R, "umbla(w >= 0 ? copii(x, 'choice').slice(w, w + 1) : [], m, adanc + 1); }", "umbla(copii(x, 'choice'), m, adanc + 1); }", 'unit', 'toate alegerile Switch-ului')
o('V12', R, "        else if (g && SARITE.has(g.t)) sarite++;", "", 'unit', 'geometriile sărite nenumărate')
o('V13', R, "      if (camp === 'PROTO' || camp === 'EXTERNPROTO') throw new Stricat();", "", 'unit', 'PROTO într-un nod, primit')
o('V14', R, "      if (i >= o.length) throw new Stricat();", "", 'unit', 'textul neînchis primit')
o('V15', R, "    if (adanc > ADANCIME) throw new Stricat();\n    let t = cuvant();", "    let t = cuvant();", 'unit', 'fără gardă de adâncime la noduri')
o('V16', R, "          if (n >= maxim) { preaMare = true; throw new Stricat(); }", "          if (n > maxim) { preaMare = true; throw new Stricat(); }", 'unit', 'plafonul cu unul în plus')
o('V17', R, "      while (i < o.length && (o[i]! <= 0x20 || o[i] === 0x2c)) i++;", "      while (i < o.length && o[i]! <= 0x20) i++;", 'unit', 'virgula nu mai e spațiu')
o('V18', C, "  if (octeti[0] !== 0x1f || octeti[1] !== 0x8b) return { octeti: new Uint8Array(octeti) };", "  return { octeti: new Uint8Array(octeti) };", 'unit', 'gzip nedesfăcut')
o('V19', C, "  if (new TextDecoder().decode(o.subarray(i, i + 5)) === '#VRML') return 'vrml';", "", 'unit', 'VRML nerecunoscut după antet')
o('V20', W, "c.format === 'vrml' ? citesteVrml(c.fisier) :", "", 'unit', 'workerul citește VRML-ul ca STL')

SETURI = {
    'unit': ['test/unit/model3d.vrml.test.ts', 'test/unit/model3d.corpus.test.ts'],
}
E2E = []
