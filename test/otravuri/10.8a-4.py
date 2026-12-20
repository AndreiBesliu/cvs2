# Lista de otrăvuri a feliei 10.8↑a-4 (recenzia lui 10.8↑a-2, 50670364334: vârful dublat; ADR 0187), 20.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/model/chenar.ts'

o('R01', F, ".filter((g) => !faraLungime(g));", ";", 'ch', 'segmentele fără lungime rămân: colțul de lângă ele se pierde')
o('R02', F, "  if (g.s.tip === 'C') return d(g.s.c1) <= FARA_LUNGIME && d(g.s.c2) <= FARA_LUNGIME;\n", "", 'ch', 'o cubică cu capetele în același punct, dar cu mânerele departe, se scoate ca fără lungime')
o('R03', F, "  if (d(g.b) > FARA_LUNGIME) return false;", "  if (d(g.b) > 1) return false;", 'ch', 'laturile scurte (sub 1 mm) se scot ca fără lungime')

SETURI = {
    'ch': ['test/unit/chenar.test.ts'],
}
E2E = []
