# Lista de otrăvuri a feliei 10.4↑v (ADR 0331 §3: cifrele care s-ar suprapune se mută pe linie; răspunsul 5a).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/cifreSuprapuse.ts'
D = 'src/model/desenCota.ts'
X = 'src/io/coteExport.ts'
C = 'src/app/Cote.tsx'

o('W01', M, "if (a1 <= b0 || b1 <= a0) return false;", "if (a1 < b0 || b1 < a0) return false;", 'unit',
  'atingerea exactă (după gol) contează ca suprapunere')
o('W02', M, "if (!c.liniara || !puse.some((x) => seSuprapun(acasa, x))) {", "if (!puse.some((x) => seSuprapun(acasa, x))) {", 'unit',
  'și raza se mută')
o('W03', M, "for (const s of [k * pas, -k * pas]) {", "for (const s of [k * pas]) {", 'unit',
  'doar într-o parte')
o('W04', M, "const max = lung / 2 + w, pas = h / 2;", "const max = Infinity, pas = h / 2;", 'unit',
  'fără marginea liniei: iese oricât de departe')
o('W05', M, "const h = dc.text.inaltime, gol = 0.15 * h,", "const h = dc.text.inaltime, gol = 0,", 'unit',
  'fără golul din jurul cifrelor')
o('W06', M, "if (u.x < -1e-12 || (Math.abs(u.x) <= 1e-12 && u.y < 0)) u = { x: -u.x, y: -u.y };", "", 'unit',
  'sensul liniei, nu al citirii (verticala în jos)')
o('W07', M, "    } else {\n      puse.push(acasa);\n    }", "    }", 'unit',
  'cea care nu are loc nu mai ține locul pentru celelalte')
o('W08', D, "  const m = plus(m0, citire, mutare);", "  const m = m0;", 'unit',
  'desenul ignoră mutarea')
o('W09', X, "  return mutari.size === 0 ? toate : toate.map((x) => {", "  return toate.map((x) => {\n    if (mutari.size >= 0) return x;", 'unit',
  'exportul nu mută cifrele')
o('W10', C, "    return mutari.size === 0 ? d : d.map((x) => {", "    return d.map((x) => {\n      if (mutari.size >= 0) return x;", 'e2e',
  'în browser: pânza nu mută cifrele')

SETURI = {'unit': ['test/unit/cote.cifre.test.ts', 'test/unit/cote.export.test.ts']}
E2E = ['test/e2e/cote.serie.spec.ts']
