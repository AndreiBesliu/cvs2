# Lista de otrăvuri a feliei 10.4↑s (ADR 0331 §2: distanțele vii, la mutare).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/distanteVii.ts'
D = 'src/app/DistanteVii.tsx'
P = 'src/canvas/Panza.tsx'
S = 'src/app/setariCote.ts'

o('S01', M, "if (c.minX > ZERO) r.push", "if (c.minX > -1) r.push", 'unit',
  'linia spre stânga și cu forma ieșită din foaie')
o('S02', M, "a: { x: 0, y: my }, b: { x: c.minX, y: my }", "a: { x: 0, y: c.minY }, b: { x: c.minX, y: c.minY }", 'unit',
  'linia spre stânga pe latura de jos, nu pe mijloc')
o('S03', M, "if (sus - jos > ZERO) {", "{", 'unit',
  'vecinul pe X și fără suprapunere pe Y')
o('S04', M, "dreapta <= prag &&", "", 'unit',
  'vecinul din dreapta fără prag')
o('S05', M, "(!peX || dreapta < peX.valoare)", "(!peX || dreapta > peX.valoare)", 'unit',
  'vecinul cel mai departe, nu cel mai apropiat')
o('S06', M, "if (jos2 > ZERO && jos2 <= prag && (!peY || jos2 < peY.valoare)) {", "if (false) {", 'unit',
  'vecinul de dedesubt lipsește')
o('S07', M, "const ZERO = 1e-9;", "const ZERO = -1;", 'unit',
  'distanțele zero (atingerea, marginea) se arată')
o('S08', P, "suprapunere(vedere, marime, linii, deplasare)}", "suprapunere(vedere, marime, linii, { dx: 0, dy: 0 })}", 'e2e',
  'în browser: pânza nu dă deplasarea, deci nimic nu apare')
o('S09', D, "if (!setari.masurare.vii || (deplasare.dx === 0", "if ((deplasare.dx === 0", 'e2e',
  'în browser: oprite din Setări, apar oricum')
o('S10', D, "setari.masurare.pragVii / vedere.scara", "setari.masurare.pragVii", 'e2e',
  'în browser: pragul în mm, nu în pixeli (vecinul departe rămâne)')
o('S11', S, "vii: bif(m['vii'], I.masurare.vii),", "vii: I.masurare.vii,", 'unit',
  'setarea ținută nu se citește')

SETURI = {'unit': ['test/unit/distanteVii.test.ts', 'test/unit/cote.setari.test.ts']}
E2E = ['test/e2e/cote.vii.spec.ts']
