# Lista de otrăvuri a feliei 28.8↑v („Importă” și „Exportă”; vectorii în fereastra exportului, ADR 0294), 29.11.2026, alese
# de autor: starea butonului „Exportă” (activ fără operații, cu dreptul vectorilor), formatul ținut și cel impus de program,
# motivul unui G-code oprit, corpul vectorilor, numele scurte din bară, foaia vectorilor, închiderea spre Setări.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AE = 'src/ui/actiuniExport.ts'
AP = 'src/app/App.tsx'
DE = 'src/ui/DialogExport.tsx'
FV = 'src/app/FisaVectori.tsx'
EC = 'src/app/ExportConectat.tsx'
AR = 'src/ui/aranjament.ts'

# Acțiunile (pur).
o('V01', AE, "{ id: 'export.gcode', eticheta: 'actiune.exporta', capabilitate: 'export-vectori', activa: deDeschis,",
  "{ id: 'export.gcode', eticheta: 'actiune.exporta', capabilitate: 'export-vectori', activa: deExportat,", 'act',
  '„Exportă” oprit fără operații (vectorii nu s-ar mai putea exporta)')
o('V02', AE, "{ id: 'export.gcode', eticheta: 'actiune.exporta', capabilitate: 'export-vectori',",
  "{ id: 'export.gcode', eticheta: 'actiune.exporta', capabilitate: 'export-gcode',", 'act', '„Exportă” oprit pe un plan fără G-code')
o('V03', AE, "    id: 'export.program',\n    eticheta: 'actiune.exporta-gcode',\n    capabilitate: 'export-gcode',",
  "    id: 'export.program',\n    eticheta: 'actiune.exporta-gcode',\n    capabilitate: 'export-vectori',", 'act',
  'programul G-code scris pe un plan fără G-code')
# Aplicația, fereastra, bara.
# E01 reorientată la 28.9↑f-8 (22.12): paleta are și „Exportă vectori” (pe DXF)
o('E01', AP, "    setFormatExport(id === 'export.gcode' ? formatTinut.current : id === 'export.vectori' ? 'dxf' : 'gcode');", '    setFormatExport(formatTinut.current);', 'e2e', 'paleta „Exportă G-code” deschide pe vectori')
o('E02', AP, "onFormat={(f: FormatExport) => { formatTinut.current = f; setFormatExport(f); }}", "onFormat={(f: FormatExport) => { setFormatExport(f); }}", 'e2e',
  'formatul ales nu rămâne la redeschidere')
# E03 reorientată la 28.9↑f-8 (22.12): parametrii exportului sunt într-o variabilă (`parametri`)
o('E03', AP, "ruleaza(registruExport, 'export.program', contextExport(parametri,", "ruleaza(registruExport, 'export.gcode', contextExport(parametri,", 'e2e', 'Exportă-ul ferestrei nu mai scrie programul')
o('E04', AP, "t(id === 'import.svg' ? 'actiune.importa.scurt' : 'actiune.exporta.scurt')", "t(eticheta(id))", 'e2e',
  'pe butoane, numele întregi în locul cuvintelor')
o('E05', AP, "setDialogExport(false); contextVedere.setari(); }}", "contextVedere.setari(); }}", 'e2e',
  '„Setările cotelor” lasă fereastra exportului deschisă sub Setări')
o('E06', DE, ") : gcodeOprit !== undefined ? (", ") : false ? (", 'e2e', 'G-code oprit: lista fără motivul')
o('E07', DE, "{formatVectori !== null && vectori ? vectori(formatVectori)", "{false && vectori ? vectori(formatVectori)", 'e2e',
  'un format de vectori arată tot G-code-ul')
o('E08', FV, "  useEffect(() => { setStare(null); }, [format]);\n", '', 'e2e', 'starea formatului de dinainte rămâne')
# E09 reorientată la 28.9↑f-8 (22.12): exportul primește și setările cotelor (`nc`)
o('E09', FV, 'm.exportaVectori(doc, indexFoaie, format, cuFoaia, c, nc)', "m.exportaVectori(doc, indexFoaie, 'dxf', cuFoaia, c, nc)", 'e2e', 'orice format scrie DXF')
o('E10', EC, "<FisaVectori doc={toate} indexFoaie={indexFoaie}", "<FisaVectori doc={toate} indexFoaie={0}", 'e2e',
  'vectorii foii 1, oricare ar fi foaia activă')
o('E11', AR, "{ id: 'fisier', intrari: [{ actiune: 'import.svg', aspect: 'eticheta' },", "{ id: 'fisier', intrari: [{ actiune: 'import.svg' },", 'e2e',
  '„Importă” doar cu pictograma')
o('E12', DE, "{vectori && (\n          <div className=\"dx-carduri dx-formate\"", "{false && (\n          <div className=\"dx-carduri dx-formate\"", 'e2e',
  'fără cartonașele formatului')

SETURI = {'act': ['test/unit/actiuni.export.test.ts', 'test/unit/taiereButoane.test.ts']}
E2E = ['test/e2e/export.formate.spec.ts', 'test/e2e/vectori.spec.ts', 'test/e2e/cote.export.spec.ts', 'test/e2e/export.fisaLucru.spec.ts']
