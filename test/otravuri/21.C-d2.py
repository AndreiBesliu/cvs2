# Lista de otrăvuri a feliei 21.C↑d-2 (fișa plăcii feliilor, placa 21; ADR 0394), 09.12.2026, alese de autor: documentul plăcii
# (cupola, precizia, pielea, găurile, pasul degroșării, pasul lateral al finisării) și regulile din CAM pe care le citește placa
# (fereastra feliei, adâncimea și planul zero ale operațiilor feliei, găurile de centrare, urechile conturului). Fiecare
# trebuie prinsă de cotele prezise de oracolul simulării (setul „placa21”, pe exportul proaspăt), nu de proba de aur, care
# cade la orice schimbare a programelor. Plus un martor, care nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'test/placi/placa-21/genereaza.ts'
FP = 'src/cam/feliiPiese.ts'

o('P00', PG, "export const BAZA = 'placa-21';", "export const BAZA = 'placa-21';\nconst NEFOLOSIT = 1;", 'placa21',
  'martorul: o constantă nefolosită (trebuie să scape)')
o('P01', PG, 'export const CUPOLA = { raza: 20, inaltime: 54, inele: 36, segmente: 96, x: 25, y: 25 } as const;',
  'export const CUPOLA = { raza: 20, inaltime: 56, inele: 36, segmente: 96, x: 25, y: 25 } as const;', 'placa21',
  'cupola înaltă de 56: patru felii, ultima de 2')
o('P02', PG, 'export const CUPOLA = { raza: 20, inaltime: 54, inele: 36, segmente: 96, x: 25, y: 25 } as const;',
  'export const CUPOLA = { raza: 21, inaltime: 54, inele: 36, segmente: 96, x: 25, y: 25 } as const;', 'placa21',
  'baza Ø42: platourile și funduri cu 2 mai late')
o('P03', PG, 'export const CELULA = 0.25;', 'export const CELULA = 0.5;', 'placa21',
  'precizia 0,5: câmpul conservativ mai gros, platourile și punctele de pe cupolă altele')
o('P04', PG, 'export const FELII = { grosime: 18, piele: 0.5, gauri: 6 } as const;',
  'export const FELII = { grosime: 18, piele: 1, gauri: 6 } as const;', 'placa21',
  'pielea de 1: în colțurile cutiei 17,0, nu 17,5')
o('P05', PG, 'export const FELII = { grosime: 18, piele: 0.5, gauri: 6 } as const;',
  'export const FELII = { grosime: 18, piele: 0.5, gauri: 8 } as const;', 'placa21',
  'găurile Ø8 (în elice): lângă gaură, la 3,3 de centru, nu mai e fața')
o('P06', PG, 'export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;',
  'export const DEGROSARE = { pas: 6, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;', 'placa21',
  'degroșarea în trepte de 6: freza plată intră în lemn mai adânc decât 3')
o('P07', PG, 'export const FINISARE = { pas: 3, pasLateral: 1.5, unghi: 0 } as const;',
  'export const FINISARE = { pas: 3, pasLateral: 1.5, unghi: 90 } as const;', 'placa21',
  'finisarea pe Y: platoul și punctele de pe cupolă ies altfel pe rândul prin centru')
o('P08', 'src/model/fereastraFelie.ts', '  return v === v ? Math.min(Math.max(v, f.jos), f.sus) - f.jos : 0;',
  '  return v === v ? Math.min(Math.max(v, f.jos), f.sus) - f.jos + 0.5 : 0;', 'placa21',
  'fereastra feliei ridicată cu 0,5: felia taie cu 0,5 mai puțin (platourile mai late, cupola mai sus)')
o('P09', FP, 'adancime: t - piele, [camp]', 'adancime: t, [camp]', 'placa21',
  'operațiile feliei până la fundul plăcii: fără piele, colțurile la 18')
o('P10', FP, 'planZero: t, margine', 'planZero: t - 1, margine', 'placa21',
  'planul zero al feliei cu 1 mai jos: felia taie cu 1 mai adânc, sub model')
o('P11', FP, 'gauri = [{ x: x0 - a, y: y0 - a }, { x: x1 + a, y: y1 + a }];',
  'gauri = [{ x: x0 - a, y: y0 - a }, { x: x1 + a, y: y0 - a }];', 'placa21',
  'a doua gaură de centrare în colțul dreapta-jos, nu pe diagonală')
# 3.Bs (23.12): mutată pe codul de azi (ac21cb8b1: numărul urechilor e constanta URECHI_FELIE, citită și de locurile alese
# ale urechilor, `urechiCareIncap`, și de operația conturului)
o('P12', FP, 'const URECHI_FELIE = 4;', 'const URECHI_FELIE = 3;', 'placa21',
  'trei urechi în loc de patru, pe fiecare contur exterior al feliei')
# 3.Bs (23.12): mutată pe codul de azi (ac21cb8b1: urechile au locuri alese, `mod: 'alese'`, cu grosimea pe același rând)
o('P13', FP, 'grosime: Math.min(2, t / 2), mod: \'alese\'', 'grosime: 0.4, mod: \'alese\'', 'placa21',
  'urechile de 0,4: mai subțiri decât pielea (azi au cât ea)')

SETURI = {
    'placa21': ['test/unit/placa21.test.ts'],
}
