# Lista de otrăvuri a feliei 28.9↑c (semnul minus în Setări; reparația scoasă din 28.9↑b, ADR 0295 și ADR 0309 §2), 15.12.2026,
# aleasă de autor: câmpul numeric din Setări citește semnul doar cu margini negative, iar marginea de jos rămâne judecată.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ST = 'src/app/Setari.tsx'

o('C01', ST, "    const v = citesteNumar(text, margini[0] < 0);", "    const v = citesteNumar(text);", 'e2e',
  'semnul minus refuzat și unde marginile sunt negative (decalajul băncii), ca înainte de felie')
o('C02', ST, "    if (v === null || v < margini[0] || v > margini[1]) {", "    if (v === null || v > margini[1]) {", 'e2e',
  'marginea de jos nejudecată: un decalaj de -2000,5 ținut')

SETURI = {}
E2E = ['test/e2e/banca.setari.spec.ts']
