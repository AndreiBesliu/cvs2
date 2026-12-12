# Lista de otrăvuri a feliei 20.1↑g (rolul „Relief 3D” și pe modelele 3D, decizia owner-ului din 12.12), 12.12.2026, alese
# de autor. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PP = 'src/app/PanouProprietati.tsx'
XR = 'src/i18n/export.ro.ts'
CR = 'src/i18n/carcasa.ro.ts'

o('G00', PP, "  const numeRol = (r: Rol): string => t(`export.latura.${r}`);", "  const numeRol = (r: Rol): string =>  t(`export.latura.${r}`);",
  'e2e', 'martorul: un spațiu (trebuie să scape)')
o('G01', PP, "  const numeRol = (r: Rol): string => t(`export.latura.${r}`);",
  "  const numeRol = (r: Rol): string => t(r === 'relief3d' ? 'export.latura.finisare' : `export.latura.${r}`);", 'e2e',
  'pe un model, rolul are alt nume decât „Relief 3D”')
o('G02', CR, "(rolul „Relief 3D” din Tăierea)", "(rolul „Model 3D” din Tăierea)", 'e2e', 'nota din panou numește rolul vechi')
o('G03', XR, "  'export.latura.relief3d': 'Relief 3D (degroșare și finisare)',",
  "  'export.latura.relief3d': 'Relief 3D (degroșare și finisare)',\n  'export.latura.model3d': 'Model 3D (degroșare și finisare)',",
  'unit', 'cheia numelui aparte rămâne în dicționar')

SETURI = {
    'unit': ['test/unit/model3d.program.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.spec.ts']
