# Otrăvurile de pe emulatoare ale feliei 28.9↑e-2: trecerea la deschiderea Setărilor cu mașina legată deja (ADR 0295, alegerea
# 2a). Restul feliei: `test/otravuri/28.9e2.py`. Se rulează cu `scripts/otravuri-emulatoare.py`, în `firebase emulators:exec`.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/app/preferinteSincronizare.ts'

o('M01', S, "      if (legat?.uid === uid && legat.config === config) { porneste(); return; }",
  "      if (legat?.uid === uid && legat.config === config) return;", 'e2e',
  'legătura făcută deja de editare: deschiderea Setărilor nu mai citește contul')

SETURI = {}
E2E = ['test/e2e-emulator/masinaMeaCont.emulator.spec.ts']
GREP = {'M01': 'două browsere ale aceluiași cont'}
