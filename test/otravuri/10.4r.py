# Lista de otrăvuri a feliei 10.4↑r (ADR 0331 §1, acceptat cu 1a–5a: cota conducătoare).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/coteConducere.ts'
COTE = 'src/app/Cote.tsx'
ED = 'src/app/Editare.tsx'

o('R01', M, "if (c.fel === 'orizontala') return { fel: 'muta', id: lb.instanta,",
  "if (c.fel === 'orizontala') return { fel: 'muta', id: la.instanta,", 'unit',
  'se mută forma capătului întâi, nu a celui de-al doilea')
o('R02', M, "(Math.sign(b.x - a.x) || 1) * d, dy: 0 }", "d, dy: 0 }", 'unit',
  'orizontala cu capătul al doilea la stânga: mutarea în sensul greșit')
o('R03', M, "dx: ((b.x - a.x) / v0) * d, dy: ((b.y - a.y) / v0) * d }", "dx: d, dy: 0 }", 'unit',
  'aliniata oblică: mutarea doar pe X')
o('R04', M, "if (la.instanta !== lb.instanta) {", "if (la.instanta !== '') {", 'unit',
  'pe aceeași formă: mutarea (nu schimbă nimic) în loc de întindere')
o('R05', M, "sx: peX ? s : 1, sy: peX ? 1 : s, ancora }", "sx: peX ? s : 1, sy: peX ? 1 : s, ancora: b }", 'unit',
  'întinderea din capătul al doilea, nu din primul')
o('R06', M, "if (!peX && !peY) return refuz('oblica');", "", 'unit',
  'aliniata oblică pe aceeași formă: întinsă pe Y, fără refuz')
o('R07', M, "if (elemente.length !== 1 || elemente[0]?.forma.tip !== 'cerc') return refuz('cerc');", "", 'unit',
  'raza pe un pătrat: scalarea lui, fără refuz')
o('R08', M, "  if (!liniara && c.fel !== 'raza' && c.fel !== 'diametru') return refuz('fel');\n  if (!Number.isFinite(v) || v <= 0) return refuz('valoare');", "  if (!liniara && c.fel !== 'raza' && c.fel !== 'diametru') return refuz('fel');\n  if (!Number.isFinite(v)) return refuz('valoare');", 'unit',
  'valoarea zero sau negativă: trece mai departe')
o('R09', M, "return ((intreg * jos + sus) * MM[unitate]) / jos;", "return ((intreg + sus) * MM[unitate]) / jos;", 'unit',
  'fracțiile inch citite greșit')
o('R10', COTE, "      if (s.unealta) { deschideCamp.current(sub.cota.id); return; }\n", "", 'e2e',
  'în browser: dublul clic în unealta Cote nu mai deschide câmpul')
o('R11', COTE, "if (e.key === 'Enter') { e.preventDefault(); aplicaCamp(); }", "if (e.key === 'Enter') { e.preventDefault(); }", 'e2e',
  'în browser: Enter nu aplică valoarea')
# R13 (Escape din câmp fără `stopPropagation`) a scăpat: tastele uneltei sar peste câmpuri (`closest('input, …')`), deci
# Escape nu ajunge la ele oricum. Practic echivalentă; scoasă.
o('R14', ED, "ruleaza('document.transforma', { transformare: () => r.t, selectie: () => [r.id] })",
  "ruleaza('document.transforma', { transformare: () => r.t })", 'e2e',
  'în browser: întinderea pe selecția de acum (cercul adăugat la urmă), nu pe instanța cotei')
o('R15', COTE, "conducatoare: conducatoare(d),", "conducatoare: true,", 'e2e',
  'în browser: „Schimbă valoarea…” activ și pe o cotă cu un capăt liber')

SETURI = {'unit': ['test/unit/cote.conducere.test.ts']}
E2E = ['test/e2e/cote.conducere.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): R08.
