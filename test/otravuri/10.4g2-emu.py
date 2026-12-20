# Otrăvurile de pe emulatoare ale feliei 10.4↑g-2: cu contul legat, a doua filă a aceluiași browser nu mai scrie în cont
# setările cotelor vechi peste cele scrise de prima. Restul feliei: `test/otravuri/10.4g2.py`. Se rulează cu
# `scripts/otravuri-emulatoare.py`, în `firebase emulators:exec`.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SC = 'src/app/setariCote.ts'

o('M01', SC, "  window.addEventListener('storage', dinAltaFila);", "", 'e2e',
  'setările cotelor nu mai ascultă filele celelalte: a doua filă scrie în cont unitatea veche peste cea a primei')

SETURI = {}
E2E = ['test/e2e-emulator/setariCont.emulator.spec.ts']
GREP = {'M01': 'două file ale aceluiași browser, cu contul'}
