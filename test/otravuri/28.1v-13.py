# Lista de otrăvuri a feliei 28.1↑v-13 (recenzia lui 28.1↑v-12): o fereastră care își schimbă rădăcina în același lot de
# mutații, cu același titlu (`aria-labelledby`; importul), moștenește gestul celei vechi și nu ia gestul clicului dat în ea;
# numărătoarea unei cereri întârziate se ia când se citește gestul (`gest.acum`), nu când paleta îl pune; tasta se ascultă pe
# fereastră, ca apăsarea; semnul lui Tab, pus după întoarcerea focusului, doar dacă focusul a intrat chiar în cadru.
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
o('I04', F, "set: (g: Gest | null) => { acum = g; }", "set: (g: Gest | null) => { acum = g; nrCitit = nr; }", 'e2e',
  'a doua acțiune din paletă reface numărătoarea: cererea veche a lui Ctrl+S trece după „Grila” aleasă cu mausul')
o('I05', F, "  window.addEventListener('keydown', (e) => {", "  document.addEventListener('keydown', (e) => {", 'e2e',
  'tasta pe document: Escape oprit de unealta Arc nu e un gest, cererea veche a lui Ctrl+S trece')
