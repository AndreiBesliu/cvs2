# Lista de otrăvuri a feliei 10.4↑z-9 (ADR 0331 §1, „Cota conducătoare pe unghi”): rotirea formei laturii a doua.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/coteConducere.ts'
COTE = 'src/app/Cote.tsx'

o('A01', M, "const unghi = (phi < 0 ? -v : v) - phi;", "const unghi = v - phi;", 'unit',
  'sensul pierdut: un unghi orar se rotește spre partea cealaltă')
o('A02', M, "centru: { x: l.v.x, y: l.v.y } }", "centru: { x: 0, y: 0 } }", 'unit',
  'rotirea în jurul originii foii, nu a vârfului')
o('A03', M, "if (!Number.isFinite(v) || v <= 0 || v >= 180) return refuz('unghi');",
  "if (!Number.isFinite(v) || v <= 0) return refuz('unghi');", 'unit',
  'unghiul de 180° sau mai mare: trece mai departe')
o('A04', M, "  if (intai.some((x) => x?.instanta === rot)) return refuz('aceeasi');\n", "", 'unit',
  'latura a doua pe forma laturii întâi: o rotește cu totul, fără refuz')
o('A05', M, "if (!rot || (leg[3] && leg[3].instanta !== rot)) return refuz('aceeasi');",
  "if (!rot) return refuz('aceeasi');", 'unit',
  'latura a doua cu capetele pe două forme: rotește doar una')
o('A06', M, "const intai = puncte.length === 4 ? [leg[0], leg[1]] : [leg[1]];", "const intai = [leg[1]];", 'unit',
  'la patru puncte, vârful (punctul întâi) pe forma care se rotește nu mai e refuzat')
o('A07', M, "const s1 = c.linie?.s1 === -1 ? -1 : 1, s2 = c.linie?.s2 === -1 ? -1 : 1;\n  const u =",
  "const s1 = 1, s2 = 1;\n  const u =", 'unit',
  'semidreptele alese ignorate: suplementul rotit greșit')
o('A08', M, "  const m = Number(g[2] ?? 0), sec = Number((g[3] ?? '0').replace(',', '.'));",
  "  const m = Number(g[2] ?? 0), sec = 0;", 'unit',
  'secundele citite ca zero')
o('A09', M, "  if (!(m < 60) || !(sec < 60)) return null;\n", "", 'unit',
  'minutele sau secundele peste 60 primite')
o('A10', M, "  if (c.fel === 'unghi') return conducereUnghi(c, puncte, v);\n", "", 'unit',
  'unghiul refuzat ca înainte („fel”)')
# 3.Bs (23.12): mutată pe codul de azi (d5c8306d7: după rândul unghiului urmează acum cel al lungimii, deci rândul nu mai
# închide paranteza; otrava scoate rândul unghiului întreg).
o('A11', COTE, "  || (d.cota.fel === 'unghi' && (d.puncte.length === 3 || d.puncte.length === 4))\n", "", 'e2e',
  'în browser: „Schimbă valoarea…” rămâne oprit pe un unghi legat')
o('A12', COTE, "const v = d.cota.fel === 'unghi' ? valoareGrade(camp.text) : valoareScrisa(camp.text, s.setari.cifre.unitate);",
  "const v = valoareScrisa(camp.text, s.setari.cifre.unitate);", 'e2e',
  'în browser: unghiul scris citit ca mm (în inch, de 25,4 ori mai mare)')

SETURI = {'unit': ['test/unit/cote.conducere.unghi.test.ts', 'test/unit/cote.conducere.test.ts']}
E2E = ['test/e2e/cote.conducere.spec.ts']
