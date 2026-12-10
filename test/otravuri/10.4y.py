# Lista de otrăvuri a feliei 10.4↑y (ADR 0331 §4, partea pură: cotele de poziție și „Cotează găurile”, fără schemă).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/model/cotePozitie.ts'

o('Z01', P, "return axa === 'x' ? p.x - zero.x : p.y - zero.y;", "return axa === 'x' ? p.x : p.y;", 'unit',
  'zero-ul ales nu se scade')
o('Z02', P, "if (!(l > s.gol)) return null;", "if (!(l > 0)) return null;", 'unit',
  'o linie cât golul se desenează')
o('Z03', P, "bucati = [[la(s.gol), la(l - 2 * j)], [la(l - 2 * j), la(l - j, u)], [la(l - j, u), capat]];",
  "bucati = [[la(s.gol), capat]];", 'unit',
  'cotul pierdut: linia oblică până la cifră')
o('Z04', P, "const j = Math.min(s.capat, (l - s.gol) / 3);", "const j = s.capat;", 'unit',
  'cotul nu se strânge pe o linie scurtă')
o('Z05', P, "const unghi = axa === 'x' ? 90 : 0;", "const unghi = 0;", 'unit',
  'cifra X orizontală')
o('Z06', P, "const baza = { x: centru.x - (sus.x * h) / 2, y: centru.y - (sus.y * h) / 2 };", "const baza = centru;", 'unit',
  'cifra nu e centrată pe linie')
o('Z07', P, "if (s.tip !== 'A') return null;", "if (s.tip !== 'A') continue;", 'unit',
  'un dreptunghi cu un arc sau orice contur trece drept cerc')
o('Z08', P, "if (!p || gauri.some((g) => Math.hypot(g.p.x - p.x, g.p.y - p.y) <= 1e-6)) continue;", "if (!p) continue;", 'unit',
  'cercurile concentrice dau două perechi')
o('Z09', P, "if (mut < 0) for (let k = s; k <= e; k++) loc[k]! += mut;", "", 'unit',
  'grupurile nu se trag înapoi spre punctele lor')
o('Z10', P, "if (g > 0) mut = Math.max(mut, loc[grupuri[g - 1]!.e]! + pas - loc[s]!);", "", 'unit',
  'un grup tras înapoi intră peste vecinul din stânga')
o('Z11', P, "const sus = Math.max(...gauri.map((g) => g.p.y + g.r)) + distanta;", "const sus = Math.max(...gauri.map((g) => g.p.y)) + distanta;", 'unit',
  'linia cotelor X trece prin cercul de sus')
o('Z12', P, "[...cote, ...noi].some((c) => axaPozitie(c) === axa && c.puncte?.length === 1", "[...cote, ...noi].some((c) => !!axaPozitie(c) && c.puncte?.length === 1", 'unit',
  'cota X a unui punct ascunde cota lui Y')
o('Z13', P, "ordine.forEach(({ i }, k) => { rez[i] = loc[k]!; });", "ordine.forEach((_, k) => { rez[k] = loc[k]!; });", 'unit',
  'locurile întoarse în ordinea sortată, nu a intrării')

SETURI = {'unit': ['test/unit/cote.pozitie.test.ts']}
E2E = []
