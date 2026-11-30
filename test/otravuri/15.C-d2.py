# Lista de otrăvuri a feliei 15.C↑d-2 (eticheta bifei din „Salvează ca fișier…”, care din 20.1↑c-6 lasă afară și rețelele
# modelelor 3D), 30.11.2026, alese de autor: textele care spun ce rămâne afară, întoarse la forma veche.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RO = 'src/i18n/proiecte.ro.ts'

o('T01', RO, "'proiecte.fisier.fara': 'Fără imagini, reliefuri și modele 3D',", "'proiecte.fisier.fara': 'Fără imagini și reliefuri',", 'e2e',
  'bifa nu mai spune că lasă afară și modelele 3D')
o('T02', RO, "'proiecte.fisier.marime-cu': 'Cu imagini, reliefuri și modele 3D: {marime}',", "'proiecte.fisier.marime-cu': 'Cu imagini și reliefuri: {marime}',", 'e2e',
  'mărimea „cu” nu mai numește modelele 3D')
o('T03', RO, "Fișierul a fost salvat fără imagini, reliefuri și modele 3D: acelea lipsesc aici.'", "Fișierul a fost salvat fără imagini și reliefuri: acelea lipsesc aici.'", 'e2e',
  'mesajul unui fișier adus fără resurse nu mai numește modelele 3D')

SETURI = {}
E2E = ['test/e2e/proiecte.fisier.spec.ts']
