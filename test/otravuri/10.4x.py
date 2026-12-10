# Lista de otrăvuri a feliei 10.4↑x (ADR 0331 §5: aria, perimetrul și cutia în Măsoară).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/masuraForma.ts'
D = 'src/model/desenCota.ts'
C = 'src/app/Cote.tsx'

o('Y01', M, "s += (adancime % 2 === 0 ? 1 : -1) * Math.abs(arieCuSemn(c));", "s += Math.abs(arieCuSemn(c));", 'unit',
  'găurile adunate, nu scăzute')
o('Y02', M, "if (cea && cea.aria <= aria) continue;", "if (cea) continue;", 'unit',
  'prima piesă, nu cea mai mică')
o('Y03', M, "if (!k.inchis) continue;", "", 'unit',
  'și căile deschise intră în regiune')
o('Y04', M, "perimetru: k.reduce((s, c) => s + lungimeCurba(c), 0)", "perimetru: lungimeCurba(k[0]!)", 'unit',
  'perimetrul fără găuri')
o('Y05', M, "const adancime = contururi.filter((x) => x !== c && inRegiune(p, [x])).length;", "const adancime = contururi.indexOf(c);", 'unit',
  'adâncimea după ordine, nu după cuprindere')
o('Y06', D, "const k = MM_PE_UNITATE[u] ** 2,", "const k = MM_PE_UNITATE[u],", 'unit',
  'aria împărțită la unitate, nu la pătratul ei')
o('Y07', C, "if ((!tl || tl.fel === 'grila') && !segmentLa(w) && !e.altKey", "if ((!tl || tl.fel === 'grila') && !segmentLa(w)", 'e2e',
  'în browser: Alt nu mai pune un punct liber în formă')
o('Y08', C, "if ((!tl || tl.fel === 'grila') && !segmentLa(w) && !e.altKey", "if ((!tl || tl.fel === 'grila') && !e.altKey", 'e2e',
  'în browser: un clic pe latură arată aria (unghiul dintre laturi se pierde)')
o('Y09', C, "        if (s.formaM) { ia(); setFormaM(null); return; }\n", "", 'e2e',
  'în browser: Escape nu șterge aria')

SETURI = {'unit': ['test/unit/cote.arie.test.ts']}
E2E = ['test/e2e/cote.serie.spec.ts', 'test/e2e/cote.masura.unghi.spec.ts']
