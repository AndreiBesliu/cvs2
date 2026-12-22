# Lista de otrăvuri a feliei 10.9↑f-2 (mărunțișurile recenziei lui 10.9↑f: oracolul pe atributul fiecărui fișier; ADR 0262),
# 22.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'test/unit/ajutor-catalog-oracol.ts'

o('G01', A, "    const p = text.indexOf(`${atribut}={`, de);", "    const p = text.indexOf('data-camp={', de);", 'or', 'rularea urmărește doar `data-camp`')
o('G02', A, "  const v = valoriAtribute(fragment, 'f.tsx', [atribut])?.get(atribut) ?? [];", "  const v = valoriAtribute(fragment, 'f.tsx', ['data-camp'])?.get('data-camp') ?? [];", 'or', 'cititorul întrebat doar pe `data-camp`')
o('G03', A, "  const rulate = laRulare(fragment, 4, atribut);", "  const rulate = laRulare(fragment);", 'or', 'judecata rulează pe alt atribut decât citește')

SETURI = {
    'or': ['test/unit/utilizare.catalog.oracol.test.ts'],
}
E2E = []
