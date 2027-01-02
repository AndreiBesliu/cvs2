# Lista de otrăvuri a feliei 28.1↑v-13 (recenzia lui 28.1↑v-12): o fereastră care își schimbă rădăcina în același lot de
# mutații, cu același titlu (`aria-labelledby`; importul), moștenește gestul celei vechi și nu ia gestul clicului dat în ea;
# numărătoarea unei cereri întârziate se ia când se citește gestul (`gest.acum`), nu când paleta îl pune; tasta se ascultă pe
# fereastră, ca apăsarea; semnul lui Tab, la întoarcerea focusului, doar pentru un cadru (pus înaintea lui `focus()`: focusul
# intră în cadrul izolat asincron). I03, propusă pentru semn, n-a intrat aici (era H04 mutată); semnul are J02, în 28.1v-14.py.
# Prinse: 4 / 4 (I01, I02, I04, I05), pe 0cc88126c. I04 e mutată în 28.1↑v-14 (nu mai e o numărătoare a paginii).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/trenulet.desen.spec.ts']

o('I01', F, "      const veche = t === null ? undefined : plecate.find((p) => titlu(p) === t && gestul.has(p));",
  "      const veche: Element | undefined = undefined;", 'e2e',
  'fără moștenire: rădăcina nouă a importului (clic pe „Relief”) ia gestul clicului, focusul nu revine pe „Importă”')
o('I02', F, "      const veche = t === null ? undefined : plecate.find((p) => titlu(p) === t && gestul.has(p));",
  "      const veche = plecate.find((p) => gestul.has(p));", 'e2e',
  'moștenire fără titlu: exportul înlocuit de raport îi dă gestul tastaturii, focusul revine pe butonul exportului')
# 28.1↑v-14: mutată (bugul lui v-13, întocmai: numărătoarea cererii e una a paginii, refăcută la fiecare citire). Varianta cu
# un obiect comun, refăcut la fiecare citire, e practic echivalentă: ambele cereri poartă atunci același gest și aceeași
# numărătoare, deci se aplică sau se refuză împreună, cu același rezultat.
o('I04', F, "(acum === null ? null : { g: acum, n: nr })",
  "(acum === null ? null : ((gest as { n?: number }).n = nr, { g: acum, get n() { return (gest as { n?: number }).n!; } }))", 'e2e',
  'o numărătoare a paginii, refăcută la fiecare citire: a doua cerere Ctrl+S o reînarmează pe prima')
o('I05', F, "  window.addEventListener('keydown', (e) => {", "  document.addEventListener('keydown', (e) => {", 'e2e',
  'tasta pe document: Escape oprit de unealta Arc nu e un gest, cererea veche a lui Ctrl+S trece')
