# Lista de otrăvuri a feliei 28.2↑-13 (recenzia lui 28.2↑-12, ADR 0254 §2, punctul 4), aleasă de autor: cât un meniu al
# barei e deschis, Escape și Enter sunt ale lui oriunde ar fi focusul, nu ale căii Pen.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BM = 'src/app/BaraMeniuri.tsx'
ED = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.meniuri.spec.ts', 'test/e2e/pen.spec.ts']

o('G01', ED, "      if (document.querySelector('.meniu-clasic[role=\"menu\"]') !== null) return;\n", "", 'e2e',
  'calea Pen ia Escape și Enter cât un meniu e deschis, cu focusul în afara lui')
o('G02', BM, "    window.addEventListener('keydown', tastaInAfara, true);\n", "", 'e2e',
  'bara nu ia la captură Escape și Enter cât un meniu e deschis, cu focusul în afara lui')
o('G03', BM, "      e.preventDefault();\n      e.stopImmediatePropagation();\n      if (e.key !== 'Escape') return;",
  "      e.preventDefault();\n      if (e.key !== 'Escape') return;", 'e2e',
  'Escape cu focusul în afara meniului îl închide, dar trece mai departe, la desen (unealta se schimbă)')
o('G04', BM, "      if (f instanceof Node && (bara.current?.contains(f) || meniu.current?.contains(f) || submeniu.current?.contains(f))) return;\n",
  "", 'e2e', 'cu focusul într-un rând, Escape și Enter sunt luate la captură: Enter nu mai rulează rândul, Escape închide tot')
o('G05', BM, "      if (deschisRef.current === null || (e.key !== 'Escape' && e.key !== 'Enter')) return;",
  "      if (e.key !== 'Escape' && e.key !== 'Enter') return;", 'e2e',
  'fără meniu deschis, bara ia Escape și Enter: calea Pen nu se mai termină cu Enter')
