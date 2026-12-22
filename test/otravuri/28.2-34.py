# Lista de otrăvuri a feliei 28.2↑-34: nodul ales al unealtei Noduri în grila proprietăților din Clasic (X / Y ale nodului
# și ale mânerelor, în coordonatele foii; „Scoate nodul”; doar în Clasic).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'src/app/Editare.tsx'
P = 'src/app/PanouProprietati.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.nod.spec.ts']

o('E01', P, "{alese.length === 1 && <div id=\"loc-prop-nod\" className=\"loc-prop-nod\" />}", "", 'e2e',
  'panoul nu pune locul nodului: grila n-are nodul ales')
o('E02', 'src/app/locClasic.ts', "const gasit = document.getElementById('loc-context') ? document.getElementById(id) : null;",
  "const gasit = document.getElementById(id);", 'e2e', 'nodul ales apare și în Insule (căutarea locului, mutată în 28.2↑-35)')
o('E03', E, "    const w = aplica(m, local);\n    const la = aplica(inv,", "    const w = local;\n    const la = aplica(inv,", 'e2e',
  'valoarea scrisă amestecă coordonatele elementului cu ale foii')
o('E04', E, "axa === 'x' ? { x: v, y: w.y } : { x: w.x, y: v }", "{ x: v, y: v }", 'e2e',
  'o valoare scrisă pe o axă o schimbă și pe cealaltă')
o('E05', E, "    const p = aplica(m, v.p);\n", "    const p = v.p;\n", 'e2e', 'X / Y arătate în coordonatele elementului, nu ale foii')
o('E06', E, "    const q = reale[k];\n      if (!q) return null;", "    const q = reale[k];\n      if (!q || k === 'inainte') return null;", 'e2e',
  'mânerul de după nu se arată')
o('E07', E, "parte === 'nod' ? mutaNod(c, ales.i, la) : mutaManer(c, ales.i, parte, la, false)", "mutaNod(c, ales.i, la)", 'e2e',
  'un mâner scris mută nodul în locul mânerului')
o('E08', E, "    const r = stergeNod(c, ales.i);\n    if (typeof r === 'string') {\n      setMotiv(t(`editare.noduri.${r}`));\n      return;\n    }\n    aplicaForma(r, elemente[ales.e]!.nod);\n    setAles(null);",
  "    const r = stergeNod(c, ales.i);\n    if (typeof r === 'string') return;\n    aplicaForma(r, elemente[ales.e]!.nod);\n    setAles(null);", 'e2e',
  '„Scoate nodul” tace la refuz')
