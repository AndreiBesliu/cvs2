# Lista de otrăvuri a feliei 28.2↑-24 (recenziile lui 28.2↑-22 și -23, doar probe): focusul ferestrei Aspectul pe primul
# aranjament care se poate alege, legat în fereastră, nu doar în `tintaFocusAspect`. (Otrava cursorului nereactiv e C03, în
# 28.2-22.py, mutată aici pe proba reparată.)
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SETURI = {}
E2E = ['test/e2e/aranjament.spec.ts']

o('G01', 'src/app/Aspectul.tsx', "<input ref={tintaFocus === id ? ales : undefined}", "<input ref={alegere.aranjament === id ? ales : undefined}", 'e2e',
  'focusul pe aranjamentul ales, oprit: cade pe pagină')
