# Lista de otrăvuri a feliei 20.1↑c-7 (modelul 3D pe planșă: „Importă”, desenul umbrit, secțiunea Modelul; ADR 0350 §1, §8),
# 30.11.2026, alese de autor. Unitare: piesa importului și rețeaua din octeți (`test/unit/model.import.test.ts`). E2E: importul,
# desenul pe planșă, panoul și fișierul `.cvs2` cu un model (`test/e2e/model3d.spec.ts`, `test/e2e/proiecte.fisier.spec.ts`).
# Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


I = 'src/app/modelImport.ts'
R = 'src/model3d/retea.ts'
D = 'src/app/modelDesen.ts'
C = 'src/app/modelDesenCalcul.ts'
F = 'src/app/ReliefuriFoii.tsx'
P = 'src/app/PanouProprietati.tsx'
K = 'src/app/ImportConectat.tsx'
FO = 'src/model/forme.ts'
PI = 'src/io/piesa.ts'

o('M00', I, "const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;", "const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const ;", 'unit',
  'martorul: un spațiu (trebuie să scape)')
o('M01', I, "    ...(a.unitate === undefined || a.unitate === 'mm' ? {} : { unitate: a.unitate }),", "    ...(a.unitate === undefined ? {} : { unitate: a.unitate }),", 'unit',
  'unitatea implicită scrisă în document')
o('M02', I, "    ...(a.oglX ? { oglX: true } : {}),", "", 'unit', 'oglindirea pe X pierdută la import')
o('M03', I, "    ...(a.scara && a.scara.some((x) => x !== 1) ? { scara: t3(a.scara) } : {}),", "", 'unit', 'mărimea (%) pierdută la import')
o('M04', I, "  const latime = m.marime[0], inaltime = m.marime[1];", "  const latime = m.marime[1], inaltime = m.marime[0];", 'unit',
  'pagina cu laturile întoarse')
o('M05', I, "fisier: m.nume.slice(0, PLAFON.numeLungime)", "fisier: m.nume", 'unit', 'numele fișierului netăiat la plafon')
o('M06', R, "  if (n > TRIUNGHIURI_MAXIME || o.length !== 8 + 36 * n) return null;", "  if (n > TRIUNGHIURI_MAXIME) return null;", 'unit',
  'rețeaua trunchiată citită')
o('M07', R, "    if (!Number.isFinite(v)) return null;", "", 'unit', 'un NaN în rețea citit')
o('M08', R, "  const d = new DataView(o.buffer, o.byteOffset, o.byteLength), n = d.getUint32(4, true);",
  "  const d = new DataView(o.buffer), n = d.getUint32(4, true);", 'unit', 'vederea cu deplasare citită de la începutul bufferului')
# 3.Bs (23.12): mutată pe codul de azi (757be427d: extensiile modelelor au primit `.cvd`, între `stl` și `obj`)
o('M09', PI, "|tiff?|stl|cvd|obj|3mf)$/i", "|tiff?)$/i", 'unit', 'numele piesei cu extensia `.stl`')
o('M10', K, '      ? <FereastraVectori3D key={`${k}:${f.nume}:vectori`} {...comune} />\n      : <FereastraModel key={`${k}:${f.nume}`} pregateste={pregatitModel}', '      ? <FereastraVectori3D key={`${k}:${f.nume}:vectori`} {...comune} />\n      : <FereastraModel key={`${k}:${f.nume}`}', 'e2e', '„Importă” rămâne oprit')
o('M11', FO, "  return n.tip === 'grup' ? n.copii.some(areReliefSauModel) : faraContur(n.forma);",
  "  return n.tip === 'grup' ? n.copii.some(areReliefSauModel) : n.forma.tip === 'relief';", 'e2e',
  'desenul modelelor nu se aduce pe o foaie doar cu un model')
# 3.Bs (23.12): mutată pe codul de azi (601ed12e9: lângă modele vin și măștile „Unde nu ajunge freza”; otrava scoate doar modelele)
o('M12', F, "    onImagini(m.length === 0 && x.length === 0 ? r : [...r, ...m, ...x]);", "    onImagini(x.length === 0 ? r : [...r, ...x]);", 'e2e', 'modelul nu ajunge pe pânză')
o('M13', D, "    const loc = u && d ? asezareDreptunghi(u.latime * d.celula, u.inaltime * d.celula, m.matrice)",
  "    const loc = u && d ? asezareDreptunghi(u.latime * d.celula, u.inaltime * d.celula, { ...m.matrice, e: m.matrice.e + 30 })", 'e2e',
  'desenul mutat față de element')
o('M14', C, "  return { tip: 'previzualizare', retea, asezare: f.asezare, celula: f.celula, ...felie };",
  "  return { tip: 'previzualizare', retea, asezare: { ...f.asezare, fata: 'jos' }, celula: f.celula, ...felie };", 'e2e',
  'desenul cu altă așezare decât a documentului')
o('M15', P, "            {rand(t('prop.model.triunghiuri'), String(f.triunghiuri))}", "", 'e2e', 'panoul fără triunghiuri')
o('M16', P, "y: mm(f.marime[1]), z: mm(f.marime[2])", "y: mm(f.marime[1]), z: mm(f.marime[1])", 'e2e', 'panoul cu înălțimea greșită')
o('M17', 'src/app/FereastraModel.tsx', "    import('./modelStocare.ts').then((m) => m.pastreazaRetea(citit.amprenta, octetiRetea(retea))).then(() => {",
  "    Promise.resolve().then(() => {", 'e2e', 'rețeaua nepăstrată în bază la import')


SETURI = {
    'unit': ['test/unit/model.import.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/model3d.spec.ts', 'test/e2e/proiecte.fisier.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): M10.
