# Lista de otrăvuri a feliei 16.A↑e-3 (canelura cu bila și cu toroidala: profilul pe linie; ADR 0303 §4), 27.11.2026, aleasă
# de autor: regula formei pe operație, refuzurile lucrării (doar freza canelurii, doar pe linie), scula din IR cu forma și raza,
# același T cu altă rază a colțului, listele care pun o freză pe o operație cu rând în fereastra exportului (doar formele pe
# care rândul le poartă) și numele frezei în raportul foilor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o
# clonă, după commit. o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FF = 'src/model/formaFrezei.ts'
JB = 'src/cam/job.ts'
AF = 'src/model/alegereFreza.ts'
RF = 'src/model/raportFoi.ts'

# 3.Bs (23.12): mutată pe codul de azi (cf67e8580: condiția formelor rotunde e acum `rotunda`, una pentru toată funcția)
o('C01', FF, "  if (rotunda && tip === 'profil' && latura === 'pe-linie') return null;\n", '',
  'can', 'canelura cu bila și cu toroidala refuzată mai departe')
# 3.Bs (23.12): mutată pe codul de azi (cf67e8580: aceeași condiție, scrisă cu `rotunda`; pe o parte se cere acum adâncimea ρ,
# deci greșeala primește bila și toroidala pe o parte oricât de puțin adânc)
o('C02', FF, "  if (rotunda && tip === 'profil' && latura === 'pe-linie') return null;",
  "  if (rotunda && tip === 'profil') return null;", 'can',
  'formele rotunde primite pe o parte sub raza colțului: peretele n-ar ieși unde e desenat')
# 3.Bs (23.12): mutată pe codul de azi (cf67e8580: lucrarea nu mai are `canelura` a ei, ia motivul formei din
# motivFormaPeOperatie; greșeala o vede pe orice profil ca pe linie). Refuzul sub ρ îl probează profil.rotunda.test.ts, pus în
# setul `can`.
# 20.2↑a-2 (27.12): ancora mutată pe codul de azi (decuparea 3D trece prin aceeași chemare, cu `decupare3d`).
o('C03', JB, "motivFormaPeOperatie(o.tip, o.latura, o.scula.forma, { ...o, decupare3d: dec3d }, o.scula.diametru)",
  "motivFormaPeOperatie(o.tip, 'pe-linie', o.scula.forma, { ...o, decupare3d: dec3d }, o.scula.diametru)", 'can',
  'lucrarea taie toroidala și bila pe un profil exterior sau interior (și sub raza colțului)')
# 3.Bs (23.12): mutată pe codul de azi (cf67e8580: bila e refuzată doar ca freză în plus sau cu un motiv al formei)
o('C04', JB, "          if (scula.forma?.tip === 'bila' && !(cale === 'scula' && motivRotunda === null)) {", "          if (scula.forma?.tip === 'bila') {", 'can',
  'canelura cu bila refuzată de lucrare')
o('C05', JB, "  ...(s.forma?.tip === 'toroidala' ? { forma: { tip: 'toroidala' as const, raza: s.forma.raza } } : {}),\n", '', 'can',
  'toroidala pierde forma în IR: simularea și raportul o văd plată')
o('C06', JB, "{ forma: { tip: 'toroidala' as const, raza: s.forma.raza } }", "{ forma: { tip: 'toroidala' as const, raza: s.forma.raza / 2 } }", 'can',
  'raza colțului înjumătățită în IR')
o('C07', JB, "    : s.forma?.tip === 'toroidala' ? `toroidală cu raza colțului ${s.forma.raza} mm` : felFrezei(s.forma));",
  "    : felFrezei(s.forma));", 'can', 'două toroidale cu raze diferite sub același T: aceeași freză (omul ar monta una singură)')
o('C08', AF, "    return formaPeRand(forma) && randuri.some((o) => motivFormaPeOperatie(o.tip, o.latura, forma) === null);",
  "    return randuri.some((o) => motivFormaPeOperatie(o.tip, o.latura, forma) === null);", 'lista',
  'bila pe rândurile exportului: copia ferestrei ar face din ea o plată')
# 3.Bs (23.12): mutată pe codul de azi (frezePotrivite primește și operația și diametrul; garda rândului e aceeași). Practic
# echivalentă: din 91009cf6d (16.A↑e-4) și 16.A↑f-3 orice freză cu CAM (FELURI_CU_CAM, prin sculaDinFreza) trece de
# formaPeRand; rămâne, ca C08 (aceeași gardă, rândul 44), până la o formă pe care rândul n-o poartă.
o('C09', AF, " && (!cuRand(o) || formaPeRand(forma)));", ");", 'lista',
  'Tăierea oferă bila pe o canelură: operația ar rămâne fără rând în fereastra exportului')
o('C10', RF, "      ...(o.scula.forma?.tip === 'toroidala' ? { toroidala: o.scula.forma.raza } : {}),\n", '', 'can',
  'raportul foilor numește toroidala ca pe o plată de același Ø')

SETURI = {
    # 3.Bs (23.12): profil.rotunda.test.ts, pentru C03 (refuzul lucrării pe o parte sub raza colțului).
    'can': ['test/unit/canelura.rotunda.test.ts', 'test/unit/toroidala.lucrare.test.ts', 'test/unit/finisare.bila.test.ts',
            'test/unit/profil.rotunda.test.ts'],
    'lista': ['test/unit/alegereFreza.test.ts', 'test/unit/exportFreze.bila.test.ts'],
}

E2E = []
