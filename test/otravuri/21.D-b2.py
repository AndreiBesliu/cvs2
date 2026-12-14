# Lista de otrăvuri a gărzii din ocolire (ADR 0395, recenzia lotului, 14.12): după un capăt ridicat, o mutare neocolită de sub
# față nu coboară nejudecată în lemn (`src/sim/ocolire.ts`, 3c). Prinse de `ocolire.test.ts` (setul „s”). Plus un martor. Se
# rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/sim/ocolire.ts'

o('G00', S, 'const EPS_LEMN = 1e-4;', 'const EPS_LEMN = 1e-4;\nconst NEFOLOSIT_G = 1;', 's', 'martorul (trebuie să scape)')
o('G01', S, '    if (!doarSus && cz - z > 1e-12) {', '    if (false) {', 's',
  'garda scoasă: coborârea nejudecată trece')
# „Garda și deasupra feței” nu e o otravă: deasupra feței ocolirea nu ridică nimic (nicio coliziune, niciun lemn lăsat peste
# față), deci cz > z doar sub față; condiția `z < 0`, încercată întâi, era practic echivalentă și a ieșit din cod.
o('G03', S, '    if (!doarSus && cz - z > 1e-12) {', '    if (cz - z > 1e-12) {', 's',
  'garda și pe ridicarea din același loc: operația următoare care începe ridicând freza se refuză')
o('G04', S, "mutarea următoare (${operatie ?? 'fără operație'})", 'mutarea următoare', 's',
  'motivul fără operația care ar coborî')

SETURI = {
    's': ['test/unit/ocolire.test.ts'],
}
