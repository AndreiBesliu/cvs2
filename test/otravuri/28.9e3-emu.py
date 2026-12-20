# Otrăvurile de pe emulatoare ale feliei 28.9↑e-3: trecerea setărilor cotelor la aceeași legătură a doua oară (redeschiderea
# Setărilor, ADR 0330, 10.4↑g; aceeași ancoră ca M01 din `28.9e2-emu.py`, judecată aici de proba cotelor). Restul feliei:
# `test/otravuri/28.9e3.py`. Se rulează cu `scripts/otravuri-emulatoare.py`, în `firebase emulators:exec`.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/app/preferinteSincronizare.ts'

o('M01', S, "      if (legat?.uid === uid && legat.config === config) { porneste(); return; }",
  "      if (legat?.uid === uid && legat.config === config) return;", 'e2e',
  'setările cotelor legate deja: redeschiderea Setărilor nu mai citește contul')

SETURI = {}
E2E = ['test/e2e-emulator/setariCont.emulator.spec.ts']
GREP = {'M01': 'două browsere ale aceluiași cont: schimbarea ajunge pe celălalt'}
