# Lista de otrăvuri a feliei 10.4↑z-13 (ADR 0333 §4, „Mută pe altă foaie” duce cotele piesei).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/coteMutate.ts'
A = 'src/ui/actiuniDocumentCalcul.ts'

o('M01', M, "    && c.puncte.every((a) => a.legatura !== undefined && ids.has(a.legatura.instanta));",
  "    && c.puncte.some((a) => a.legatura !== undefined && ids.has(a.legatura.instanta));", 'unit',
  'pleacă și cota cu un capăt pe o piesă rămasă')
o('M02', M, "    && c.puncte.every((a) => a.legatura !== undefined && ids.has(a.legatura.instanta));",
  "    && c.puncte.every((a) => a.legatura === undefined || ids.has(a.legatura.instanta));", 'unit',
  'pleacă și cota cu un capăt liber')
o('M03', M, "    { tip: 'inlocuieste-cote', foaie: din, vechi: cote, nou: cote.filter((c) => !pleaca(c)) },\n", "", 'unit',
  'cota apare și pe foaia nouă, și pe cea veche')
o('M04', M, "nou: [...vechi, ...duse] },", "nou: [...duse] },", 'unit', 'cotele foii țintă se pierd')
o('M05', M, "  if (!sursa || !tinta || din === spre || !Array.isArray(cote)) return [];",
  "  if (!sursa || !tinta || !Array.isArray(cote)) return [];", 'unit', 'pe aceeași foaie: comenzi fără rost')
o('M06', A, "...comenziMutaPeFoaie(doc, ids, din, spre), ...comenziCoteMutate(doc, ids, din, spre)]",
  "...comenziMutaPeFoaie(doc, ids, din, spre)]", 'e2e', 'în browser: cota rămâne pe foaia veche, dezlegată')

SETURI = {'unit': ['test/unit/cote.mutate.test.ts']}
E2E = ['test/e2e/cote.leaga.spec.ts', 'test/e2e/cote.lungime.spec.ts']
