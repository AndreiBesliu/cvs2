# Lista de otrăvuri a feliei 19.1↑k (fișa plăcii Reliefului 2, placa 19; ADR 0325 §1, §4, §7), 12.12.2026, alese de autor:
# documentul plăcii (adaosul, pașii, freza finisării, locul și formele reliefului, podeaua cu marginea „trece”, martorii, Z0,
# decuparea) și două locuri din CAM-ul reliefului (podeaua, ieșirea liniilor cu „trece”). Fiecare trebuie prinsă de cotele și
# volumele prezise de oracolul simulării (setul „placa19”, pe exportul proaspăt), nu de proba de aur, care cade la orice
# schimbare a programelor. Plus un martor, care nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'test/placi/placa-19/genereaza.ts'
RF = 'src/cam/reliefFinisare.ts'

o('K00', PG, "export const BAZA = 'placa-19';", "export const BAZA = 'placa-19';\nconst NEFOLOSIT = 1;", 'placa19',
  'martorul: o constantă nefolosită (trebuie să scape)')
o('K01', PG, 'export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;',
  'export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.3, unghi: 0 } as const;', 'placa19',
  'adaosul 0,3 în loc de 0,5: planul zero și platoul după T1 cu 0,2 mai jos')
o('K02', PG, 'export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;',
  'export const DEGROSARE = { pas: 4, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;', 'placa19',
  'degroșarea în trepte de 4: intră mai adânc decât pasul plăcii')
o('K03', PG, 'export const FINISARE = { pas: 3, pasLateral: 1, unghi: 0 } as const;',
  'export const FINISARE = { pas: 3, pasLateral: 2, unghi: 0 } as const;', 'placa19',
  'liniile finisării la 2 mm: creasta 0,172, nu 0,042')
o('K04', PG, "export const FREZA_FINISARE: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } };",
  "export const FREZA_FINISARE: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6 };", 'placa19',
  'finisarea cu freza plată: fără creastă, dar cu trepte pe cupolă și pe planul înclinat')
o('K05', PG, 'export const RELIEF = { latime: 72, inaltime: 40, celula: 0.25, x: 20, y: 30 } as const;',
  'export const RELIEF = { latime: 72, inaltime: 40, celula: 0.25, x: 21, y: 30 } as const;', 'placa19',
  'relieful mutat cu 1 mm pe X: vârful cupolei nu mai e unde spune fișa')
o('K06', PG, 'export const CUPOLA = { cx: 14.125, cy: 20.125, raza: 10, inaltime: 6 } as const;',
  'export const CUPOLA = { cx: 14.125, cy: 20.125, raza: 10, inaltime: 5.5 } as const;', 'placa19',
  'cupola înaltă de 5,5: vârful sub față, volumul mai mic')
o('K07', PG, 'export const MARTOR_C = { x: 128, y: 95, adancime: 1 } as const;',
  'export const MARTOR_C = { x: 128, y: 95, adancime: 2 } as const;', 'placa19',
  'martorul C golit 2 mm: C − A nu mai e stratul de 5 mm (14 400 mm³)')
o('K08', PG, 'export const GOLIRE = { peste: 3, pas: 3, pasLateral: 2.5 } as const;',
  'export const GOLIRE = { peste: 0, pas: 3, pasLateral: 2.5 } as const;', 'placa19',
  'buzunarul martorilor fără ieșire peste ei: colțurile lor rămân netăiate')
o('K09', PG, "      { ...fin, scula: { ...FREZA_FINISARE }, adancime: PLAN_ZERO, pas: FINISARE.pas,",
  "      { ...fin, scula: { ...FREZA_FINISARE }, adancime: FOAIA.grosime, pas: FINISARE.pas,", 'placa19',
  'podeaua finisării cât foaia: cu „trece”, la colțurile reliefului bila coboară prin foaie')
o('K10', PG, 'export const DECUPARE = { pas: 4.5, urechi: { numar: 4, latime: 6, grosime: 2 } } as const;',
  'export const DECUPARE = { pas: 6, urechi: { numar: 4, latime: 6, grosime: 2 } } as const;', 'placa19',
  'decuparea câte 6 mm pe trecere: peste pasul fișei')
o('K11', PG, "export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' };",
  "export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'jos', strategieScula: 'fisiere-separate' };", 'placa19',
  'Z0 pe fața de jos a foii: adâncimile urcă cu 18')
o('K12', RF, '  const podea = -o.adancime;', '  const podea = -o.adancime - 1;', 'placa19',
  'podeaua cu 1 mm sub adâncime: în jurul reliefului, sub planul zero')
o('K13', RF, "  const c = p.r.celula, h = p.h, E = o.margine === 'trece' ? o.freza.raza : 0;",
  "  const c = p.r.celula, h = p.h, E = 0;", 'placa19',
  'cu „trece”, liniile nu mai ies cu raza frezei: la marginea reliefului rămâne lemn peste planul zero')


# ---- Seturile ----
SETURI = {
    'placa19': ['test/unit/placa19.test.ts'],
    'placa19aur': ['test/unit/placa19.test.ts', 'test/unit/placa19.aur.test.ts'],
}
