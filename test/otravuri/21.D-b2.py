# Lista de otrăvuri a gărzii din ocolire (ADR 0395, recenzia lotului, 14.12): după un capăt ridicat, o mutare neocolită de sub
# față nu coboară nejudecată în lemn (`src/sim/ocolire.ts`, 3c). Prinse de `ocolire.test.ts` (setul „s”). Plus un martor. Se
# rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/sim/ocolire.ts'

o('G00', S, 'const EPS_LEMN = 1e-4;', 'const EPS_LEMN = 1e-4;\nconst NEFOLOSIT_G = 1;', 's', 'martorul (trebuie să scape)')
o('G01', S, '    if (!doarSus && cz - z > 1e-12 && z < 0) {', '    if (false) {', 's',
  'garda scoasă: coborârea nejudecată trece')
o('G02', S, '    if (!doarSus && cz - z > 1e-12 && z < 0) {', '    if (!doarSus && cz - z > 1e-12) {', 's',
  'garda și deasupra feței: o legătură prin aer se refuză')
o('G03', S, '    if (!doarSus && cz - z > 1e-12 && z < 0) {', '    if (cz - z > 1e-12 && z < 0) {', 's',
  'garda și pe ridicarea de la capăt: programul cu „sus()” se refuză')
o('G04', S, "mutarea următoare (${operatie ?? 'fără operație'})", 'mutarea următoare', 's',
  'motivul fără operația care ar coborî')

SETURI = {
    's': ['test/unit/ocolire.test.ts'],
}
