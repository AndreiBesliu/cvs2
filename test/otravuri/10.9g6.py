# Lista de otrăvuri a feliei 10.9↑g-6 (pragul condiției c a intrărilor și al degajărilor cu frezele vecine, ADR 0030 §3 c,
# ADR 0032 §5 a, precizările din 24.12.2026), 24.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
I = 'test/oracles/intrari.ts'
P = "    ((taieturi[iu]?.scula.diametru ?? 0) + (taieturi[ib]?.scula.diametru ?? 0)) / 2 + MARJA_SCHELET;"

# Fiecare jumătate a pragului, pe definiția comună (intrările și degajările).
o('G01', J, P, "    (taieturi[iu]?.scula.diametru ?? 0) + MARJA_SCHELET;", 'pe', 'doar freza proprie (pragul vechi, D + 1): fantele se suprapun lângă o vecină mai groasă')
o('G02', J, P, "    (taieturi[ib]?.scula.diametru ?? 0) + MARJA_SCHELET;", 'pe', 'doar freza vecinei')
o('G03', J, P, "    ((taieturi[iu]?.scula.diametru ?? 0) + (taieturi[ib]?.scula.diametru ?? 0)) / 2;", 'pe', 'fără 1 mm de material')
o('G04', J, P, "    Math.max(taieturi[iu]?.scula.diametru ?? 0, taieturi[ib]?.scula.diametru ?? 0) + MARJA_SCHELET;", 'pe', 'cea mai groasă freză: prea strict')
o('G05', I, "    const prag = (lume.D + (u.D ?? lume.D)) / 2 + MARJA_SCHELET;", "    const prag = lume.D + MARJA_SCHELET;", 'pe', 'oracolul intrărilor cu pragul vechi')
# Fiecare loc care folosește pragul.
o('G06', J, "            || departeDeBucla(semicerc, cs, iu, jb, pragIntre(it, iu), true)));", "            || departeDeBucla(semicerc, cs, iu, jb, pragDe(it), true)));", 'pe', 'intrările cu pragul vechi')
o('G07', J, "departeDeBucla(drum, cutie, ib, jb, pragIntre(iu, ib))));", "departeDeBucla(drum, cutie, ib, jb, pragDe(iu))));", 'pe', 'degajările față de buclele vecine, cu pragul vechi')
o('G08', J, "      const prag = pragIntre(iu, ib);\n      return cs.every((y) => !y.departe", "      const prag = pragDe(iu);\n      return cs.every((y) => !y.departe", 'pe', 'degajările față de degajările altor bucle, cu pragul frezei proprii')

SETURI = {
    'pe': ['test/unit/cam.intrari.freze.test.ts', 'test/unit/cam.degajari.freze.test.ts'],
}
E2E = []
