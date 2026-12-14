# Lista de otrăvuri a feliei 20.1↑h (fișa plăcii 20, a modelelor 3D; ADR 0350 §4, §8, întrebarea 8a), 14.12.2026, alese de
# autor: documentul plăcii (adaosul, pașii, freza finisării, unghiul liniilor, Z0) și locuri din cusătura câmpului unui model
# în CAM (`src/cam/modelCam.ts`: vârful la față, celula). Fiecare trebuie prinsă de cotele prezise de oracolul simulării
# (setul „placa20”, pe exportul proaspăt), nu de proba de aur, care cade la orice schimbare a programelor. Plus un martor,
# care nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'test/placi/placa-20/genereaza.ts'
MC = 'src/cam/modelCam.ts'

o('H00', PG, "export const BAZA = 'placa-20';", "export const BAZA = 'placa-20';\nconst NEFOLOSIT = 1;", 'placa20',
  'martorul: o constantă nefolosită (trebuie să scape)')
o('H01', PG, 'export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;',
  'export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.3, unghi: 0 } as const;', 'placa20',
  'adaosul 0,3 în loc de 0,5: terasele și baza după T1 cu 0,2 mai jos')
o('H02', PG, 'export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;',
  'export const DEGROSARE = { pas: 4, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;', 'placa20',
  'degroșarea în trepte de 4: intră mai adânc decât pasul plăcii')
o('H03', PG, 'export const FINISARE = { pas: 3, pasLateral: 1.5, unghi: 0 } as const;',
  'export const FINISARE = { pas: 3, pasLateral: 2, unghi: 0 } as const;', 'placa20',
  'liniile finisării la 2 mm: creasta 0,172, nu 0,095')
o('H04', PG, "export const FREZA_FINISARE: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } };",
  "export const FREZA_FINISARE: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6 };", 'placa20',
  'finisarea cu freza plată: fără creastă pe terase, cu trepte pe flancul semisferei')
o('H05', PG, 'export const FINISARE = { pas: 3, pasLateral: 1.5, unghi: 0 } as const;',
  'export const FINISARE = { pas: 3, pasLateral: 1.5, unghi: 90 } as const;', 'placa20',
  'liniile finisării pe Y: pe flanc, în lungul X, creasta crește cu panta')
o('H06', PG, "export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' };",
  "export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'jos', strategieScula: 'fisiere-separate' };", 'placa20',
  'Z0 pe fața de jos a foii: adâncimile urcă cu 18')
o('H07', MC, '  const dz = planZero !== undefined ? -planZero : -top, z = new Float64Array(n);',
  '  const dz = planZero !== undefined ? -planZero : -top - 0.2, z = new Float64Array(n);', 'placa20',
  'modelul coborât cu 0,2 sub față: vârfurile tăiate, terasele mai adânci')
o('H08', MC, '    nx: c.nx, ny: c.ny, celula: celula * s, z, conservativ: true,',
  '    nx: c.nx, ny: c.ny, celula: celula * s * 1.02, z, conservativ: true,', 'placa20',
  'celula câmpului cu 2 % mai mare: modelul întins, terasele și sfera mutate față de rețea')


# ---- Seturile ----
SETURI = {
    'placa20': ['test/unit/placa20.test.ts'],
    'placa20aur': ['test/unit/placa20.test.ts', 'test/unit/placa20.aur.test.ts'],
}
