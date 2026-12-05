# Lista de otrăvuri a feliei 10.4↑n-2 (Shift dă aliniata și între centru și cerc; recenzia lui 10.4↑n, ADR 0330), alese de
# autor: ramura din `cotaInceputa` care lasă raza pusă de Automată să cedeze la Shift.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


U = 'src/app/Cote.tsx'

o('E01', U, "const fix = p.fix === 'raza' && fel === 'automata' && shift ? null : p.fix;", "const fix = p.fix;", 'e2e',
  'în browser: Shift nu mai dă aliniata între centru și cerc (raza rămâne)')
o('E02', U, "const fix = p.fix === 'raza' && fel === 'automata' && shift ? null : p.fix;",
  "const fix = p.fix === 'raza' && fel === 'automata' && !shift ? null : p.fix;", 'e2e',
  'în browser: Shift întors (fără Shift, felul după locul liniei în locul razei)')

SETURI = {}
E2E = ['test/e2e/cote.cerc.spec.ts']
