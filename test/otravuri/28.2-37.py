# Lista de otrăvuri a feliei 28.2↑-37: reparațiile recenziei nodului ales în grila Clasicului (valoarea neconfirmată la o
# tragere, refuzul documentului în câmp, mânerul de pe arc, zecimalele).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.nod.spec.ts']

o('B01', E, "if (activ instanceof HTMLElement && activ.closest('[data-testid=\"prop-nod\"]')) activ.blur();", '', 'e2e',
  'câmpul deschis nu se confirmă la apăsare: valoarea scrisă se pierde')
o('B02', E, "      if (!cur || cur === x.orig) return;\n      x.orig = cur;", "      return;\n      x.orig = cur;", 'e2e',
  'tragerea ține calea dinaintea valorii confirmate și scrie peste ea')
o('B03', E, "aplica={(f, nod) => ruleaza('document.forma', { formaEditata: () => f, nodEditat: () => nod })}",
  "aplica={(f, nod) => { ruleaza('document.forma', { formaEditata: () => f, nodEditat: () => nod }); return { ok: true }; }}", 'e2e',
  'refuzul documentului apare ca reușită')
o('B04', E, "    return aplicaForma(parte === 'nod' ? mutaNod(c, ales.i, la) : mutaManer(c, ales.i, parte, la, false), elemente[ales.e]!.nod);",
  "    aplicaForma(parte === 'nod' ? mutaNod(c, ales.i, la) : mutaManer(c, ales.i, parte, la, false), elemente[ales.e]!.nod);\n    return { ok: true };",
  'e2e', 'câmpul nodului nu vede refuzul')
o('B05', E, "parte, baza: conv.cale, orig: c, inainte: a };\n          return;",
  "parte, baza: conv.cale, orig: c, inainte: a };\n          setAles({ e: a.e, i: conv.nod });\n          return;", 'e2e',
  'cât tragi un mâner de pe arc, grila caută nodul cu indicele căii convertite')
o('B06', E, 'valoare={valoareDerivata(valoare)} unitate="mm" semn', 'valoare={Math.round(valoare * 1000) / 1000} unitate="mm" semn', 'e2e',
  'X și Y ale nodului rotunjite la 0,001 mm')
