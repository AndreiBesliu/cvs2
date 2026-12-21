# Lista de otrăvuri a feliei 10.9↑c-3 (guilloche: mărunțișurile recenziei lui 10.9↑c-2; ADR 0188), 21.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


G = 'src/model/guilloche.ts'

o('L01', G, "  if (g.s.tip === 'C') return 3 * Math.max(d(g.a, g.s.c1), d(g.s.c1, g.s.c2), d(g.s.c2, g.b));", "  if (g.s.tip === 'C') return d(g.a, g.s.c1) + d(g.s.c1, g.s.c2) + d(g.s.c2, g.b);", 'gu', 'cubica după lungimea poligonului de control: pasul trece de 0,05 mm unde viteza e peste medie')

SETURI = {
    'gu': ['test/unit/guilloche.test.ts'],
}
E2E = []
