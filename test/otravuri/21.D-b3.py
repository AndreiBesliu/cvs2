# Lista de otrăvuri a gărzii din ocolire, cu condiția de sub față la loc (ADR 0395, recenzia reparațiilor lotului, 15.12,
# constatarea 2): ultima bucată a unei urcări din lemn până la față se ridică întreagă, deci tăierea se încheie cu freza
# deasupra feței (cz > z ≥ 0); garda nu refuză acolo, iar legătura coboară freza prin aer la față (`src/sim/ocolire.ts`, 3c).
# Prinse de `ocolire.test.ts` (setul „s”). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/sim/ocolire.ts'

o('Z00', S, 'const EPS_LEMN = 1e-4;', 'const EPS_LEMN = 1e-4;\nconst NEFOLOSIT_Z = 1;', 's', 'martorul (trebuie să scape)')
o('Z01', S, '    if (!doarSus && cz - z > 1e-12 && z < 0) {', '    if (!doarSus && cz - z > 1e-12) {', 's',
  'garda și deasupra feței: linia care continuă pe față după o urcare ridicată se refuză')
o('Z02', S, '    if (!doarSus && Math.abs(cz - z) > 1e-12) leagaZ(', '    if (false) leagaZ(', 's',
  'fără legătura pe Z: linia de pe față pleacă de la 0,5, nu de la față')
o('Z03', S, "plonjare > 0 ? plonjare : (mi.tip === 'rapida' ? 0 : mi.avans));", "mi.tip === 'rapida' ? 0 : mi.avans);", 's',
  'coborârea legăturii cu avansul mutării, nu cu plonjarea operației')

SETURI = {
    's': ['test/unit/ocolire.test.ts'],
}
