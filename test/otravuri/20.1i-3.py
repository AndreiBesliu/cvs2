# Lista de otrăvuri a feliei 20.1↑i-3 (cititorul DXF 3D; ADR 0350 §5), 15.12.2026, alese de autor. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/model3d/dxf3d.ts'
C = 'src/app/citireModel.ts'
W = 'src/jobs/calculModel.ts'
D = 'src/ui/DialogImport.tsx'
I = 'src/app/ImportConectat.tsx'

o('X00', R, "class Stricat extends Error {}", "class Stricat  extends Error {}", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('X01', R, "  if (new TextDecoder().decode(o.subarray(i, i + 18)) === 'AutoCAD Binary DXF') return { ok: false, motiv: 'format' };", "", 'unit', 'DXF-ul binar primit')
o('X02', R, "        if (c[3]!.some((x, k) => x !== c[2]![k])) tri(c[0]!, c[2]!, c[3]!);", "", 'unit', 'patrulaterul doar pe jumătate')
o('X03', R, "if (ix.length < 3 || ix.some((x) => x > P.length)) throw new Stricat();", "if (ix.length < 3) throw new Stricat();", 'unit', 'indicele prea mare primit')
o('X04', R, "const ix = [71, 72, 73, 74].map((c) => Math.abs(steag(v.g, c)))", "const ix = [71, 72, 73, 74].map((c) => steag(v.g, c))", 'unit', 'indicii negativi necitiți')
o('X05', R, "if ((v.f & 192) !== 128) continue;", "if ((v.f & 128) !== 128) continue;", 'unit', 'vârfurile luate și ca fețe')
o('X06', R, "const m1 = fl & 1 ? M : M - 1, n1 = fl & 32 ? N : N - 1;", "const m1 = M - 1, n1 = N - 1;", 'unit', 'mesh-ul închis, citit deschis')
o('X07', R, "const P = V.filter((v) => (v.f & 16) === 0).map((v) => punct(v.g, 0));", "const P = V.map((v) => punct(v.g, 0));", 'unit', 'punctele de control luate')
o('X08', R, "    if (val[r] !== 'SEQEND') throw new Stricat();", "", 'unit', 'polilinia fără SEQEND primită')
o('X09', R, "const UNITATI: Readonly<Record<number, readonly [string, number]>> = { 1: ['inch', 25.4],", "const UNITATI: Readonly<Record<number, readonly [string, number]>> = { 1: ['inch', 1],", 'unit', 'țolul neaplicat')
o('X10', R, "        if (SARITE.has(tip)) sarite++;", "", 'unit', 'entitățile 3D sărite nenumărate')
o('X11', R, "      if (sectiune !== 'ENTITIES') { p = q; continue; }", "", 'unit', 'blocurile citite ca entități')
o('X12', R, "    if (v === null || c === '' || !Number.isInteger(n)) return { ok: false, motiv: 'format' };", "    if (v === null) return { ok: false, motiv: 'format' };", 'unit', 'un cod stricat primit')
o('X13', R, "          if (n >= maxim) { preaMare = true; throw new Stricat(); }", "          if (n > maxim) { preaMare = true; throw new Stricat(); }", 'unit', 'plafonul cu unul în plus')
o('X14', C, "  if (dupaNume === 'cvd' || dupaNume === 'dxf' || !octeti) return dupaNume;", "  if (dupaNume === 'cvd' || !octeti) return dupaNume;", 'unit', 'un DXF judecat după antet')
o('X15', W, "c.format === 'dxf' ? citesteDxf3d(c.fisier) :", "", 'unit', 'workerul citește DXF-ul ca STL')
o('X16', D, "((stare.avertismente as AvertismenteDxf | undefined)?.['sarit-3d'] ?? 0) > 0 && (", "true && (", 'e2e', 'butonul și fără fețe 3D')
o('X17', I, "  const dxfModel = /\\.dxf$/i.test(dialog.nume) && ceModel?.k === k && ceModel.ce === 'model';", "  const dxfModel = false;", 'e2e', 'butonul nu deschide modelul')

SETURI = {
    'unit': ['test/unit/model3d.dxf3d.test.ts', 'test/unit/model3d.corpus.test.ts'],
}
E2E = ['test/e2e/model3d.formate.spec.ts']
