# Lista de otrăvuri a feliei 29.A↑e-2, partea din browser fără emulatoare (butoanele oprite de plan duc în panoul
# abonamentului, ADR 0400 §D 11), 08.12.2026, alese de autor. Prinse de `test/e2e/cont.spec.ts` (setul „e2e”, cu
# `scripts/otravuri.py LISTA e2e`). Plus un martor. Se rulează din rădăcina unei clone, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FAPP = 'src/app/App.tsx'
FM = 'src/app/PanouMasina.tsx'
FD = 'src/ui/DialogExport.tsx'

o('L00', FM, "import { cereAbonamentul }", "const NEFOLOSIT_L = 1;\nimport { cereAbonamentul }", 'e2e', 'martorul (trebuie să scape)')
o('L01', FAPP, "s.motiv === 'motiv.fara-capabilitate' && contDeschis !== null", "s.motiv === 'motiv.nimic' && contDeschis !== null", 'e2e',
  'exportul oprit de plan n-are drum spre abonament')
o('L02', FD, '<button type="button" data-testid="export-abonament" onClick={onAbonament}>', '<button type="button" data-testid="export-abonament">', 'e2e',
  'butonul exportului nu face nimic')
o('L03', FM, "          {faraSender ? (\n            <p key={refuzPlan} className=\"masina-fara-plan\"", "          {!faraSender ? (\n            <p key={refuzPlan} className=\"masina-fara-plan\"", 'e2e',
  'nota senderului apare pe planul care îl are, nu pe cel care nu')
o('L04', FAPP, "    const cere = (): void => { if (contTinut() !== null) deschideAbonamentul(); };", "    const cere = (): void => undefined;", 'e2e',
  'cererea senderului nu e ascultată')

SETURI = {}
E2E = ['test/e2e/cont.spec.ts']
