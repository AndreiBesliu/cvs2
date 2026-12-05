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
J = 'src/cam/job.ts'
PP = 'src/app/PanouProprietati.tsx'

o('E00', CM, "    if (!retea) return null;", "    if (!retea)  return null;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('E01', CM, "      v.set(r.v, nx * j0);", "      v.set(r.v.subarray(nx), nx * j0);", 'unit', 'câmpul pierde un rând din fiecare bandă')
o('E02', CM, "      { tip: 'camp', retea, asezare: f.asezare, celula: f.celula, j0, j1 }",
  "      { tip: 'camp', retea, asezare: {}, celula: f.celula, j0, j1 }", 'unit', 'câmpul fără așezarea modelului')
o('E03', CM, "    const octeti = await citeste(f.retea).catch(() => null), retea = octeti ? reteaDinOcteti(octeti) : null;",
  "    const octeti = await citeste(f.retea).catch(() => null), retea = octeti ? new Float32Array(octeti.buffer.slice(8)) : null;", 'unit',
  'octeții stricați trecuți drept rețea')
o('E04', AE, "  const harti = hartiFinisare(doc, 0), modele = modeleFinisare(doc, 0).length > 0;",
  "  const harti = hartiFinisare(doc, 0), modele = false;", 'e2e', 'exportul nu aduce câmpurile modelelor')
o('E05', R, "  const de3d = elemente.filter((e) => e.forma.tip === 'relief' || e.forma.tip === 'model'), reliefuri = de3d.map((e) => e.nod);",
  "  const de3d = elemente.filter((e) => e.forma.tip === 'relief'), reliefuri = de3d.map((e) => e.nod);", 'unit', 'modelul fără rolurile reliefului')
o('E06', EC, "    const celula = e && (e.forma.tip === 'relief' || e.forma.tip === 'model') ? e.forma.celula",
  "    const celula = e && e.forma.tip === 'relief' ? e.forma.celula", 'e2e', 'rândul exportului fără celula modelului')
# După recenzie (rularea 47527826310): grila din rețea, răspunsul verificat, memoria, anularea, motivul, numele rolului.
o('E07', CM, "  const { nx, ny } = grilaModel(cutie.marime, f.celula);", "  const { nx, ny } = grilaModel(f.marime, f.celula);", 'unit',
  'grila din `marime` a documentului, nu din rețea')
o('E08', CM, "      if (r.nx !== nx || r.ny !== ny || r.j0 !== j0 || r.j1 !== j1 || r.v.length !== nx * (j1 - j0)) {",
  "      if (r.nx !== nx || r.j0 !== j0 || r.j1 !== j1) {", 'unit', 'răspunsul cu alt `ny` sau alte valori trece')
o('E09', CM, "  const cheie = cheieCampModel(f), tinuta = MEMORIE.get(cheie);", "  const cheie = cheieCampModel(f), tinuta = undefined as Intrare | undefined;", 'unit',
  'fără memorie')
o('E10', CM, "      const r = await cere({ tip: 'camp', retea, asezare: f.asezare, celula: f.celula, j0, j1 }, { semnal });",
  "      const r = await cere({ tip: 'camp', retea, asezare: f.asezare, celula: f.celula, j0, j1 }, {});", 'unit', 'semnalul nu ajunge la worker')
o('E11', CM, "    return { motivCamp: eroareInMotiv(e) };", "    return { camp: { nx, ny, v } };", 'unit', 'workerul căzut lasă un câmp gol, fără motiv')
o('E12', CM, "    if (r !== null && 'camp' in r) pastreazaInMemorie(cheie, r.camp.v.byteLength);\n    else if (MEMORIE.get(cheie) === x) MEMORIE.delete(cheie);",
  "    if (r !== null && 'camp' in r) pastreazaInMemorie(cheie, r.camp.v.byteLength);", 'unit', 'un motiv rămâne în memorie (nu se mai încearcă)')
o('E13', CM, "        x.anulare.abort();\n        if (MEMORIE.get(cheie) === x) MEMORIE.delete(cheie);", "        x.anulare.abort();", 'unit',
  'un calcul anulat rămâne în memorie')
o('E14', J, "      if (x && 'motivCamp' in x) return", "      if (x && 'motivCampX' in x) return", 'unit', 'lucrarea nu spune motivul câmpului')
o('E15', R, "  const modele = de3d.length > 0 && de3d.every((e) => e.forma.tip === 'model');",
  "  const modele = de3d.length > 0;", 'unit', 'relieful numit și el „Model 3D”')
o('E16', PP, "  const peModele = piese.length > 0 && piese.every(doarModele);", "  const peModele = false;", 'e2e', 'panoul nu spune „Model 3D”')
o('E17', AE, "    if (semnal?.aborted || (e instanceof Error && e.name === 'ModelAnulat')) throw new CalculAnulat();", "    if (false) throw new CalculAnulat();",
  'unit', 'anularea câmpului nu devine `CalculAnulat`')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/model3d.campuri.test.ts', 'test/unit/model3d.program.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.spec.ts', '-g', 'se taie']
