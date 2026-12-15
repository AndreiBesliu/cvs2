# Lista de otrăvuri a ocolirii pe blocurile de tăieri (ADR 0395, felia 21.D↑b-4, după unirea lui `main` cu 18.1↑h-11…h-14,
# ADR 0324): ocolirea parcurge programul desfăcut, iar fără nimic de ocolit întoarce programul dat, cu blocurile lui
# (`src/sim/ocolire.ts`). Prinse de `ocolire.test.ts` (setul „o”). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/sim/ocolire.ts'

o('B00', S, 'const ORDINE_PARTI', 'const NEFOLOSIT_B = 1;\nconst ORDINE_PARTI', 'o', 'martorul (trebuie să scape)')
o('B01', S, 'const p = desfa(c.program), masina', 'const p = c.program, masina', 'o',
  'blocurile necitite: tăierile reliefului nu se ocolesc, iar programul iese neschimbat, cu atingerile lui')
o('B02', S, 'if (!schimbat) return { ok: true, program: c.program,', 'if (!schimbat) return { ok: true, program: p,', 'o',
  'fără nimic de ocolit, programul desfăcut în locul celui dat (blocurile pierdute)')
o('B03', S, "if (!areOcolite || !(bx1 >= bx0)) return { ok: true, program: c.program,", "if (!areOcolite || !(bx1 >= bx0)) return { ok: true, program: p,", 'o',
  'fără operații ocolite sub față, programul desfăcut în locul celui dat')

SETURI = {
    'o': ['test/unit/ocolire.test.ts'],
}
