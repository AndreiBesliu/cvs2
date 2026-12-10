# Lista de otrăvuri a feliei 21.D↑d (partea ocolirii a plăcii 21; ADR 0395), 10.12.2026, alese de autor: documentul părții a
# doua (lungimea liberă, jgheabul, adaosul, frezele judecate), regulile din aplicație pe care le citește placa (marja mandrinei,
# ridicarea rotunjită în sus) și precizarea oracolului ocolirii găsită de placă (rotunjirea XY a postului pe o coborâre abruptă).
# Cele ale plăcii trebuie prinse de cotele prezise de oracolul simulării și de oracolul ocolirii (setul „placa”, pe exportul
# proaspăt), nu de proba de aur; cele ale oracolului, de proba lui (setul „oracol”). Plus un martor, care trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PO = 'test/placi/placa-21/ocolire.ts'
OR = 'test/oracles/ocolire.ts'

o('D00', PO, "export const BAZA_O = 'placa-21-ocolire';", "export const BAZA_O = 'placa-21-ocolire';\nconst NEFOLOSIT = 1;", 'placa',
  'martorul: o constantă nefolosită (trebuie să scape)')
o('D01', PO, 'export const LUNGIME = 10;', 'export const LUNGIME = 12;', 'placa',
  'frezele scoase 12: fundul la 11, nu la 9')
o('D02', PO, 'export const JGHEAB = { latime: 14, adancime: 14, centru: 30 } as const;',
  'export const JGHEAB = { latime: 14, adancime: 8, centru: 30 } as const;', 'placa',
  'jgheabul adânc de 8: mandrina nu atinge, nu e nimic de ocolit')
o('D03', PO, 'export const DEGROSARE_O = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;',
  'export const DEGROSARE_O = { pas: 3, pasLateral: 2.5, adaos: 1, unghi: 0 } as const;', 'placa',
  'adaosul 1: degroșarea ar lipsi cu 4, nu cu 4,5')
o('D04', PO, "export const FREZA_FINISARE_O: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' }, lungimeLibera: LUNGIME };",
  "export const FREZA_FINISARE_O: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } };", 'placa',
  'bila fără lungimea liberă: finisarea nu e judecată, nici ocolită, și coboară la 14')
o('D05', 'src/model/mandrina.ts', '  return { mandrina, motor: s.motor, marja: s.marja };', '  return { mandrina, motor: s.motor, marja: 0 };', 'placa',
  'marja mandrinei pierdută: fundul la 10, piulița lipită de față')
o('D06', 'src/sim/ocolire.ts', '    return { L: L > 1e-9 ? Math.ceil(L * ZECIMALE - 1e-9) / ZECIMALE : 0, parte: atins.L > 0 ? atins.parte : null };',
  '    return { L: L > 1e-9 ? Math.ceil(L * ZECIMALE - 1e-9) / ZECIMALE - 0.2 : 0, parte: atins.L > 0 ? atins.parte : null };', 'placa',
  'ridicarea cu 0,2 mai mică decât lipsa: mandrina tot atinge')
o('D07', OR, '        if (p[2] - zAziJos(t) < -tolZ) subTraseu.push', '        if (p[2] - zAzi(t) < -tolZ) subTraseu.push', 'oracol',
  'oracolul fără rotunjirea XY: semnalează coborârile abrupte tăiate în bucăți')
o('D08', OR, 'rotunjireXY = o.rotunjireXY ?? 0.0005 * Math.SQRT2;', 'rotunjireXY = o.rotunjireXY ?? 0.05;', 'oracol',
  'rotunjirea XY de 0,05: pe panta 50 iartă 2,5 mm, deci nu mai vede un punct cu 0,1 mm sub traseu')

SETURI = {
    'placa': ['test/unit/placa21.ocolire.test.ts'],
    'oracol': ['test/unit/ocolire.oracol.test.ts'],
}
