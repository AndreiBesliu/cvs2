# Otrăvurile de pe emulatoare ale feliei 28.9↑e („Mașina mea” în cont, ADR 0295, alegerea 3b): trecerea din fundal, din modulul
# editării; legătura mașinii în Setări (starea, banda ciocnirii, alegerea); ascultarea schimbărilor; nota din fereastra
# exportului. Restul feliei: `test/otravuri/28.9e.py`. Se rulează cu `scripts/otravuri-emulatoare.py`, în `firebase emulators:exec`.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
U = 'src/app/Setari.tsx'
S = 'src/app/preferinteSincronizare.ts'
DE = 'src/ui/DialogExport.tsx'

o('M01', ED, "      import('./preferinteSincronizare.ts').then((m) => { m.legaMasinaMea(uidMasina, c); }, () => undefined);",
  "      void uidMasina;", 'e2e', 'fără trecerea din fundal: al doilea calculator primește mașina abia în Setări')
o('M02', U, "      {sincron ? <ContMasina m={sincron} /> : null}\n", "", 'e2e', 'Setări › Mașina mea nu spune starea legăturii')
o('M03', U, "data-buton=\"masina-cont-din-cont\" onClick={() => { m.alegeLaCiocnireaMasinii('cont'); }}",
  "data-buton=\"masina-cont-din-cont\" onClick={() => { m.alegeLaCiocnireaMasinii('aici'); }}", 'e2e',
  '„Ia-le pe cele din cont” păstrează cele de aici')
o('M04', S, "  asculta: (f) => { ascultaMasinaMea(f); },", "  asculta: () => undefined,", 'e2e',
  'o schimbare a mașinii nu mai pleacă în cont')
o('M05', DE, "{t(masinaInCont ? 'export.masina-mea.nota-cont' : 'export.masina-mea.nota')}", "{t('export.masina-mea.nota')}", 'e2e',
  'nota din fereastra exportului spune „în acest browser” și cu contul deschis')

SETURI = {}
E2E = ['test/e2e-emulator/masinaMeaCont.emulator.spec.ts']
T1 = 'două browsere ale aceluiași cont'
GREP = {'M01': T1, 'M02': T1, 'M03': T1, 'M04': T1, 'M05': T1}
