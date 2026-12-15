# Lista de otrăvuri a feliei 10.4↑z-10 (ADR 0331 §1, „Cota conducătoare pe lungime”): scalarea uniformă a formei.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/coteConducere.ts'
COTE = 'src/app/Cote.tsx'

o('L01', M, "  if (c.fel === 'lungime') return conducereLungime(c, puncte, v, lume);\n", "", 'unit',
  'lungimea refuzată ca înainte („fel”)')
o('L02', M, "return { fel: 'transforma', id: l.instanta, t: { fel: 'scalare', sx: s, sy: s, ancora } };",
  "return { fel: 'transforma', id: l.instanta, t: { fel: 'scalare', sx: s, sy: 1, ancora } };", 'unit',
  'scalarea doar pe X: arcul și latura verticală nu ajung la valoare')
o('L03', M, "    ancora = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };",
  "    ancora = { x: b.minX, y: b.minY };", 'unit',
  'conturul scalat din colț, nu din centru')
o('L04', M, "    const a = punctLoc(e, { fel: 'varf', k: l.loc.k }, l.n);",
  "    const a = punctLoc(e, { fel: 'varf', k: l.loc.k + 1 }, l.n);", 'unit',
  'latura scalată din capătul al doilea')
o('L05', M, "  const s = v / v0;\n  return { fel: 'transforma', id: l.instanta,",
  "  const s = v / 100;\n  return { fel: 'transforma', id: l.instanta,", 'unit',
  'factorul fără lungimea de acum')
o('L06', M, "  if (!Number.isFinite(v) || v <= 0) return refuz('valoare');\n  const [p] = puncte, l",
  "  const [p] = puncte, l", 'unit',
  'valoarea zero sau negativă: trece mai departe')
o('L07', COTE, "  || (d.cota.fel === 'lungime' && d.puncte.length === 1))", "  )", 'e2e',
  'în browser: „Schimbă valoarea…” rămâne oprit pe o lungime legată')

SETURI = {'unit': ['test/unit/cote.conducere.lungime.test.ts', 'test/unit/cote.conducere.test.ts']}
E2E = ['test/e2e/cote.conducere.spec.ts']
