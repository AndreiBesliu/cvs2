# Lista de otrăvuri a feliei 16.B↑f (fișa plăcii etapei 16, placa 16; ADR 0306), 30.11.2026, alese de autor: documentul plăcii
# (rampa și pasul canelurii, capetele ei, jocul și forma rampei încrucișărilor, unghiul și fundul teșirii, banda, raza și sensul
# pernei) și regulile din CAM pe care le citește placa (rampa liniară, banda oprită a încrucișării, cota pe inel a teșirii, banda
# pernei). Fiecare trebuie prinsă de cotele prezise de oracolul simulării (setul „placa16”, pe exportul proaspăt), nu de proba
# de aur, care cade la orice schimbare a programelor. Plus un martor, care nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'test/placi/placa-16/genereaza.ts'

o('P00', PG, "export const BAZA = 'placa-16';", "export const BAZA = 'placa-16';\nconst NEFOLOSIT = 1;", 'placa16',
  'martorul: o constantă nefolosită (trebuie să scape)')
o('P01', PG, 'export const CANELURA = { x0: 20, x1: 110, y: 120, adancime: 3, pas: 1.5, lungimeRampa: 20 } as const;',
  'export const CANELURA = { x0: 20, x1: 110, y: 120, adancime: 3, pas: 1.5, lungimeRampa: 15 } as const;', 'placa16',
  'rampa canelurii de 15 în loc de 20: 2,03 la 10 de capăt, nu 1,53')
o('P02', PG, 'export const CANELURA = { x0: 20, x1: 110, y: 120, adancime: 3, pas: 1.5, lungimeRampa: 20 } as const;',
  'export const CANELURA = { x0: 20, x1: 110, y: 120, adancime: 3, pas: 3, lungimeRampa: 20 } as const;', 'placa16',
  'canelura dintr-o trecere de 3: bila intră în lemn mai adânc decât pasul plăcii (1,5)')
o('P03', PG, "canelura: { capete: 'amandoua', lungimeRampa: A.lungimeRampa, forma: 'liniar' }",
  "canelura: { capete: 'inceput', lungimeRampa: A.lungimeRampa, forma: 'liniar' }", 'placa16',
  'doar capătul de început în rampă: la x = 100, 3 în loc de 1,53')
o('P04', PG, "canelura: { capete: 'amandoua', lungimeRampa: A.lungimeRampa, forma: 'liniar' }",
  "canelura: { capete: 'amandoua', lungimeRampa: A.lungimeRampa, forma: 'lin' }", 'placa16',
  'rampa lină (sfertul de sinus) în loc de liniară: 2,12 la 10 de capăt')
o('P05', PG, 'export const INCRUCISARI = { x: 130, y: 90, latura: 50, adancime: 2, pas: 2, joc: 1, lungimeRampa: 5 } as const;',
  'export const INCRUCISARI = { x: 130, y: 90, latura: 50, adancime: 2, pas: 2, joc: 0.5, lungimeRampa: 5 } as const;', 'placa16',
  'jocul 0,5: linia de dedesubt se oprește la 4,5 de cruce, nu la 5')
o('P06', PG, "incrucisari: { joc: B.joc, lungimeRampa: B.lungimeRampa, forma: 'liniar' }",
  "incrucisari: { joc: B.joc, lungimeRampa: B.lungimeRampa, forma: 'lin' }", 'placa16',
  'rampa încrucișării lină: 1,41 la 7,5 de cruce, nu 1,00')
o('P07', PG, "tesire: { sectiune: { fel: 'v', unghi: 90 } }, fundPlat: { scula: { ...FREZA_PLATA }, pasLateral: C.pasLateralFund },",
  "tesire: { sectiune: { fel: 'v', unghi: 60 } }, fundPlat: { scula: { ...FREZA_PLATA }, pasLateral: C.pasLateralFund },", 'placa16',
  'peretele teșirii la 60° (30° de verticală): 1,73 la r = 24, nu 1,00')
o('P08', PG, "tesire: { sectiune: { fel: 'v', unghi: 90 } }, fundPlat: { scula: { ...FREZA_PLATA }, pasLateral: C.pasLateralFund },",
  "tesire: { sectiune: { fel: 'v', unghi: 90 } },", 'placa16',
  'teșirea fără fundul plat: V90 lasă creste pe fund, nu un fund plat la 2,5')
o('P09', PG, 'export const PERNA = { x: 120, y: 25, latime: 50, inaltime: 30, h: 3, raza: 3, margine: 12, pas: 1.5, pasLateral: 0.5, pasLateralFund: 2.4 } as const;',
  'export const PERNA = { x: 120, y: 25, latime: 50, inaltime: 30, h: 3, raza: 3, margine: 8, pas: 1.5, pasLateral: 0.5, pasLateralFund: 2.4 } as const;', 'placa16',
  'banda pernei de 8: marginea ei la x = 112, nu la 108')
o('P10', PG, 'export const PERNA = { x: 120, y: 25, latime: 50, inaltime: 30, h: 3, raza: 3, margine: 12, pas: 1.5, pasLateral: 0.5, pasLateralFund: 2.4 } as const;',
  'export const PERNA = { x: 120, y: 25, latime: 50, inaltime: 30, h: 3, raza: 2, margine: 12, pas: 1.5, pasLateral: 0.5, pasLateralFund: 2.4 } as const;', 'placa16',
  'muchia pernei cu raza 2: vertical până la 1, apoi sfertul de cerc')
o('P11', PG, "perna: { sens: 'ridicat', inaltime: 'distanta', margine: D.margine }",
  "perna: { sens: 'ridicat', inaltime: 'latime', margine: D.margine }", 'placa16',
  'înălțimea scalată pe lățime: muchia se întinde până la axă, insula nu mai e plată')
o('P12', 'src/cam/caneluraAdancime.ts', "const rampa = (t: number, forma: FormaRampa): number => (forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t);",
  "const rampa = (t: number, forma: FormaRampa): number => (forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t * t);", 'placa16',
  'rampa liniară devine pătratică: 0,75 la 10 de capăt')
o('P13', 'src/cam/incrucisari.ts', '  const R = w / 2 + param.joc + rd;', '  const R = w / 2 + param.joc;', 'placa16',
  'banda oprită fără jumătatea frezei de dedesubt: se oprește la 3 de cruce și intră în banda lărgită')
# P14 (inelele benzii pernei oprite cu o rază mai devreme) e echivalentă pe placa asta: freza plată taie toată banda, până la
# contur, deci inelele bilei de la marginea benzii nu schimbă lemnul. Scoasă; banda fără freza plată o judecă perna.program.test.ts.
o('P15', 'src/cam/tesire.ts', 'export const PRAG_COTA = 5e-4;', 'export const PRAG_COTA = 5e-2;', 'placa16',
  'cota pe inel lăsată până la 0,05 peste maxim: peretele teșirii și muchia pernei rămân mai sus decât ținta')

SETURI = {
    'placa16': ['test/unit/placa16.test.ts'],
}
