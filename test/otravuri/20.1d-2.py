# Lista de otrăvuri a feliei 20.1↑d-2 (modelul 3D se taie din aplicație: câmpul pe firul principal, rolurile din Tăierea,
# rândurile exportului; ADR 0350 §4), 05.12.2026, alese de autor: `src/app/campuriModel.ts`, `src/ui/actiuniExportCalcul.ts`,
# `src/model/rol.ts`, `src/app/ExportConectat.tsx`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md),
# dintr-o clonă, după commit. Setul `e2e` cere build-ul (fereastra exportului și calculul din browser).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CM = 'src/app/campuriModel.ts'
AE = 'src/ui/actiuniExportCalcul.ts'
R = 'src/model/rol.ts'
EC = 'src/app/ExportConectat.tsx'

o('E00', CM, "    if (!retea) continue;", "    if (!retea)  continue;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('E01', CM, "    if (r.tip === 'camp' && r.ok) rez[cheieCampModel(f)] = { camp: { nx: r.nx, ny: r.ny, v: r.v } };",
  "    if (r.tip === 'camp' && r.ok) rez[cheieCampModel(f)] = { camp: { nx: r.nx, ny: r.ny - 1, v: r.v.slice(r.nx) } };", 'unit',
  'câmpul pierde un rând (banda cerută cu un rând mai puțin)')
o('E02', CM, "      { tip: 'camp', retea, asezare: f.asezare, celula: f.celula, j0: 0, j1: g.ny },",
  "      { tip: 'camp', retea, asezare: {}, celula: f.celula, j0: 0, j1: g.ny },", 'unit', 'câmpul fără așezarea modelului')
o('E03', CM, "    const octeti = await citeste(f.retea).catch(() => null), retea = octeti ? reteaDinOcteti(octeti) : null;",
  "    const octeti = await citeste(f.retea).catch(() => null), retea = octeti ? new Float32Array(octeti.buffer.slice(8)) : null;", 'unit',
  'octeții stricați trecuți drept rețea')
o('E04', AE, "  const harti = hartiFinisare(doc, 0), modele = modeleFinisare(doc, 0).length > 0;",
  "  const harti = hartiFinisare(doc, 0), modele = false;", 'e2e', 'exportul nu aduce câmpurile modelelor')
o('E05', R, "  const reliefuri = elemente.filter((e) => e.forma.tip === 'relief' || e.forma.tip === 'model').map((e) => e.nod);",
  "  const reliefuri = elemente.filter((e) => e.forma.tip === 'relief').map((e) => e.nod);", 'unit', 'modelul fără rolurile reliefului')
o('E06', EC, "    const celula = e && (e.forma.tip === 'relief' || e.forma.tip === 'model') ? e.forma.celula",
  "    const celula = e && e.forma.tip === 'relief' ? e.forma.celula", 'e2e', 'rândul exportului fără celula modelului')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/model3d.campuri.test.ts', 'test/unit/model3d.program.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.spec.ts', '-g', 'se taie']
