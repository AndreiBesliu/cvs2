# Lista de otrăvuri a feliei 10.9↑g-6 (pragul condiției c a intrărilor cu frezele vecine, ADR 0030 §3 c, precizarea din
# 24.12.2026), 24.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
I = 'test/oracles/intrari.ts'
P = "(D + (taieturi[iu]?.scula.diametru ?? D)) / 2 + MARJA_SCHELET, true)));"

o('G01', J, P, "D + MARJA_SCHELET, true)));", 'pe', 'pragul vechi, D + 1: fantele se suprapun lângă o vecină mai groasă')
o('G02', J, P, "(taieturi[iu]?.scula.diametru ?? D) + MARJA_SCHELET, true)));", 'pe', 'doar freza vecinei: cu freze egale, tot D + 1, dar lângă o vecină mai subțire pragul scade')
o('G03', J, P, "(D + (taieturi[iu]?.scula.diametru ?? D)) / 2, true)));", 'pe', 'fără 1 mm de material')
o('G04', J, P, "Math.max(D, taieturi[iu]?.scula.diametru ?? D) + MARJA_SCHELET, true)));", 'pe', 'cea mai groasă freză: prea strict lângă o vecină mai subțire, la fel aici')
o('G05', I, "    const prag = (lume.D + (u.D ?? lume.D)) / 2 + MARJA_SCHELET;", "    const prag = lume.D + MARJA_SCHELET;", 'pe', 'oracolul cu pragul vechi')

SETURI = {
    'pe': ['test/unit/cam.intrari.freze.test.ts'],
}
E2E = []
