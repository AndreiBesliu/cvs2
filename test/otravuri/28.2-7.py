# Lista de otrăvuri a feliei 28.2↑-7 (Clasicul: restul rândurilor „buton sau panou azi” în registru; ADR 0254 §2), aleasă
# de autor: listele rândurilor, rândurile exportului și ale extensiilor din modulul editării, deschiderea lor în carcasă și în
# gazda extensiilor, rândurile Mașinii, „Salvează ca rol…”, „Animează”, cârligul modulelor și grupurile paletei.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AE = 'src/app/actiuniEditare.ts'
AM = 'src/app/actiuniModule.ts'
ED = 'src/app/Editare.tsx'
APP = 'src/app/App.tsx'
PM = 'src/app/PanouMasina.tsx'
PR = 'src/app/PanouRoluri.tsx'
CT = 'src/ui/CipTimpTraseu.tsx'
DS = 'src/extensii/descoperire.ts'
PAL = 'src/ui/Paleta.tsx'
SETURI = {
  'lista': ['test/unit/actiuniModule.test.ts', 'test/unit/manual.test.ts'],
}
E2E = ['test/e2e/actiuniModule.spec.ts']

# Listele, pe hârtie.
o('L01', AE, "  { id: 'extensii.easy3draw', eticheta: 'actiune.easy3draw' },\n", '', 'lista', 'Easy 3Draw lipsește din registru')
o('L02', AM, "  { id: 'masina.pauza', eticheta: 'masina.pauza' },\n", '', 'lista', 'Pauza lipsește din registru')
o('L03', AM, "[{ id: 'taiere.salveaza-rol', eticheta: 'prop.rol.salveaza' }]", "[{ id: 'export.gcode', eticheta: 'prop.rol.salveaza' }]", 'lista',
  'un id al unui modul se bate cu al carcasei')
# Exportul și extensiile, din modulul editării.
o('F01', APP, "id === 'export.vectori' ? 'dxf' : 'gcode'", "'gcode'", 'e2e', 'vectorii deschid fereastra pe G-code')
o('F02', APP, "    else if (id.startsWith('export.')) deschideExportul(id as Parameters<typeof deschideExportul>[0]);\n", '', 'e2e',
  'rândurile exportului nu deschid fereastra')
o('F03', ED, "    for (const d of [...ACTIUNI_EDITARE, ...ACTIUNI_FISIERE]) {", "    for (const d of ACTIUNI_EDITARE) {", 'e2e',
  'rândurile exportului și ale extensiilor nu ajung în registru')
o('F04', ED, "mereu(() => { cereGazdeiExtensiilor({ fisier: true }); })", "mereu(() => undefined)", 'e2e',
  '„Instalează din fișier…” nu cere nimic')
o('F05', DS, "      if (d.fisier === true) acum.current.fisier();\n", '', 'e2e', 'gazda ignoră cererea fișierului')
o('F06', DS, "      else if (d.pagina === true && d.deschide !== undefined) acum.current.imprimanta.lipsa(d.deschide);\n", '', 'e2e',
  'Easy 3Draw neinstalat nu-și arată pagina')
# Mașina.
o('M01', PM, "activa: () => (!conectat ? 'motiv.masina-neconectata' : rStart === 'fara-program' ?", "activa: () => (rStart === 'fara-program' ?", 'e2e',
  'Pornește nu cere întâi legătura')
o('M02', PM, "activa: () => (conectat ? 'motiv.masina-conectata' : serialDisponibil() ? true : 'masina.fara-serial'),",
  "activa: () => (serialDisponibil() ? true : 'masina.fara-serial'),", 'e2e', 'USB se poate rula cu mașina legată')
o('M03', PM, "ruleaza: arata(() => { setWifi(true); }),", "ruleaza: arata(() => { setWifi(false); }),", 'e2e',
  'WiFi din paletă nu deschide formularul')
o('M04', PM, "ruleaza: arata(() => { s.eveniment({ tip: 'hold' }); }),", "ruleaza: arata(() => undefined),", 'e2e',
  'Pauza din paletă nu oprește mașina')
o('M05', PM, "activa: () => (!exportAles ? 'motiv.fara-export-masina' :", "activa: () => (", 'e2e',
  '„Deschide programul în Mașina” fără export')
o('M06', PM, "      case 'masina.opreste': return { activa: legata,", "      case 'masina.opreste': return { activa: () => true,", 'e2e',
  'Oprește se poate rula fără mașină legată')
# Cârligul modulelor, rolurile, animația.
o('K01', ED, "    registruModulelor(registru as unknown as Registru<never>);\n", '', 'e2e', 'modulele n-au registru')
o('K02', AM, "      if (harta) for (const a of puse) if (harta.get(a.id) === a) harta.delete(a.id);", "      void harta;", 'e2e',
  'un modul demontat își lasă rândurile în registru')
o('R01', PR, "useActiuniModul(ACTIUNI_ROL, () => ({ activa: () => true, ruleaza: deschideNou }));",
  "useActiuniModul(ACTIUNI_ROL, () => ({ activa: () => true, ruleaza: () => undefined }));", 'e2e', '„Salvează ca rol…” nu face nimic')
o('A01', CT, "ruleaza: () => { setAnimatie((v) => !v); } }));", "ruleaza: () => undefined }));", 'e2e', '„Animează” nu face nimic')
# Paleta.
o('P01', PAL, "  ['paleta.grup.masina', ['masina']],\n", '', 'e2e', 'Mașina n-are grup în paletă')
o('P02', PAL, "  ['paleta.grup.trasee', ['trasee', 'taiere']],", "  ['paleta.grup.trasee', ['trasee']],", 'e2e',
  '„Salvează ca rol…” n-are grup în paletă')
