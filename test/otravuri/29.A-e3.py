# Lista de otrăvuri a feliei 29.A↑e-3 (reparațiile recenziei lui 29.A↑e-1: portalul pentru personal și un cont dezactivat,
# și textul întreg al plății eșuate după grație; ADR 0400), 08.12.2026, alese de autor. Prinse de `test/e2e-emulator/abonament.emulator.spec.ts`, cu
# `scripts/otravuri-emulatoare.py LISTA ID...` sub `firebase emulators:exec`. Plus un martor.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FA = 'src/app/PanouAbonament.tsx'
FP = 'src/app/abonamentPanou.ts'

o('P00', FA, "  const incercari = useRef(0);", "  const incercari = useRef(0);\n  const nefolositP = 1; void nefolositP;", 'e2e',
  'martorul (trebuie să scape)')
o('P01', FA, "        {r.portal ? (\n", "        {r.portal && ce !== 'nimic' ? (\n", 'e2e',
  'portalul ascuns la personal și la un cont dezactivat, cu client Stripe')
o('P02', FA, "        {r.portal ? (\n", "        {r.portal || ce === 'nimic' ? (\n", 'e2e',
  'portalul arătat la personal și dezactivat și fără client Stripe')
o('P03', FP, "  if (drept.plan === 'personal' || drept.plan === 'dezactivat') return 'nimic';\n", "", 'e2e',
  'personalul și un cont dezactivat pot cumpăra')
o('P04', FP, "          : traduce(l, 'abonament.plan.esuata-trecuta', { nivel });", "          : traduce(l, 'abonament.plan.esuata', { nivel, data: dataText(ab.perioadaPana, l) });", 'e2e',
  'după grație, linia spune tot „ține până pe”, cu sfârșitul perioadei')

SETURI = {}
E2E = ['test/e2e-emulator/abonament.emulator.spec.ts']
T = (E2E[0], 'nimic de cumpărat')
GREP = {'P00': T, 'P01': T, 'P02': T, 'P03': T, 'P04': (E2E[0], 'plata eșuată')}
