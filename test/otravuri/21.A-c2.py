# Lista de otrăvuri a feliei 21.A↑c-2 (ADR 0392 §5): tăișul exact pe relief și pe model. Refuzul pesimist al tăișului sare
# operațiile 3D cu lungimea liberă și tăișul știute; coada se judecă exact la export; fără mașină în cerere, tăișul ca azi.
# Plus K17 din lista c-1 (bifa „Exportă oricum” și pe relief), judecată aici de proba e2e pe relief. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/cam/regimFreza.ts'
J = 'src/cam/job.ts'
F = 'src/model/frezeColiziune.ts'
C = 'src/jobs/calculCam.ts'
D = 'src/ui/DialogExport.tsx'

o('T00', R, "export function refuzTais(", "const NEFOLOSIT_T = 1;\nexport function refuzTais(", 'u', 'martorul (trebuie să scape)')
o('T01', R, '    if (operatie !== undefined && exacte?.has(operatie)) continue;\n', '', 'u', 'nicio operație scutită (refuzul de azi peste tot)')
o('T02', R, '    if (operatie !== undefined && exacte?.has(operatie)) continue;', '    if (exacte !== undefined && exacte.size > 0) continue;', 'u',
  'scutite toate mutările, și cele 2D')
o('T03', R, "if (m.element !== undefined) element = m.element; operatie = m.operatie; continue; }",
  "if (m.element !== undefined) element = m.element; if (m.operatie !== undefined) operatie = m.operatie; continue; }", 'u',
  'o etichetă fără cheie nu scoate operația curentă (o mutare de după ea rămâne scutită)')
o('T04', F, "      if (o.tip !== 'finisare' && o.tip !== 'degrosare') continue;\n      if (frezeleOperatiei(o).every",
  "      if (o.tip !== 'finisare') continue;\n      if (frezeleOperatiei(o).every", 'u', 'degroșarea nu e scutită')
o('T05', F, "      if (o.tip !== 'finisare' && o.tip !== 'degrosare') continue;\n      if (frezeleOperatiei(o).every",
  "      if (frezeleOperatiei(o).every", 'u', 'și operațiile 2D scutite')
o('T06', F, "every(({ scula: s }) => s.lungimeLibera !== undefined && s.tais !== undefined)", "every(({ scula: s }) => s.tais !== undefined)", 'u',
  'scutite și fără lungime liberă')
o('T07', J, '  const peste = refuzTais(program, freze, operatiiTaisExact(doc));', '  const peste = refuzTais(program, freze);', 'u', 'lucrarea nu scutește nimic')
o('T08', C, '  if (!p.masina && operatiiTaisExact(doc).size > 0) {', '  if (false) {', 'u', 'fără mașină, tăișul scutit trece nejudecat')
o('T09', D, "            {confirmabile && (\n              <label>", "            {true && (\n              <label>", 'e2e',
  'bifa „Exportă oricum” și pe relief (K17 din lista c-1)')

SETURI = {
    'u': ['test/unit/coliziune.tais3d.test.ts', 'test/unit/coliziune.export.test.ts'],
}
E2E = ['test/e2e/coliziune.relief.spec.ts']
