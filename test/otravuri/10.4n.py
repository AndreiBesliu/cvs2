# Lista de otrăvuri a feliei 10.4↑n (raza din Automată; ADR 0330, cererea owner-ului din 05.12.2026), alese de autor:
# centrul și punctul de pe cerc (indicele, ordinea, raza, arcul, cutia) și ramura din unealtă (raza, ordinea capetelor).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/cote.ts'
U = 'src/app/Cote.tsx'

o('U01', M, "if (eCentru(a) && peArc(b)) return 0;", "if (eCentru(a) && peArc(b)) return 1;", 'unit', 'centrul întâi, dar indicele spune al doilea')
o('U02', M, "if (eCentru(b) && peArc(a)) return 1;", "", 'unit', 'doar cu centrul întâi (ordinea cealaltă nu mai dă raza)')
o('U03', M, "        if (Math.abs(Math.hypot(p.x - cerc.centru.x, p.y - cerc.centru.y) - cerc.raza) > tol) return false;\n", "", 'unit',
  'orice punct, nu doar de pe cerc')
o('U04', M, "return u <= Math.abs(cerc.baleiaj) + tol / cerc.raza || 2 * Math.PI - u <= tol / cerc.raza;", "return true;", 'unit',
  'pe arc: și restul cercului lui')
o('U05', M, "let u = sens * (Math.atan2(p.y - cerc.centru.y, p.x - cerc.centru.x) - cerc.start);",
  "let u = Math.atan2(p.y - cerc.centru.y, p.x - cerc.centru.x) - cerc.start;", 'unit', 'pe arc: sensul arcului uitat (un arc orar, citit trigonometric)')
o('U06', M, "if (!inCutie(a, 1e-6 * Math.max(1, k.maxX - k.minX)) && !inCutie(b, 1e-6 * Math.max(1, k.maxX - k.minX))) continue;",
  "continue;", 'unit', 'niciun element cercetat')
o('U07', M, "const eCentru = (p: Punct): boolean => Math.hypot(p.x - cerc.centru.x, p.y - cerc.centru.y) <= tol;",
  "const eCentru = (p: Punct): boolean => Math.hypot(p.x - cerc.centru.x, p.y - cerc.centru.y) <= cerc.raza;", 'unit',
  'centrul: orice punct din disc')
o('E01', U, "          if (k !== null) {\n            setPuse", "          if (k !== null && false) {\n            setPuse", 'e2e',
  'în browser: Automată nu mai dă raza (orizontala din captura owner-ului)')
o('E02', U, "capete: k === 0 ? [prim, c] : [c, prim], fix: 'raza'", "capete: [prim, c], fix: 'raza'", 'e2e',
  'în browser: cu punctul de pe cerc întâi, centrul rămâne al doilea (săgeata în centru)')
o('E03', U, "if (s.fel === 'automata' && n === 1 && !s.puse.fix && prim && legate) {", "if (s.fel !== 'masoara' && n === 1 && prim && legate) {", 'e2e',
  'în browser: și Orizontala aleasă anume devine rază')
o('E04', U, "const legate = !s.setari.comportament.legate || (prim?.legatura && c.legatura);", "const legate = true;", 'e2e',
  'în browser: raza și dintr-un capăt liber de pe cerc (Ctrl, pe contur), care nu urmează mutarea cercului (recenzia)')

SETURI = {'unit': ['test/unit/cote.rotire.test.ts']}
E2E = ['test/e2e/cote.cerc.spec.ts']
