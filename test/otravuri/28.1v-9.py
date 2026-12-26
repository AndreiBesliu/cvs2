# Lista de otrăvuri a feliei 28.1↑v-9 (recenzia lui 28.1↑v-8): alegerea din paletă a unui rând fără fereastră nu trece la o
# fereastră deschisă apoi fără gest (un fișier lăsat pe planșă, o lucrare primită, o fereastră cerută de o extensie); în
# paletă contează doar ultima tastă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/trenulet.desen.spec.ts', 'test/e2e/primire.spec.ts']

o('W01', F, "  for (const ev of ['dragenter', 'dragover', 'drop']) document.addEventListener(ev, uita, true);\n", "", 'e2e',
  'paleta cu mausul, Enter pe „Grila”, apoi un SVG lăsat pe planșă: la Escape, focusul ajunge pe butonul paletei')
o('W02', F, "  window.addEventListener('message', uita, true);\n", "", 'e2e',
  'paleta cu mausul, Enter pe „Grila”, apoi o lucrare primită: la Escape, focusul ajunge pe butonul paletei')
o('W03', F, "  window.addEventListener('blur', () => { if (document.activeElement instanceof HTMLIFrameElement) uita(); });\n", "", 'e2e',
  'paleta cu mausul, Enter pe „Tema”, apoi fereastra cerută de extensie: la Escape, focusul ajunge pe butonul paletei')
# W04 retrasă: în browserul probelor, selectorul de fișiere (interceptat de Playwright) nu ia focusul ferestrei, deci
# „orice blur” și „blur spre un cadru” nu se deosebesc acolo; într-un browser adevărat selectorul îl ia, iar condiția
# cadrului lasă alegerea lui „Importă” să treacă de el (proba „Importă” păzește doar drumul cu fișier ales).
# Fără W05: o alegere rămasă din paletă (Enter pe un rând oprit, apoi Escape) o șterge orice gest de după, iar ferestrele
# deschise fără gest o șterg singure (W01–W03), deci „contează doar ultima tastă” n-ar schimba nimic; Y09 (felia 28.1↑v-7)
# rămâne retrasă din același motiv.
