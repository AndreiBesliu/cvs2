# Lista de otrăvuri a feliei 17.B↑a-2 (reparația din recenzia 47557740877; ADR 0308, „Reparația din recenzia 47557740877”),
# 05.12.2026, alese de autor: pe benzi, fiecare foaie își sortează coada după grosimea pe ea (nu după foaia țintă), cu ordinea
# aleasă la egalitate. Prinse de proba pe hârtie cu o foaie goală următoare în picioare și de cele 80 de cazuri la întâmplare cu
# ținta ocupată și o foaie următoare de altă mărime și orientare. Plus un martor. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AS = 'src/model/asezare.ts'
SORT = '      const peFoaie = [...rest].sort((a, b) => gros(b) - gros(a) || ordinea.get(a)! - ordinea.get(b)!);'

o('G00', AS, 'export const ASEZARE_MAXIM = 1000;', 'export const ASEZARE_MAXIM = 1000;\nconst NEFOLOSIT_G = 1;', 'u', 'martorul (trebuie să scape)')
o('G01', AS, SORT,
  '      const peFoaie = [...rest].sort((a, b) => (tinta.stoc.latime >= tinta.stoc.inaltime ? b.h - a.h : b.w - a.w) || ordinea.get(a)! - ordinea.get(b)!);',
  'u', 'grosimea după foaia țintă, nu după foaia pe care se așază (greșeala găsită de recenzie)')
o('G02', AS, SORT, '      const peFoaie = [...rest].sort((a, b) => lung(b) - lung(a) || ordinea.get(a)! - ordinea.get(b)!);', 'u',
  'cele mai lungi întâi, nu cele mai groase')
o('G03', AS, SORT, '      const peFoaie = [...rest].sort((a, b) => gros(b) - gros(a) || ordinea.get(b)! - ordinea.get(a)!);', 'u',
  'la egalitate, ordinea întoarsă')
o('G04', AS, SORT, '      const peFoaie = [...rest].sort((a, b) => gros(b) - gros(a));', 'u',
  'la egalitate, ordinea foii de dinainte, nu a listei')
o('G05', AS, '    const ordinea = new Map(coada.map((b, k) => [b, k]));', '    const ordinea = new Map(coada.map((b, k) => [b, -k]));', 'u',
  'ordinea listei întoarsă')

SETURI = {
    'u': ['test/unit/asezare.ghilotina.test.ts', 'test/unit/asezare.test.ts'],
}
