# Lista de otrăvuri a feliei 28.1↑l (refuzul unui rând din meniul de clic dreapta, mutat din meniu în zona „mesaj”;
# ADR 0250), aleasă de autor: meniul închis și la refuz, motivul spus o singură dată, în zonă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/boolean.spec.ts', 'test/e2e/legare.spec.ts', 'test/e2e/mesaj.zona.spec.ts']

o('M01', ED, "      if (motiv !== null) spuneRefuz(motiv);\n      setMeniu(null);", "      if (motiv === null) setMeniu(null);",
  'e2e', 'meniul rămâne deschis după un rând refuzat')
o('M02', ED, "      if (motiv !== null) spuneRefuz(motiv);\n", "",
  'e2e', 'un refuz al unui rând fără zonă proprie (Duplică, Șterge, mutarea pe altă foaie) tace')
