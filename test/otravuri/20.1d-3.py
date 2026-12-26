# Lista de otrăvuri a feliei 20.1↑d-3 (modelul 3D în vederea 3D, „Modelul / Tăiat”, ADR 0350 §8; plus cele două mărunțișuri
# din recenzia lui d-2), 05.12.2026, alese de autor: `src/app/modelVedere3d.ts`, `src/app/Vedere3D.tsx`,
# `src/app/campuriModel.ts`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după
# commit. Setul `e2e` cere build-ul (vederea 3D în Edge, cu WebGL2).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MV = 'src/app/modelVedere3d.ts'
V = 'src/app/Vedere3D.tsx'
CM = 'src/app/campuriModel.ts'

o('M00', MV, "  let varf = -Infinity, jos = Infinity;", "  let varf = -Infinity,  jos = Infinity;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('M01', MV, "      if (x > z[t]!) z[t] = x;", "      z[t] = x;", 'unit', 'textura redusă cu ultima valoare a blocului, nu cu maximul')
o('M02', MV, "susFloat32((v === v ? v : 0) * s)", "susFloat32(v * s)", 'unit', 'celulele fără rețea rămân NaN')
o('M03', MV, "susFloat32((v === v ? v : 0) * s)", "susFloat32(v === v ? v : 0)", 'unit', 'înălțimile fără scara elementului')
o('M04', MV, "susFloat32((v === v ? v : 0) * s)", "(v === v ? v : 0) * s", 'unit', 'înălțimile rotunjite oricum la Float32 (și în jos)')
o('M05', MV, "  const k = factorModel(c.nx, c.ny, maxim),", "  const k = factorModel(c.nx, c.ny),", 'unit', 'factorul fără latura plăcii video')
o('M06', V, "    if (e.forma.tip !== 'model') return [];", "    return [];", 'e2e', 'modelele nu intră în vederea modelului')
o('M07', V, "s: Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) }];", "s: 1 }];", 'e2e', 'scara elementului nu ajunge la înălțimi')
# Mutată pe codul lui 20.1↑d-4 (alegerea locurilor de încărcat, în `deIncarcat`).
o('M08', MV, "return r.fel === 'model' && (m.s !== (r.s ?? 1) || m.lipsa", "return r.fel === 'model' && (m.lipsa", 'unit',
  'o scalare cu vederea deschisă nu face din nou textura')
o('M09', V, "        forma: f, nx: 0, ny: 0, celula: f.celula, s, lipsa: c === null,", "        forma: f, nx: 0, ny: 0, celula: f.celula, s, lipsa: false,", 'e2e',
  'rețeaua lipsă nu e spusă')
o('M10', V, "    : stareModel.fel === 'lipsa' ? t(lipsaRetea ? 'editare.3d.model.lipsa-retea' : 'editare.3d.model.lipsa')",
  "    : stareModel.fel === 'lipsa' ? t('editare.3d.model.lipsa')", 'e2e', 'rețeaua lipsă spusă ca straturile unui relief')
o('M11', V, "  const cuModele = reliefuri.some((r) => r.fel === 'model');", "  const cuModele = false;", 'e2e', 'starea nu numește modelele 3D')
o('M12', V, "lipsa: false, k: x.k, chei: ['camp'],", "lipsa: false, k: x.k, chei: [],", 'e2e', 'modelul încărcat nu intră în adâncimea din stare')
o('M13', V, "      for (const { r, sm } of lista) grila(plan, [1, 1], [0, 0, sm.nx * sm.celula, sm.ny * sm.celula], 0, { mt: r.matrice, exact: true });",
  "      for (const { r } of lista) grila(plan, [1, 1], [0, 0, 0, 0], 0, { mt: r.matrice, exact: true });", 'e2e',
  'golul modelului din fața plăcii lipsește (fața îl acoperă)')
o('M14', V, "    urcate.current += 1;\n    versiune.current += 1;\n  }", "    versiune.current += 1;\n  }", 'e2e', 'textura modelului nu se numără')
# Mărunțișurile din recenzia lui d-2.
o('M15', CM, "  const opreste = (m: string): void => { if (motiv === null) motiv = m; oprire.abort(); };",
  "  const opreste = (m: string): void => { if (motiv === null) motiv = m; };", 'unit', 'după o bandă căzută, cele pornite nu se opresc')
o('M16', CM, "    while (!oprire.signal.aborted && urmatoarea < benzi.length) {", "    while (urmatoarea < benzi.length) {", 'unit',
  'după o bandă căzută, celelalte benzi se cer mai departe')
# 3.Bs (23.12): mutată pe codul de azi (9b89b9836: cererea benzii e pe două rânduri, cu bucata transferată, `transfera: true`)
o('M17', CM, "{ semnal: oprire.signal, transfera: true },", "{ semnal, transfera: true },", 'unit',
  'benzile pornite nu primesc oprirea calculului, doar anularea apelantului')
o('M18', CM, "  if (semnal.aborted) throw new ModelAnulat();\n  if (motiv !== null) return { motivCamp: motiv };",
  "  if (motiv !== null) return { motivCamp: motiv };", 'unit', 'o anulare a apelantului nu e respinsă cu `ModelAnulat`')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/model3d.vedere.test.ts', 'test/unit/model3d.campuri.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.vedere.spec.ts']
