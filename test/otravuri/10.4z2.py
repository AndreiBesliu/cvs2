# Lista de otrăvuri a feliei 10.4↑z-2 (ADR 0332 §1: găurile numărate pe pânză, ca vedere).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


G = 'src/model/gauriNumarate.ts'
C = 'src/app/Cote.tsx'
S = 'src/app/setariCote.ts'

o('H01', G, "if (s.tip !== 'A') return null;", "if (s.tip !== 'A') continue;", 'unit',
  'un „D” (un arc și o linie) trece drept cerc')
o('H02', G, "`${Math.round(d * 100)}|", "`${d}|", 'unit',
  'diametrul fără toleranța de 0,01: Ø8,004 e alt grup')
o('H03', G, "`${n.fel}|${Math.round(n.adancime * 1e6)}|${n.prin ? 1 : 0}`", "'cu'", 'unit',
  'tăierea ignorată: alte adâncimi în același grup')
o('H04', G, ".operatii.find((x) => x.noduri.includes(e.nod));", ".operatii[0];", 'unit',
  'cercul ia prima operație a piesei, chiar dacă nu-l cuprinde')
o('H05', G, "(b.centru.y > a.centru.y + 1e-9 || (Math.abs(b.centru.y - a.centru.y) <= 1e-9 && b.centru.x < a.centru.x) ? b : a)",
  "(b.centru.y > a.centru.y + 1e-9 ? b : a)", 'unit',
  'la aceeași înălțime, nu cel mai din stânga')
o('H06', G, "(b.centru.y > a.centru.y + 1e-9 ||", "(b.centru.y < a.centru.y - 1e-9 ||", 'unit',
  'cel mai de jos, nu cel mai de sus')
o('H07', 'src/app/textNote.ts', "const n = g.cercuri.length > 1 ?", "const n = g.cercuri.length > 0 ?", 'e2e',
  'în browser: „1×” la un singur cerc')
o('H08', C, "const c = g.ales.centru, r = g.ales.raza, u = Math.SQRT1_2, h = stil.inaltime;",
  "const c = g.ales.centru, r = 0, u = Math.SQRT1_2, h = stil.inaltime;", 'e2e',
  'în browser: săgeata pleacă din centru, nu din cerc')
# 3.Bs (23.12): mutată pe codul de azi (46325e152: după `gauri` urmează acum `alege` în implicitele comportamentului).
o('H09', S, "note: false, gauri: false, alege", "note: false, gauri: true, alege", 'e2e',
  'în browser: găurile numărate pornite implicit')

SETURI = {'unit': ['test/unit/gauri.numarate.test.ts']}
E2E = ['test/e2e/gauri.numarate.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): H07.
