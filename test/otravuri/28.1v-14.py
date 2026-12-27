# Lista de otrăvuri a feliei 28.1↑v-14 (recenzia lui 28.1↑v-12…v-13): fiecare cerere întârziată (Ctrl+S) își ține gestul și
# numărătoarea, `{ g, n }`, deci două cereri în zbor nu se încurcă; semnul lui Tab, doar pentru un cadru; titlul unei
# ferestre e al ei singure (`aria-labelledby`), păzit de `test/unit/ferestre.titluri.test.ts`.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/trenulet.desen.spec.ts']
SETURI = {'titluri': ['test/unit/ferestre.titluri.test.ts']}

o('J01', F, "c = c.g; }", "c = 'tastatura'; }", 'e2e',
  'cererea își pierde gestul: a doua cerere, cu un clic, întoarce focusul pe buton')
o('J02', F, "    tab = ultim instanceof HTMLIFrameElement;\n", "    tab = true;\n", 'e2e',
  'semnul lui Tab și pentru un buton: întors pe un buton ascuns, semnul rămâne, iar clicul în cadru devine o intrare cu Tab')
o('J03', 'src/app/Raportari.tsx', '<Fereastra id="raportare-titlu"', '<Fereastra id="raport-titlu"', 'titluri',
  'raportarea refolosește titlul raportului foilor: două ferestre diferite cu același titlu')
