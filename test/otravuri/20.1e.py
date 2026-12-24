# Lista de otrăvuri a feliei 20.1↑e (OBJ și 3MF, cu corpusurile lor; ADR 0350 §5, ADR 0351 §1), 07.12.2026, alese de autor:
# `src/model3d/obj.ts`, `src/model3d/trimf.ts`, `src/app/citireModel.ts`, `src/jobs/calculModel.ts`, `src/io/formatImport.ts`,
# `src/app/FereastraModel.tsx`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după
# commit. Setul `e2e` cere build-ul. Ancorele F11–F13, F15, F18 mutate pe codul din 20.1↑e-2.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


OB = 'src/model3d/obj.ts'
TM = 'src/model3d/trimf.ts'
CR = 'src/app/citireModel.ts'
CM = 'src/jobs/calculModel.ts'
FI = 'src/io/formatImport.ts'
FM = 'src/app/FereastraModel.tsx'

o('F00', OB, "  let V = new Float64Array(3 * 1024), nv = 0,", "  let V = new Float64Array(3 * 1024),  nv = 0,", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('F01', OB, "const j = x < 0 ? cate + x : x - 1;", "const j = x < 0 ? cate + x + 1 : x - 1;", 'unit', 'indicele negativ cu unu pe lângă')
o('F02', OB, "for (let k = 1; k + 1 < idx.length; k++) {", "for (let k = 1; k + 1 < Math.min(idx.length, 3); k++) {", 'unit',
  'o față cu mai mult de trei vârfuri dă doar primul triunghi')
o('F03', OB, "[[0, idx[0]!], [3, idx[k]!], [6, idx[k + 1]!]]", "[[0, idx[k - 1]!], [3, idx[k]!], [6, idx[k + 1]!]]", 'unit',
  'fâșie în loc de evantai')
o('F04', OB, "    } else if (lung === 1 && (k0 === 0x6c || k0 === 0x70)) {\n      sarite++;", "    } else if (lung === 1 && k0 === 0x6c) {\n      sarite++;", 'unit',
  'punctele nu se numără printre cele sărite')
o('F05', OB, "        if (!Number.isInteger(x) || x === 0 || j < 0 || j >= cate) return { ok: false, motiv: 'format' };",
  "        if (!Number.isInteger(x) || x === 0 || j < 0) return { ok: false, motiv: 'format' };", 'unit', 'un indice peste vârfuri trece')
o('F06', OB, "  if (nv === 0 && fete === 0) return { ok: false, motiv: 'format' };", "", 'unit', 'un fișier fără nimic e „fără triunghiuri”, nu „format”')
o('F07', TM, "    for (let q = lant.length - 1; q >= 0; q--) {", "    for (let q = 0; q < lant.length; q++) {", 'unit',
  'transformările aplicate din afară spre interior')
o('F08', TM, "const nx = x * a[0]! + y * a[3]! + z * a[6]! + a[9]!", "const nx = x * a[0]! + y * a[1]! + z * a[2]! + a[9]!", 'unit',
  'matricea citită pe coloane (vectorul coloană)')
o('F09', TM, "    T[b] = x * u; T[b + 1] = y * u; T[b + 2] = z * u;", "    T[b] = x; T[b + 1] = y; T[b + 2] = z;", 'unit', 'unitatea fișierului uitată')
o('F10', TM, "    if (ob.tip === 'support' || ob.tip === 'solidsupport') { sarite++; return null; }", "", 'unit', 'suporturile intră în model')
o('F11', TM, "  if (text.includes('<!DOCTYPE') || text.includes('<!ENTITY')) return 'format';", "", 'unit', 'un DTD trece')
o('F12', TM, "    if (!ob || stiva.has(cheie) || stiva.size >= ADANCIME_MAXIMA) return 'format';", "    if (!ob) return 'format';", 'unit',
  'un ciclu al componentelor nu se oprește')
o('F13', TM, "    for (const v of ob.triunghiuri) if (v >= cate) return 'format';", "", 'unit', 'un indice peste vârfuri trece')
o('F14', TM, "  return v.length === 12 && v.every((x) => Number.isFinite(x)) ? Float64Array.from(v) : undefined;",
  "  return v.length >= 12 ? Float64Array.from(v) : undefined;", 'unit', 'o transformare cu 11 numere trece (sau una cu NaN)')
o('F15', CR, "      if (tinta !== undefined && /\\/3dmodel$/i.test(tip)) { cale = caleParte(tinta); break; }", "", 'unit',
  'relația din _rels/.rels nu se citește')
# 3.Bs (23.12): mutată pe codul de azi (f73802a56 și urmașele 20.1↑i: refuzul are și ramurile 3DS, VRML, DXF în fața lui OBJ / 3MF)
o('F16', CR, "format === 'obj' ? 'import.model.refuz.format-obj' : format === '3mf' ? 'import.model.refuz.format-3mf' : 'import.model.refuz.format';",
  "'import.model.refuz.format';", 'unit', 'refuzul spune „STL” la un OBJ sau 3MF')
# 3.Bs (23.12): mutată pe codul de azi (f73802a56 și urmașele 20.1↑i: lista extensiilor are și 3ds, wrl, wrz, vrml)
o('F17', FI, "  return /\\.(stl|cvd|obj|3mf|3ds|wrl|wrz|vrml)$/i.test(nume) || MIME_STL.includes(tip) || MIME_ALTE.includes(tip);",
  "  return /\\.(stl|cvd|3ds|wrl|wrz|vrml)$/i.test(nume) || MIME_STL.includes(tip) || MIME_ALTE.includes(tip);", 'unit', 'un .obj sau .3mf nu ajunge la fereastra modelului')
# 3.Bs (23.12): mutată pe codul de azi (f73802a56 și urmașele 20.1↑i: citirea din worker are întâi ramurile 3DS, VRML, DXF)
o('F18', CM, "c.format === 'obj' ? citesteObj(c.fisier) : c.format === '3mf' ? citeste3mf(c.fisier, {}, c.parti, c.cale) : citesteStl(c.fisier);",
  "c.format === 'obj' ? citesteObj(c.fisier) : citesteStl(c.fisier);", 'e2e', 'workerul citește un 3MF ca STL')
o('F19', FM, "      if (r.ok && r.unitate !== undefined) setUnitate('mm');", "", 'e2e', 'unitatea aleasă rămâne peste cea din 3MF')
o('F20', FM, "              <fieldset disabled={!gata || lucru || (gata && citit.unitate !== undefined)}>", "              <fieldset disabled={!gata || lucru}>", 'e2e',
  'unitatea unui 3MF se poate schimba (și l-ar scala încă o dată)')
o('F21', FM, "                  {(citit.sarite ?? 0) > 0 && <p className=\"mic\" data-testid=\"model-sarite\">{t('import.model.sarite', { n: citit.sarite ?? 0 })}</p>}", "", 'e2e',
  'ce s-a sărit nu se spune')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/model3d.corpus.test.ts', 'test/unit/model3d.formate.test.ts', 'test/unit/model3d.stocare.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.formate.spec.ts']
