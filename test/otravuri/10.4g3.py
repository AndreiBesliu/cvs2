# Lista de otrăvuri a feliei 10.4↑g-3 (dovada a două afirmații din ADR 0330, „Setările și ochiul cotelor cu mai multe file
# deschise”, 20.12.2026), aleasă de autor după recenzia lui 10.4↑g-2: stocarea golită în altă filă (`key: null`) dă
# implicitele, iar aceeași valoare nu redesenează nimic, în ambele depozite. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit. o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SC = 'src/app/setariCote.ts'
CV = 'src/ui/coteVedere.ts'

o('G01', SC, "  if (e.key !== CHEIE_SETARI_COTE && e.key !== null) return;", "  if (e.key !== CHEIE_SETARI_COTE) return;", 'unit',
  'stocarea golită în altă filă e ignorată: fila de aici ține setările cotelor de dinainte, nu implicitele')
o('G02', SC, "  if (acum !== null && textSetariCote(nou) === textSetariCote(acum)) return;\n", "", 'unit',
  'aceeași valoare scrisă de altă filă redesenează fereastra Setări și cotele de pe pânză')
o('G03', CV, "  if (e.key !== CHEIE_ASCUNSE && e.key !== null) return;", "  if (e.key !== CHEIE_ASCUNSE) return;", 'unit',
  'stocarea golită în altă filă e ignorată: ochiul cotelor ține foile ascunse de dinainte')
o('G04', CV, "  if (ascunse !== null && textAscunse(nou) === textAscunse(ascunse)) return;\n", "", 'unit',
  'aceeași listă de foi ascunse scrisă de altă filă redesenează lista și cotele de pe pânză')

SETURI = {'unit': ['test/unit/cote.setari.test.ts', 'test/unit/cote.panou.test.ts']}
E2E = []
