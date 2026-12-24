# Lista de otrăvuri a feliei 17.D↑c (partea laserului a plăcii 17; ADR 0390 §6) și a mărunțișurilor recenziei 47622009955,
# 06.12.2026, alese de autor: ordinea straturilor și a tăierii, culorile, stratul implicit al marcajului, geometria plăcii
# (generatorul), plus judecata probei din proba pe proprietăți (poligonul fără margine, cercul cu marginea înăuntru). Prinse de
# `placa17.laser.test.ts` (aurul, cititorul probei, cotele pe hârtie) și de `laser.test.ts`. Plus un martor. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LA = 'src/io/laser.ts'
SV = 'src/io/svgExport.ts'
GE = 'test/placi/placa-17/laser.ts'
LT = 'test/unit/laser.test.ts'

o('F00', LA, 'const EPS_T = 1e-12;', 'const EPS_T = 1e-12;\nconst NEFOLOSIT_F = 1;', 'u', 'martorul (trebuie să scape)')
o('F01', LA, '    .sort((x, y) => x.r - y.r || x.k - y.k).map((x) => x.e);', '    .sort((x, y) => y.r - x.r || x.k - y.k).map((x) => x.e);', 'u',
  'conturul piesei tăiat înaintea găurii și a fantei')
# 3.Bs (23.12): mutată pe codul de azi (e39e91687: `vectoriLaser` întoarce și `grupeUmplere`, gravarea umplută pe operație)
o('F02', LA, "  return { ...v, entitati: [...pe('GRAVARE'), ...pe('MARCARE'), ...taiere], grupeUmplere };",
  "  return { ...v, entitati: [...taiere, ...pe('GRAVARE'), ...pe('MARCARE')], grupeUmplere };", 'u', 'tăierea înaintea gravării și a marcării')
o('F03', LA, "  'profil-prin': 'TAIERE', profil: 'MARCARE', 'buzunar-prin': 'TAIERE', buzunar: 'GRAVARE',",
  "  'profil-prin': 'TAIERE', profil: 'TAIERE', 'buzunar-prin': 'TAIERE', buzunar: 'GRAVARE',", 'u', 'marcajul pe stratul tăierii')
o('F04', SV, "MARCARE: '#0000ff', TAIERE: '#ff0000',", "MARCARE: '#0000fe', TAIERE: '#ff0000',", 'u',
  'albastrul marcării, aproape de cel al paletei (LightBurn l-ar pune pe „cea mai apropiată”)')
o('F05', GE, '  fanta: { x: 65, y0: 10, y1: 30 },', '  fanta: { x: 65, y0: 20, y1: 30 },', 'u',
  'fanta pornește din latura piesei (generatorul nu mai e fișa)')
o('F06', LT, '    return par && d > 1e-6;', '    return par;', 'u', 'proba pe proprietăți: poligonul probei ia marginea drept înăuntru')
o('F07', LT, 'raza - Math.hypot(m.x - cx, m.y - cy) > 1e-6', 'raza - Math.hypot(m.x - cx, m.y - cy) > -1e-6', 'u',
  'proba pe proprietăți: cercul probei ia marginea drept înăuntru')

SETURI = {
    'u': ['test/unit/placa17.laser.test.ts', 'test/unit/laser.test.ts'],
}
E2E = []
