# Lista de otrăvuri a feliei 3.Bu-16 (ADR 0154, „A cincisprezecea recenzie”; ADR 0132, „Schimbarea din 02.01.2027”), 02.01.2027:
# Oprește în ferestrele deschise prin poarta extensiilor și în indicatorul lucrării, cât mașina se mișcă („Oprește peste tot”,
# decizia owner-ului). Poarta (pregătirea, „gata”, fără permis) are otrăvurile ei în `3.Bu.py`. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


o('O01', 'src/ui/escapeFereastra.ts', '  if (!m || !misca) return null;', '  if (!m) return null;', 'e2e',
  'Oprește rămâne în fereastra porții și cu mașina oprită')
o('O02', 'src/ui/escapeFereastra.ts', "      onClick: () => { m.opreste(); },", "      onClick: () => {},", 'e2e',
  'Oprește din fereastra porții nu oprește mașina')
o('O03', 'src/app/IndicatorLucrare.tsx', '{masinaSeMisca(st) && (', '{true && (', 'e2e',
  'indicatorul arată Oprește și cu mașina oprită')
o('O04', 'src/app/masina.css', '  .meniu-global:has(.indicator-opreste) .ferestre .fila > .eticheta {',
  '  .meniu-global:has(.indicator-opreste-nu) .ferestre .fila > .eticheta {', 'e2e',
  'pe telefon, cu fila unei extensii, Oprește din indicator iese din ecran (numele filei deschise îl împinge)')
o('O05', 'src/app/masina.css', '.dialog-oprire {\n  position: sticky;', '.dialog-oprire {\n  position: static;', 'e2e',
  'pe telefon, Oprește dintr-o fereastră derulată a porții nu mai e întreg în ecran')

SETURI = {}
E2E = ['test/e2e/extensii.oprire.spec.ts']
