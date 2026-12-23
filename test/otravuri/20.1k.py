# Lista de otrăvuri a feliei 20.1↑k („Fă relief din model”; ADR 0350 §1), 15.12.2026, alese de autor. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


W = 'src/jobs/calculRelief.ts'
B = 'src/jobs/bazinRelief.ts'
R = 'src/app/reliefDinModel.ts'
P = 'src/app/PanouProprietati.tsx'
I = 'src/model3d/inRelief.ts'

o('K00', R, "export type ReliefDinModel =", "export type  ReliefDinModel =", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('K01', W, "  if (c.valori.length !== c.nx * c.ny) throw new Error(`din-grila: ${c.valori.length} valori pentru ${c.nx} × ${c.ny}`);\n", "", 'unit', 'lungimea valorilor nejudecată')
o('K02', W, "  if (motivGrila(g) !== null) return { ok: false, cod: 'celula' };\n  // Stratul conservativ", "  // Stratul conservativ", 'unit', 'grila nejudecată')
o('K03', W, "c.tip === 'din-grila' ? await dinGrila(c) :", "", 'unit', 'workerul nu știe cererea')
o('K04', B, "  if (c.tip === 'din-grila') return [c.valori.buffer];\n", "", 'e2e', 'cererea citită ca una cu straturi')
o('K05', R, "straturi: [{ id: 's1', dale: s.amprenta, nume, mod: 'aduna', vizibil: true, conservativ: true }],", "straturi: [{ id: 's1', dale: s.amprenta, nume, mod: 'aduna', vizibil: false, conservativ: true }],", 'e2e', 'stratul ascuns')
o('K06', R, "tip: 'relief', nx, ny, celula: f.celula,", "tip: 'relief', nx, ny, celula: f.celula * 2,", 'e2e', 'altă celulă decât a modelului')
o('K07', R, "  if (c === null) return { ok: false, fel: 'lipsa' };", "  if (c === null) return { ok: false, fel: 'refuz' };", 'e2e', 'rețeaua lipsă spusă ca refuz')
o('K08', R, "  await pastreazaStrat({ text: s.harta, amprenta: s.amprenta }, s.octeti);", "", 'e2e', 'stratul nepăstrat în baza reliefurilor')
# 3.Bs (23.12): mutată pe codul de azi (3a41b3cd0, 20.1↑k-3: produsul se rotunjește în sus la Float32, `susFloat32`)
o('K11', I, "susFloat32(x * s)", "susFloat32(x)", 'unit', 'înălțimile neînmulțite cu scara nodului')
o('K12', I, "const jos = f.jos * s, sus = f.sus * s;", "const jos = f.jos, sus = f.sus;", 'unit', 'felia neînmulțită cu scara')
o('K13', I, "s * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c))", "Math.sqrt(Math.abs(m.a * m.d - m.b * m.c))", 'unit', 'scara nodului fără grupurile de deasupra')
o('K09', P, "                  const a = onStraturi(r.forma, id);\n                  setDinModel(", "                  const a = { ok: true } as const;\n                  setDinModel(", 'e2e', 'forma nu ajunge în document')
o('K10', P, "t('prop.model.relief.nume')", "t('prop.model.relief')", 'e2e', 'stratul cu alt nume')

SETURI = {
    'unit': ['test/unit/relief.dinGrila.test.ts', 'test/unit/model3d.inRelief.test.ts'],
}
E2E = ['test/e2e/model3d.relief.spec.ts']
