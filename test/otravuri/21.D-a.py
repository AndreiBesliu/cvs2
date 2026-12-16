# Lista de otrăvuri a feliei 21.D↑a (ADR 0395 §6): ce ar ajunge pe fiecare freză atinsă, în verdictul coliziunii (cât s-o
# scoți în plus din mandrină, cât de lung ar trebui tăișul). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


U = 'src/ui/propuneriColiziune.ts'
D = 'src/ui/DialogExport.tsx'

o('A00', U, 'export function propuneriLungime(', 'const NEFOLOSIT_A = 1;\nexport function propuneriLungime(', 'u', 'martorul (trebuie să scape)')
o('A01', U, 'Math.ceil(x * 10 - 1e-6) / 10', 'Math.round(x * 10) / 10', 'u', 'rotunjit la cel mai apropiat, nu în sus')
o('A02', U, 'Math.ceil(x * 10 - 1e-6) / 10', 'Math.ceil(x * 10) / 10', 'u', 'zgomotul calculului urcă la zecimea următoare')
o('A03', U, "    if (a.parte === 'coada') v.tais", "    if (a.parte === 'motorul') v.tais", 'u', 'motorul luat drept coadă')
o('A04', U, '    else v.scoate = Math.max(v.scoate, a.maxima.lipsa);', '    else v.scoate = a.maxima.lipsa;', 'u',
  'ultima lipsă, nu cea mai mare (mandrina și motorul)')
o('A05', U, '    if (a.parte === \'coada\') v.tais = Math.max(v.tais, a.maxima.lipsa);', '    if (a.parte === \'coada\') v.tais = a.maxima.lipsa;', 'u',
  'ultima lipsă a cozii, nu cea mai mare')
o('A06', U, '.sort((a, b) => a[0] - b[0])', '', 'u', 'frezele în ordinea atingerilor, nu a numerelor')
o('A07', U, 'v.tais = Math.max(v.tais, a.maxima.lipsa)', 'v.tais = Math.max(v.tais, (a as unknown as { prima: { lipsa: number } }).prima.lipsa)', 'u',
  'prima atingere, nu cea mai mare')
o('A08', D, "                  {propuneriLungime(coliziuni).map((pr) => (", "                  {propuneriLungime([]).map((pr) => (", 'e2e',
  'lista „Ce ar ajunge” goală în fereastră')
o('A09', D, "pr.scoate !== undefined ? 'export.coliziune.scoate' : 'export.coliziune.tais'", "pr.scoate !== undefined ? 'export.coliziune.tais' : 'export.coliziune.scoate'", 'e2e',
  'textul tăișului pe o freză doar scoasă')
o('A10', D, "n: String(pr.numar), x: text(pr.scoate ?? 0), y: text(pr.tais ?? 0),", "n: String(pr.numar), x: text(pr.tais ?? 0), y: text(pr.scoate ?? 0),", 'e2e',
  'valorile schimbate între ele în text')

SETURI = {
    'u': ['test/unit/coliziune.propuneri.test.ts'],
}
E2E = ['test/e2e/coliziune.export.spec.ts']
