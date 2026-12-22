# Lista de otrăvuri a feliei 28.2↑-40: reparațiile recenziei lui 28.2↑-35 și -37 (51057399355) și ce a ieșit la porțile
# lui -39 (bara selecției peste mânerul de rotire).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.nod.spec.ts', 'test/e2e/clasic.text.spec.ts', 'test/e2e/noduri.refuz.spec.ts',
       'test/e2e/bara.selectie.rotire.spec.ts']

o('R01', E, "const iAfisat = ales ? (tras && tras.e === ales.e ? tras.nod : ales.i) : -1;", "const iAfisat = ales ? ales.i : -1;", 'e2e',
  'cât tragi un mâner de pe arc, pânza evidențiază nodul cu indicele vechi')
o('R02', E, "const cls = ales && ales.e === e && iAfisat === k ? 'nod nod-ales' : 'nod';",
  "const cls = ales && ales.e === e && ales.i === k ? 'nod nod-ales' : 'nod';", 'e2e', 'nodul evidențiat, după indicele documentului')
o('R03', E, "const manere = caleAleasa && ales && tipAles !== null ? manereAfisate(caleAleasa, iAfisat) : null;",
  "const manere = caleAleasa && ales && tipAles !== null ? manereAfisate(caleAleasa, ales.i) : null;", 'e2e',
  'mânerele altui nod, cât tragi')
o('R04', 'src/app/grilaProprietati.css', "    flex-wrap: wrap;\n  }\n  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-text .butoane-retea > button {",
  "  }\n  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-text .butoane-retea > button {", 'e2e',
  'rândul de butoane al textului nu se rupe')
o('R05', E, "      const rez = s.aplicaForma(r, s.elemente[a.e]!.nod);\n      if (!rez.ok) {\n        setMotiv(t(rez.motiv));\n        return;\n      }",
  "      s.aplicaForma(r, s.elemente[a.e]!.nod);", 'e2e', 'Delete tace la refuzul documentului și pierde nodul ales')
o('R06', E, "      if (!rez.ok) {\n        setMotiv(t(rez.motiv));\n        return;\n      }\n      setAles(null);\n      setMotiv(null);\n    };",
  "      if (!rez.ok) {\n        setAles(null);\n        return;\n      }\n      setAles(null);\n      setMotiv(null);\n    };", 'e2e',
  'Delete lasă nodul neales la refuz (al doilea Delete ar ajunge la selecție)')
# R07 ținea cei 32 px din `Panza.tsx`; din 28.2↑-42, locul barei îl dă regula din `locBara.ts`: otrava, mutată acolo.
o('R07', 'src/canvas/locBara.ts', "const deasupra = cuRotire ? c.y0 - ROTIRE_PX - ETICHETA_PX - 4 : c.y0 - 10;", "const deasupra = c.y0 - 10;", 'e2e',
  'bara selecției, deasupra formei, acoperă mânerul de rotire')
