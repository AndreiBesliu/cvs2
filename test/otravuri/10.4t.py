# Lista de otrăvuri a feliei 10.4↑t (ADR 0331 §3: „Cotează selecția” sare cotele care există deja).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/model/coteSelectie.ts'
C = 'src/app/Cote.tsx'

o('U01', S, "if (!exista(c, cote) && !exista(c, noi)) noi.push(c);", "noi.push(c);", 'unit',
  'cotele care există se pun din nou')
o('U02', S, "|| (acelasiCapat(a, q) && acelasiCapat(b, p));", ";", 'unit',
  'capetele în ordine inversă nu se recunosc')
o('U03', S, "if (x.fel !== c.fel ||", "if (", 'unit',
  'felul nu contează: o aliniată pe aceleași capete ascunde orizontala')
o('U04', S, "pa['fel'] === pb['fel'] && pa['k'] === pb['k'] && pa['q'] === pb['q'] && pa['i'] === pb['i'];", "true;", 'unit',
  'locul capătului nu contează (doar elementul)')
o('U05', S, "return !la && !lb && Math.abs(a.x - b.x) <= 1e-6", "return Math.abs(a.x - b.x) <= 1e-6", 'unit',
  'un capăt liber se potrivește cu unul legat din același punct')
o('U06', S, "return !la && !lb && Math.abs(a.x - b.x) <= 1e-6 && Math.abs(a.y - b.y) <= 1e-6;", "return false;", 'unit',
  'cotele cu capete libere se pun din nou')
o('U07', C, "setMotiv(t(deja ? 'editare.cote.motiv.selectie-cotata' : 'editare.cote.motiv.selectie'));", "setMotiv(t('editare.cote.motiv.selectie'));", 'e2e',
  'în browser: a doua oară, motivul vechi („nicio piesă nu are lățime”)')

SETURI = {'unit': ['test/unit/cote.selectie.test.ts']}
E2E = ['test/e2e/cote.serie.spec.ts']
