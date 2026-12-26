# Lista de otrăvuri a feliei 28.9↑h-3 (audit R7, M3, M5, M6): textele ferestrei exportului, la zi.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/cam/celuleAliniate.ts'
D = 'src/ui/DialogExport.tsx'
SETURI = {'pas': ['test/unit/export.laZi.test.ts']}
E2E = ['test/e2e/export.laZi.spec.ts']

o('P01', C, "  if (q < 1 - 1e-9) return 'marit';", "  if (q < 1 - 1e-9) return 'jos';", 'pas', 'sub o celulă se spune „rotunjit în jos”')
o('P02', C, "  return Math.abs(q - Math.round(q)) <= 1e-9 ? 'exact' : 'jos';", "  return 'jos';", 'pas', 'multiplul exact cu paranteză')
o('P03', C, "  return Math.abs(q - Math.round(q)) <= 1e-9 ? 'exact' : 'jos';", "  return q === Math.round(q) ? 'exact' : 'jos';", 'pas',
  '0,3 / 0,1 luat drept rotunjit')
o('P04', D, "    if (scule.size > 1 && strategie === 'fisiere-separate') {\n      const nume", "    if (false) {\n      const nume", 'e2e',
  'RichAuto cu două freze: mereu CNCVS2.NC')
o('P05', 'src/ui/FisaOperatie.tsx', "g === 'gaurire' && !cuCiocanire ? 'export.grup.gaurire.text.elice' : undefined", "undefined", 'e2e',
  'găurirea pe elice explică ciocănirea')
o('P06', 'src/ui/FisaOperatie.tsx', "g === 'gaurire' && !cuCiocanire ?", "g === 'gaurire' ?", 'e2e', 'ciocănirea explicată ca elice')
