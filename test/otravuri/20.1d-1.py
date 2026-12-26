# Lista de otrăvuri a feliei 20.1↑d-1 (finisarea și degroșarea pe un model 3D: cusătura câmpului în CAM, documentul v40;
# ADR 0350 §4), 05.12.2026, alese de autor: câmpul modelului dus în CAM (`src/cam/modelCam.ts`, `src/cam/reliefFinisare.ts`),
# lucrarea (`src/cam/job.ts`, `src/model/finisare.ts`), ușa și migrarea v40. Plus un martor. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MC = 'src/cam/modelCam.ts'
RF = 'src/cam/reliefFinisare.ts'
J = 'src/cam/job.ts'
FI = 'src/model/finisare.ts'
S = 'src/model/schemaDocument.ts'
MI = 'src/model/migrari.ts'

o('D00', MC, "  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), n = c.nx * c.ny;",
  "  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), n = c.nx * c.ny ;", 'cam', 'martorul: un spațiu (trebuie să scape)')
o('D01', RF, "  const F = r.conservativ === true ? campDat(r, j0, j1) : campPeCelula(r.z, r.nx, r.ny, r.celula, q, j0, j1, r.zRand0 ?? 0);",
  "  const F = campPeCelula(r.z, r.nx, r.ny, r.celula, q, j0, j1, r.zRand0 ?? 0);", 'cam',
  'câmpul modelului luat drept cotele centrelor unui relief (interpolat între celule)')
o('D02', RF, "  return r.conservativ === true ? 1 : diviziune(r.celula);", "  return diviziune(r.celula);", 'cam',
  'câmpul modelului împărțit ca al reliefului')
o('D03', RF, "  for (let j = j0; j < j1; j++) for (let i = 0; i < nx; i++) F[(j - j0) * nx + i] = float32Sus(r.z[(j - z0) * nx + i]!);",
  "  for (let j = j0; j < j1; j++) for (let i = 0; i < nx; i++) F[(j - j0) * nx + i] = Math.fround(r.z[(j - z0) * nx + i]! - 0.02);", 'cam',
  'câmpul dat coborât (rotunjit în jos)')
o('D04', RF, "z, zRand0: r0, ...(g.r.conservativ === true ? { conservativ: true } : {}) };", "z, zRand0: r0 };", 'cam',
  'loturile bazinului cotelor pierd câmpul dat')
o('D05', MC, "    z[k] = (v === v ? v * s : 0) + dz;", "    z[k] = (v === v ? v : 0) + dz;", 'cam', 'înălțimile nescalate cu matricea')
o('D06', MC, "    nx: c.nx, ny: c.ny, celula: celula * s, z, conservativ: true,", "    nx: c.nx, ny: c.ny, celula, z, conservativ: true,", 'cam',
  'celula nescalată cu matricea')
o('D07', MC, "  const dz = planZero !== undefined ? -planZero : -top, z = new Float64Array(n);",
  "  const dz = planZero !== undefined ? planZero : -top, z = new Float64Array(n);", 'cam', 'planul zero cu semnul întors')
o('D08', MC, "    z[k] = (v === v ? v * s : 0) + dz;", "    z[k] = (v === v ? v * s : -30) + dz;", 'cam',
  'celulele fără rețea coborâte sub baza modelului')
o('D09', MC, "    m: { a: m.a / s, b: m.b / s, c: m.c / s, d: m.d / s, e: m.e, f: m.f },", "    m: { a: m.a / s, b: m.c / s, c: m.b / s, d: m.d / s, e: m.e, f: m.f },", 'cam',
  'rotirea elementului transpusă (modelul rotit invers)')
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e: grila CAM-ului unui model, scoasă din job.ts în reliefElement.ts, cu
# planul zero al operației dat de job.ts; 422f48bed: și cu fereastra feliei)
o('D10', 'src/cam/reliefElement.ts', "r.forma.celula, r.matrice, planZero);",
  "r.forma.celula, r.matrice);", 'cam', 'planul zero al operației ignorat pe model')
# 3.Bs (23.12): mutată în bucla elementelor din job.ts (parametriRelief): în reliefElement.ts nu e nicio buclă, deci un
# `continue` acolo ar fi o eroare de sintaxă; acum modelul fără rețea e sărit pe tăcute, ca vechiul `if (!camp) continue;`.
o('D11', J, '    if (!g.ok) return g;',
  "    if (!g.ok && r.forma.tip === 'model' && /nu e în acest browser/.test(g.motiv)) continue;\n    if (!g.ok) return g;", 'cam',
  'câmpul lipsă trecut pe tăcute (modelul nu se taie)')
o('D12', FI, "        if (e && (e.forma.tip === 'relief' || e.forma.tip === 'model')) reliefuri.push",
  "        if (e && e.forma.tip === 'relief') reliefuri.push", 'cam', 'modelul lipsește din operațiile reliefului')
o('D13', FI, "  return `model:${JSON.stringify([f.retea, f.asezare, f.celula])}`;", "  return `model:${JSON.stringify([f.retea, f.celula])}`;", 'cam',
  'cheia câmpului fără așezare (alt câmp pentru altă așezare)')
o('D14', S, "      const contur = o.noduri.find((n) => !reliefuri.has(n) && !modele.has(n));",
  "      const contur = o.noduri.find((n) => !reliefuri.has(n));", 'doc', 'ușa refuză finisarea unui model')
o('D15', S, "    if (model !== undefined) return `operația ${o.id} din piesa ${p.id} referă modelul 3D ${model}: un model se taie doar cu finisarea, degroșarea sau decuparea 3D (un profil pe dinafară)`;",
  "", 'doc', 'ușa primește un profil pe un model')
o('D16', MI, "      if (m !== undefined && ob(o)) {", "      if (m !== undefined && ob(o) && false) {", 'doc',
  'un v39 cu o operație pe model migrat pe tăcute')
o('D17', MI, "modele.add(n['id']);\n      if (n['tip'] === 'grup' && Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));", "modele.add(n['id']);\n", 'doc',
  'migrarea nu vede modelele dintr-un grup')
o('D18', MI, "  39: v39v40,\n", "", 'doc', 'migrarea v39 → v40 lipsă')


SETURI = {
    'cam': ['test/unit/model3d.finisare.test.ts', 'test/unit/model3d.program.test.ts'],
    'doc': ['test/unit/document.v40.oracol.test.ts'],
}
