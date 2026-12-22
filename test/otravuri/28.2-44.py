# Lista de otrăvuri a feliei 28.2↑-44 (recenzia 51180487419): marja de sub eticheta gestului (bara măsurată de browser în
# trepte de 1/64 px) și locul barei sub formă când bucata regulii nu se încarcă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/canvas/locBara.ts'
P = 'src/canvas/Panza.tsx'
SETURI = {'loc': ['test/unit/locBara.test.ts']}
E2E = ['test/e2e/bara.selectie.zona.spec.ts']

o('M01', L, "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 10 : c.y1 + DISTANTA;",
  "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 8 : c.y1 + DISTANTA;", 'loc',
  'marja zero (codul lui -43): pe o latură fracționară, eticheta sare sub barele de sus')
o('M02', P, "Math.min(vedere.ty - cutie.minY * vedere.scara + 12, marime.inaltime - 66 - inaltime)",
  "Math.min(vedere.ty - cutie.minY * vedere.scara + 40, marime.inaltime - 66 - inaltime)", 'e2e',
  'fără bucata regulii, bara nu mai stă chiar sub formă')
o('M03', L, "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 10 : c.y1 + DISTANTA;",
  "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 8 : c.y1 + DISTANTA;", 'e2e',
  'marja zero, în browser: eticheta nu mai stă chiar sub formă (sare sub barele de sus)')
