# Lista de otrăvuri a feliei 3.By-4 (a treia recenzie a lui 3.By; ADR 0158), 26.12.2026: suprataxa unei piese refolosite, scăzută
# de triunghiuri; cuvintele VRML plafonate; PNG-ul întrețesut. Banda Deflate a TIFF-ului e a feliei 3.Bx (otrăvurile ei). Se
# rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/model3d/vrml.ts'
R = 'src/jobs/calculRelief.ts'

o('C01', V, "Math.max(0, suprataxa - CREDIT_TRIUNGHI * cuArie)", "suprataxa", 'v', 'triunghiurile nu mai scad suprataxa: rândurile refolosite refuzate')
o('C02', V, "const CREDIT_TRIUNGHI = 32;", "const CREDIT_TRIUNGHI = 64;", 'v', 'un triunghi anulează o vizită întreagă')
o('C03', V, "const CREDIT_TRIUNGHI = 32;", "const CREDIT_TRIUNGHI = 8;", 'v', 'credit prea mic: rândurile refuzate')
o('C04', V, "Math.max(0, suprataxa - CREDIT_TRIUNGHI * cuArie)", "(suprataxa - CREDIT_TRIUNGHI * cuArie)", 'v', 'creditul scade și din lucrul de bază')
o('C05', V, "muncit(0, LUCRU_TRANSFORM - 1);\n", "muncit(LUCRU_TRANSFORM - 1);\n", 'v', 'suprataxa în lucrul de bază: fără credit')
o('C06', V, "    if (la - de > CUVANT_MAXIM) throw new Stricat();\n", "", 'v', 'cuvinte fără plafon')
o('C07', V, "if (la - de > CUVANT_MAXIM)", "if (la - de >= CUVANT_MAXIM)", 'v', 'cuvântul chiar la plafon refuzat')
# C08 (întrețesutul primește motivul canalelor) a ieșit cu 3.By-5: antetul întrețesut se refuză înaintea canalelor (D09, D10).

SETURI = {
    'v': ['test/unit/model3d.vrml.vizite.test.ts', 'test/unit/model3d.vrml.test.ts'],
    'p': ['test/unit/png16.plafon.test.ts'],
}
