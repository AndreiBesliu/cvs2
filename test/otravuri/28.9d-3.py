# Lista de otrăvuri a feliei 28.9↑d-3 (mărunțișul recenziei lui 28.9↑d-2, ADR 0295), 19.12.2026, aleasă de autor: o citire a
# setărilor (`$$`) cerută într-o lucrare o refuză fluxul însuși, cu motivul lui (`manual-in-flux`, după „> $$” în jurnal), ca pe
# orice comandă a omului; refuzul general (`faza`) rămâne pentru citirea care n-ar putea pleca pe loc în afara lucrării. Regula
# refuzului stă o dată, în `refuzManual` (fluxul o folosește la evenimentul `manual`, sesiunea înaintea citirii). Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SE = 'src/machine/sesiune.ts'
FL = 'src/machine/flux.ts'

o('E01', SE, "    if (this.transport && refuzManual(f0, '$$') === null && !pleacaAcum(f0, '$$')) {",
  "    if (this.transport && !pleacaAcum(f0, '$$')) {", 'citire',
  'într-o lucrare, jurnalul spune refuzul general (`faza`), nu motivul fluxului (codul lui 28.9↑d-2)')
o('E02', FL, "  if (IN_FLUX.has(s.faza) || (s.faza === 'suspendat' && s.inZbor.length > 0)) return 'manual-in-flux';",
  "  if (IN_FLUX.has(s.faza)) return 'manual-in-flux';", 'flux',
  'în pauză, cu o linie a programului încă în drum, comanda omului intră în coadă (scăpată întâi; prinsă de proba nouă din sender.flux)')
o('E03', FL, "  if (IN_FLUX.has(s.faza) || (s.faza === 'suspendat' && s.inZbor.length > 0)) return 'manual-in-flux';",
  "  if (IN_FLUX.has(s.faza) || (s.faza === 'suspendat' && s.inZbor.length > 0)) return 'manual-invalid';", 'citire',
  'comanda dată în lucrare e spusă „linie greșită”, nu „așteaptă sfârșitul lucrării”')
o('E04', FL, "      if (cod !== null) { refuza(cod); break; }", "      if (cod === 'manual-invalid') { refuza(cod); break; }", 'flux',
  'fluxul pune în coadă o comandă a omului dată în lucrare')

SETURI = {'citire': ['test/unit/masina.citire.test.ts'], 'flux': ['test/unit/sender.flux.test.ts', 'test/unit/sender.sesiune.test.ts']}
E2E = []
