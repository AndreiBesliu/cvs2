# Lista de otrăvuri a feliei 20.1↑j-2 (ascunsul pe benzi, cu bucățile rețelei; ADR 0350, ADR 0393), 14.12.2026, alese de
# autor. Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


IM = 'src/app/inaccesibileModel.ts'
CM = 'src/jobs/calculModel.ts'

o('K00', IM, "  const bucati = imp.benzi, cutieIntreaga = { min: imp.min, marime: imp.marime };",
  "  const bucati = imp.benzi,  cutieIntreaga = { min: imp.min, marime: imp.marime };", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('K01', IM, "retea: bucati[j0 / RANDURI_ASCUNSE]!, asezare: f.asezare, celula: f.celula, j0, j1, cutie: cutieIntreaga },",
  "retea: bucati[j0 / RANDURI_ASCUNSE]!, asezare: f.asezare, celula: f.celula, j0, j1 },", 'unit', 'banda fără cutia rețelei întregi')
o('K02', IM, "retea: bucati[j0 / RANDURI_ASCUNSE]!,", "retea: bucati[0]!,", 'unit', 'toate benzile primesc bucata primei')
o('K03', IM, "  if (imp.nx !== nx || imp.ny !== ny || imp.benzi.length !== nb) {", "  if (imp.nx !== nx || imp.ny !== ny) {", 'unit', 'benzile lipsă nu se văd')
o('K04', IM, "  if (!imp.ok) throw new Error(`workerul a refuzat împărțirea (${imp.motiv})`);", "  if (!imp.ok) return null;", 'unit', 'refuzul împărțirii, tăcut')
o('K05', CM, "cutie = (c.tip === 'camp' || c.tip === 'ascunse') && c.cutie !== undefined ? c.cutie : cutieAsezata(c.retea, p);",
  "cutie = c.tip === 'camp' && c.cutie !== undefined ? c.cutie : cutieAsezata(c.retea, p);", 'unit', 'workerul ignoră cutia la ascuns')
o('K06', IM, "  const nb = Math.ceil(ny / RANDURI_ASCUNSE);", "  const nb = Math.floor(ny / RANDURI_ASCUNSE);", 'unit', 'numărul benzilor rotunjit în jos')

SETURI = {
    'unit': ['test/unit/inaccesibile.model.test.ts'],
}
E2E = []
