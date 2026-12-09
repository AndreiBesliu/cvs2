# Lista de otrăvuri a feliei 10.4↑s-2 (ADR 0331 §2: distanțele vii la mânere și la desenul nou).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/distanteViiCalcul.ts'
E = 'src/app/Editare.tsx'

o('T01', C, "return c ? { selectie: [], cutie: c } : null;", "return c ? { selectie: o.selectie, cutie: c } : null;", 'unit',
  'la desen, formele alese nu mai sunt vecini')
o('T02', C, "if (o.desen !== undefined) {", "if (o.desen) {", 'unit',
  'tragerea degenerată cade pe mânere sau pe mutare')
o('T03', C, "if (o.previz) {", "if (false) {", 'unit',
  'mânerele nu arată nimic')
o('T04', C, "minX = Math.min(minX, c.minX);", "minX = c.minX;", 'unit',
  'unirea ia doar ultima cutie pe stânga')
o('T05', C, "maxY = Math.max(maxY, c.maxY);", "maxY = Math.min(maxY, c.maxY);", 'unit',
  'unirea micșorează sus')
o('T06', C, "matrice: translatie(f.x, f.y)", "matrice: translatie(0, 0)", 'unit',
  'forma desenată fără locul ei')
o('T07', C, "(o.deplasare.dx !== 0 || o.deplasare.dy !== 0)", "o.deplasare.dx !== 0", 'unit',
  'mutarea doar pe Y nu arată nimic')
o('T08', E, "desen: traseu && deseneaza(unealta) ?", "desen: false ?", 'e2e',
  'în browser: desenul nou nu arată distanțele')
o('T09', E, "previz: docPreviz, selectie: p.selectie,", "previz: null, selectie: p.selectie,", 'e2e',
  'în browser: mânerele nu arată distanțele')
o('T10', E, "laturi, MINIM_DESEN_PX / vedere.scara, traseu.taste, modCerc) : undefined,", "laturi, 0, traseu.taste, modCerc) : undefined,", 'e2e',
  'în browser: la apăsare, dreptunghiul de 0 × 0 strică pagina')

SETURI = {'unit': ['test/unit/distanteVii.cutie.test.ts']}
E2E = ['test/e2e/cote.vii.spec.ts']
