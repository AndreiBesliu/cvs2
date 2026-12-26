# Lista de otrăvuri a feliei 28.1↑v-8 (recenzia lui 28.1↑v-7): alegerea din paletă se aplică doar ferestrei pe care o
# deschide rândul; plecarea paletei urmează felul în care a fost deschisă; titlul meniului din care s-a ales, în bara Clasicului.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/clasic.meniuri.spec.ts']

# Z01 și Z02 retrase în 28.1↑v-11: tastele și clicurile din paletă nu mai ating `focusInapoi` (paleta e o fereastră, iar
# gestul rândului pleacă împreună cu acțiunea, prin `gest.acum`); paleta deschisă cu mausul și închisă cu un rând rămâne
# păzită de `28.1v-7.py` (Y07, Y08) și de `28.1v-11.py`.
o('Z03', F, "      dinTastatura = asteapta === 'tastatura';\n", "", 'e2e',
  'fereastra aleasă cu Enter din paleta deschisă cu mausul nu întoarce focusul pe buton')
# Z04 retrasă: paza care scotea paleta din ferestrele așteptate era moartă (alegerea se pune doar cât paleta e deschisă,
# iar orice gest de după o șterge înainte ca paleta să apară din nou); a ieșit din cod.
o('Z05', F, "    asteapta = null;\n    dinTastatura = true;\n    if (in_(a, MENIU_TASTA)) return;",
  "    dinTastatura = true;\n    if (in_(a, MENIU_TASTA)) return;", 'e2e',
  'o alegere rămasă din paletă (rând oprit) trece peste un gest de după, din tastatură')
o('Z06', F, "    if (in_(ultim, MENIU_BARA)) ultim = document.querySelector<HTMLElement>(`${MENIU_BARA} [aria-expanded=\"true\"]`) ?? ultim;\n",
  "", 'e2e', 'clic pe Editare, ← pe Fișier, Enter pe „Setări…”: la Escape, focusul ajunge pe Editare')
