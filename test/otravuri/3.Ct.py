# Lista de otrăvuri a feliei 3.Ct (piesa Easy 3Draw în foaie: plasa dublă `.cvd`, vectorii din model, fereastra lor, butonul
# din plugin; ADR 0342), 30.11.2026, alese de autor. Unitare: cititorul `.cvd`, treptele fără consolă și umbra
# (`model3d.sectiuni.vectori.test.ts`), vectorii plasei (`model3d.vectori.test.ts`), cererile workerului
# (`model3d.vectori.bazin.test.ts`), importul pregătit (`vectoriImport.test.ts`), scriitorul din motor (`trenulet.cvd.test.ts`),
# `forme.propune` (`extensii.forme.test.ts`). E2E: fereastra vectorilor (`vectori3d.spec.ts`) și butonul din plugin
# (`trenulet.desen.spec.ts`). Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# La prima rulare au scăpat C01 (proba compara doar „CVM1”), S01 (proba fără consolă n-avea un gol) și I03 (niciun grup gol
# în probe): prinse cu probe noi; D01 o prinde `extensii.descarcari.test.ts` (setul „unit2”).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CV = 'src/model3d/cvd.ts'
S = 'src/model3d/sectiuni.ts'
V = 'src/model3d/vectori.ts'
K = 'src/jobs/calculModel.ts'
I = 'src/app/vectoriImport.ts'
F = 'src/extensii/forme.ts'
D = 'src/extensii/descarcari.ts'
L = 'extensii/trenulet/sursa/lego/lego.ts'
A = 'extensii/trenulet/sursa/planificator/atelier.ts'
W = 'src/app/FereastraVectori3D.tsx'
M = 'src/app/FereastraModel.tsx'
IC = 'src/app/ImportConectat.tsx'
FI = 'src/io/formatImport.ts'

o('T00', CV, "export const EXTENSIE_CVD = 'cvd';", "export const EXTENSIE_CVD = 'cvd' ;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('C01', CV, "o[2] !== 0x44 || o[3] !== 0x31", "o[2] !== 0x44", 'unit', 'semnătura fără ultimul octet („CVD” cu orice versiune)')
o('C02', CV, "  if (o.length !== 8 + 72 * n) return { ok: false, motiv: 'format' };\n", "", 'unit', 'lungimea nepotrivită primită')
o('C03', CV, "    if (!Number.isFinite(x)) return { ok: false, motiv: 'format' };\n", "", 'unit', 'un număr nefinit primit')
o('C04', CV, "  if (n === 0) return { ok: false, motiv: 'fara-triunghiuri' };\n", "", 'unit', 'plasa fără triunghiuri primită')
o('C05', CV, "const x = d.getFloat64(8 + 8 * k, true);", "const x = d.getFloat64(8 + 8 * k, false);", 'unit', 'numerele citite big-endian')
# S01, din 3.Cu-1: `trepte` nu mai socotește consola (o face `consolaIntre`, în `consola.ts`): ancora, pe întoarcerea ei.
o('S01', S, "  return { ok: true, trepte: lista, consola: null, straturi: n };",
  "  return { ok: true, trepte: lista, consola: lista.length > 1 && lista[1]!.z0 > lista[0]!.z1 + 1e-9 ? { z: lista[1]!.z0, arie: 1 } : null, straturi: n };",
  'unit', 'golul socotit consolă și fără cererea ei')
o('S02', S, "  zuri.push(zmax - eps);\n", "", 'unit', 'umbra fără secțiunea de lângă fața de sus (piramida întoarsă pierde fața)')
o('S03', S, "    if (!s.ok) return s;\n    if (s.contururi.length === 0 ||", "    if (!s.ok) continue;\n    if (s.contururi.length === 0 ||", 'unit',
  'umbra unei plase deschise primită')
o('S04', S, "    const f = figura([...varfuri(strans.contururi), ...varfuri(s.contururi)]);",
  "    const f = figura(varfuri(s.contururi));", 'unit', 'umbra doar ultima secțiune, nu reuniunea')
o('V01', V, "return { ok: true, grupuri: r.trepte.map((t) => ({ z0: t.z0, z1: t.z1, contururi: t.contururi })) };",
  "return { ok: true, grupuri: r.trepte.map((t) => ({ z0: t.z0, z1: t.z0, contururi: t.contururi })) };", 'unit', 'treptele fără înălțimea de sus')
o('V02', V, "grupuri: r.contururi.length ? [{ z0: 0, z1: zmax, contururi: r.contururi }] : []", "grupuri: r.contururi.length ? [{ z0: 0, z1: 0, contururi: r.contururi }] : []",
  'unit', 'umbra fără înălțime')
o('V03', V, "z = Math.min(Math.max(o.z ?? zmax / 2, jum), zmax - jum);", "z = o.z ?? zmax / 2;", 'unit', 'secțiunea neținută în plasă')
o('V04', V, "z = Math.min(Math.max(o.z ?? zmax / 2, jum), zmax - jum);", "z = Math.min(Math.max(o.z ?? 0, jum), zmax - jum);", 'e2e',
  'secțiunea implicită la fund, nu la mijloc')
o('K01', K, "tip: 'citeste', ok: true, retea: T, plasa: r.T, amprenta:", "tip: 'citeste', ok: true, retea: T, amprenta:", 'unit',
  'plasa dublă pierdută la citire (vectorii din rețeaua Float32)')
o('K02', K, "const a = asaza(c.plasa, c.asezare), r = vectoriPlasei(", "const a = asaza(c.plasa, {}), r = vectoriPlasei(", 'unit',
  'vectorii fără așezare (unitatea, fața, mărimea)')
o('K03', K, "if (c.tip === 'citeste' && c.format === 'cvd') {", "if (c.tip === 'citeste' && c.format === 'cvd' && false) {", 'unit',
  '.cvd citit ca STL')
o('I01', I, "  return rest.length > 0 ? { ...prima, impreuna: rest } : prima;", "  return prima;", 'unit', 'doar prima treaptă importată')
o('I02', I, "    piese.push(pregateste({ nume: nume(g, i).slice(0, PLAFON.numeLungime), cai, laturi, pagina }));",
  "    piese.push(pregateste({ nume: nume(g, i).slice(0, PLAFON.numeLungime), cai, laturi: laturi.map(() => 'exterior'), pagina }));", 'unit',
  'golurile tăiate ca exterioare')
o('I03', I, "    if (cai.length === 0) continue;\n", "", 'unit', 'o treaptă goală face o piesă fără contururi')
o('F01', F, "export const TIPURI_FORME: readonly string[] = ['svg', 'dxf', 'cvd'];", "export const TIPURI_FORME: readonly string[] = ['svg', 'dxf'];", 'unit',
  '.cvd refuzat de forme.propune')
o('F02', F, "  const nume = numeCurat(argumente[0]);", "  const nume = typeof argumente[0] === 'string' ? argumente[0] : null;", 'unit',
  'numele propus necurățat (calea întreagă)')
o('D01', D, "  return n.length === 0 || n.length > LIMITE_DESCARCARE.nume ? null : n;", "  return n.length === 0 ? null : n;", 'unit',
  'numele fără plafonul lungimii')
o('L01', L, "for (const v of q) { dv.setFloat64(o, v, true); o += 8; }", "for (const v of q) { dv.setFloat64(o, v, false); o += 8; }", 'unit',
  'plugin-ul scrie numerele big-endian')
o('L02', L, "dv.setUint32(4, tri.length, true);\n    let o = 8;", "dv.setUint32(4, tri.length * 9, true);\n    let o = 8;", 'unit',
  'plugin-ul scrie numărul numerelor, nu al triunghiurilor')
# 3.Bs (23.12): mutată pe codul de azi (cf63ecb5e, f73802a56, d1c8b599d: lista extensiilor are acum și obj, 3mf, 3ds, vrml)
o('E01', FI, "  return /\\.(stl|cvd|obj|3mf|3ds|wrl|wrz|vrml)$/i.test(nume) || MIME_STL.includes(tip)", "  return /\\.(stl|obj|3mf|3ds|wrl|wrz|vrml)$/i.test(nume) || MIME_STL.includes(tip)", 'e2e',
  '.cvd neluat drept model (ușa vectorilor îl refuză)')
o('E02', IC, ": /\\.cvd$/i.test(f.nume) ? 'vectori' : 'model';", ": 'model';", 'e2e', '.cvd deschis pe „Model 3D”, nu pe „Vectori”')
# 3.Bs (23.12): mutată pe codul de azi (cf63ecb5e: „Model 3D” ia formatul din `formatModel`, în citireModel.ts; fereastra
# vectorilor își judecă singură `.cvd`-ul, deci otrava atinge doar „Model 3D”)
o('E03', 'src/app/citireModel.ts', "  if (dupaNume === 'cvd' || !octeti) return dupaNume;", "  if (dupaNume === 'cvd') return 'stl';\n  if (!octeti) return dupaNume;", 'e2e', '.cvd citit ca STL pe „Model 3D”')
o('E04', W, "const plasa = gata ? citit.plasa ?? citit.retea : null;", "const plasa = gata ? citit.retea : null;", 'e2e',
  'vectorii din rețeaua Float32 (plasa dublă ignorată)')
o('E05', W, "fel === 'trepte' ? t('import.vectori3d.nume.trepte', { nume: baza, z0: nr(g.z0), z1: nr(g.z1) })",
  "fel === 'trepte' ? t('import.vectori3d.nume.trepte', { nume: baza, z0: nr(g.z0), z1: nr(g.z0) })", 'e2e', 'numele treptei fără înălțimea de sus')
# 3.Bs (23.12): mutată pe codul de azi (cf63ecb5e: unitatea se ascunde acum și când fișierul și-o scrie, 3MF)
o('E06', W, "{!cvd && !(gata && citit.unitate !== undefined) && (", "{!(gata && citit.unitate !== undefined) && (", 'e2e',
  'unitatea de ales și la plasa .cvd (care e în mm)')
o('E07', A, '    $("#at-in-desen").hidden = !cuForme;\n', "", 'e2e', 'butonul ascuns și în cvs2')
o('E08', A, 'forme.propune(p.nume + ".cvd", Lego.cvd(p.tri))', 'forme.propune(p.nume + ".stl", Lego.stl(p.tri).date)', 'e2e',
  'plugin-ul trimite STL, nu plasa dublă')

SETURI = {
    'unit': [
        'test/unit/model3d.sectiuni.vectori.test.ts', 'test/unit/model3d.vectori.test.ts', 'test/unit/model3d.vectori.bazin.test.ts',
        'test/unit/vectoriImport.test.ts', 'test/unit/trenulet.cvd.test.ts', 'test/unit/extensii.forme.test.ts',
    ],
    'unit2': [
        'test/unit/model3d.sectiuni.vectori.test.ts', 'test/unit/model3d.vectori.test.ts', 'test/unit/model3d.vectori.bazin.test.ts',
        'test/unit/vectoriImport.test.ts', 'test/unit/trenulet.cvd.test.ts', 'test/unit/extensii.forme.test.ts',
        'test/unit/model3d.sectiuni.test.ts', 'test/unit/model3d.sectiuni.atelier.test.ts', 'test/unit/extensii.descarcari.test.ts',
    ],
    'e2e': [],
}
E2E = ['test/e2e/vectori3d.spec.ts', 'test/e2e/trenulet.desen.spec.ts']
for x in O:
    assert x['vechi'] != x['nou'], x['id']
