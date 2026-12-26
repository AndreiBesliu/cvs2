# Lista de otrăvuri a feliei 28.1↑v-8 (recenzia lui 28.1↑v-7): alegerea din paletă se aplică doar ferestrei pe care o
# deschide rândul; plecarea paletei urmează felul în care a fost deschisă; titlul meniului din care s-a ales, în bara Clasicului.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/clasic.meniuri.spec.ts']

o('Z01', F, "      if (e.key === 'Enter') asteapta = 'tastatura';", "      if (e.key === 'Enter') dinTastatura = true;", 'e2e',
  'regresia lui v-7: paleta deschisă cu mausul, Enter pe „Grila”: la plecarea paletei, focusul ajunge pe butonul paletei')
o('Z02', F, "      asteapta = 'maus';\n      return;", "      dinTastatura = false;\n      return;", 'e2e',
  'Ctrl+K, apoi un clic pe „Grila”: plecarea paletei nu mai urmează Ctrl+K, focusul rămâne pe pagină')
o('Z03', F, "      dinTastatura = asteapta === 'tastatura';\n", "", 'e2e',
  'fereastra aleasă cu Enter din paleta deschisă cu mausul nu întoarce focusul pe buton')
o('Z04', F, "const fereastra = (n: Node): boolean => n instanceof Element && !n.matches(PALETA)\n",
  "const fereastra = (n: Node): boolean => n instanceof Element\n", 'e2e',
  'chiar paleta deschisă e luată drept fereastra aleasă: alegerea se pierde înaintea ferestrei')
o('Z05', F, "    asteapta = null;\n    dinTastatura = true;\n    if (in_(a, MENIU_TASTA)) return;",
  "    dinTastatura = true;\n    if (in_(a, MENIU_TASTA)) return;", 'e2e',
  'o alegere rămasă din paletă (rând oprit) trece peste un gest de după, din tastatură')
o('Z06', F, "    if (in_(ultim, MENIU_BARA)) ultim = document.querySelector<HTMLElement>(`${MENIU_BARA} [aria-expanded=\"true\"]`) ?? ultim;\n",
  "", 'e2e', 'clic pe Editare, ← pe Fișier, Enter pe „Setări…”: la Escape, focusul ajunge pe Editare')
