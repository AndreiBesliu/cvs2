# Lista de otrăvuri a feliei 16.A↑e-1 (freza toroidală: documentul v31, simularea, oracolul, refuzul lucrării; ADR 0303),
# 26.11.2026, aleasă de autor: silueta și linia înclinată din nucleu (minimul convex prin înjumătățire), refuzurile simulării
# (raza colțului, elicea), oracolul cu h pe hârtie, ușa v31 (forma, raza sub Ø / 2, migrarea v30 → v31), refuzul lucrării pe
# orice operație și rândul ferestrei exportului (o freză pe care copia ferestrei n-o poartă n-are rând). Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o
# dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


NU = 'src/sim/nucleu.ts'
PR = 'src/sim/program.ts'
OS = 'test/oracles/simulare.ts'
SD = 'src/model/schemaDocument.ts'
MG = 'src/model/migrari.ts'
FF = 'src/model/formaFrezei.ts'
JB = 'src/cam/job.ts'

# ── Nucleul simulării ──────────────────────────────────────────────────────────────────────────────────────────────
# 3.Bs (23.12): mutată pe codul de azi (66f12ba70: silueta poartă și punctele profilului, `...fara`, la capătul rândului)
o('S01', NU, "  if (f.tip === 'toroidala') return { fel: 3, R, R2: R * R, k: 0, a: R - f.raza, rho: f.raza, ...fara };",
  "  if (f.tip === 'toroidala') return { fel: 3, R, R2: R * R, k: 0, a: R - 2 * f.raza, rho: f.raza, ...fara };", 'sim',
  'discul plat al toroidalei mai mic cu raza colțului')
o('S02', NU, "    if (d <= T.a) return 0;\n    const e = d - T.a, q = T.rho * T.rho - e * e;\n    return T.rho",
  "    const e = d - T.a, q = T.rho * T.rho - e * e;\n    return T.rho", 'sim', 'toroidala fără disc plat: fundul ei e rotund ca al bilei')
o('S03', NU, "    const e = d - T.a, q = T.rho * T.rho - e * e;\n    return T.rho - Math.sqrt(q > 0 ? q : 0);",
  "    const e = d, q = T.rho * T.rho - e * e;\n    return T.rho - Math.sqrt(q > 0 ? q : 0);", 'sim', 'sfertul de cerc pornit din axă, nu de la marginea discului')
o('S04', NU, "    return Math.min(T.R, T.a + Math.sqrt(q > 0 ? q : 0));", "    return Math.min(T.R, T.a);", 'sim',
  'raza tăiată la o adâncime mai mică decât raza colțului: doar discul plat (celulele de pe sfert, sărite)')
o('S05', NU, "  if (m === 0) return sa > 0 ? sa : sb < 0 ? sb : 0;", "  if (m === 0) return 0;", 'sim',
  'linia orizontală cu toroidala: minimul luat în afara bucății care acoperă celula')
o('S06', NU, "    if (deriv(mij) < 0) lo = mij; else hi = mij;", "    if (deriv(mij) < 0) hi = mij; else lo = mij;", 'sim',
  'înjumătățirea în sensul greșit: maximul derivatei, nu rădăcina ei')
o('S07', NU, "  if (deriv(sa) >= 0) return sa;", "  if (deriv(sa) >= 0) return sb;", 'sim', 'derivata pozitivă de la început: capătul greșit')
o('S08', NU, "const PASI_TOROIDALA = 64;", "const PASI_TOROIDALA = 3;", 'sim', 'înjumătățirea cu prea puțini pași: minimul greșit cu sute de microni')
o('S09', NU, "    return m + (e / Math.sqrt(q)) * (s / d);", "    return m + e / Math.sqrt(q);", 'sim',
  'derivata fără s / d: semnul ei greșit înaintea proiecției celulei')
o('S10', NU, "          zs = az + dz * tp + m * sv + H(T, Math.sqrt(sv * sv + perp2));",
  "          zs = az + dz * tp + m * sv + H(T, Math.sqrt(perp2));", 'sim', 'h socotit în proiecția celulei, nu în punctul minimului')
o('S11', PR, "  if (forma?.tip === 'toroidala' && !(Number.isFinite(forma.raza) && forma.raza > 0 && forma.raza < diametru / 2)) {",
  "  if (forma?.tip === 'toroidala' && !(Number.isFinite(forma.raza) && forma.raza > 0 && forma.raza <= diametru / 2)) {", 'sim',
  'raza colțului cât jumătatea diametrului primită de simulare')
# S12 scoasă în 3.Bs (23.12): refuzul elicei cu toroidala nu mai există (fb3f0f2e1, 16.A↑e-2: nucleul taie elicea cu bila și
# cu toroidala, iar simulare.toroidala.test.ts cere acum s-o primească); refuzul rămas, al elicei cu V-ul și cu profilul, e
# ținta lui E18 din 16.A-e2.py, iar refuzul toroidalei din greșeală, al lui E19.

# ── Oracolul simulării (judecătorul: o greșeală a lui cade pe nucleul corect) ───────────────────────────────────────
o('S13', OS, "      return { raza: R, h: (r) => (r <= a ? 0 : rho * (1 - Math.cos(Math.asin(Math.min(1, (r - a) / rho))))) };",
  "      return { raza: R, h: (r) => (r <= a ? 0 : rho * (1 - Math.cos(Math.asin(Math.min(1, r / R))))) };", 'sim',
  'oracolul: sfertul de cerc al toroidalei scris ca bila')
o('S14', OS, "  if (s.tip === 'toroidala' && !(s.raza > 0 && s.raza < s.diametru / 2)) {", "  if (s.tip === 'toroidala' && !(s.raza > 0)) {", 'sim',
  'oracolul primește raza colțului peste jumătatea diametrului')

# ── Ușa documentului v31 ──────────────────────────────────────────────────────────────────────────────────────────
o('D01', SD, "    v.looseObject({ tip: v.literal('toroidala'), raza: pozitiv(PLAFON.diametruScula) }),\n", '', 'doc', 'toroidala refuzată de ușă')
o('D02', SD, "v.forward(v.check((s) => s.forma?.tip !== 'toroidala' || s.forma.raza < s.diametru / 2,",
  "v.forward(v.check((s) => s.forma?.tip !== 'toroidala' || s.forma.raza <= s.diametru / 2,", 'doc',
  'raza colțului cât jumătatea diametrului primită (a doua scriere a bilei)')
o('D03', MG, "        if (ob(s) && ob(s['forma']) && s['forma']['tip'] === 'toroidala') {", "        if (ob(s) && ob(s['forma']) && s['forma']['tip'] === 'toroidală') {",
  'doc', 'un v30 cu o freză toroidală migrat pe tăcute la v31')
o('D04', MG, "      for (const [cale, s] of frezeOperatieBrute(o)) {\n        if (ob(s) && ob(s['forma']) && s['forma']['tip'] === 'toroidala') {",
  "      for (const [cale, s] of frezeOperatieBrute(o).slice(0, 1)) {\n        if (ob(s) && ob(s['forma']) && s['forma']['tip'] === 'toroidala') {",
  'doc', 'migrarea judecă doar freza operației: o toroidală de rest într-un v30 trece')

# ── Lucrarea și fereastra exportului ─────────────────────────────────────────────────────────────────────────────────
o('L01', FF, "  if (forma?.tip === 'toroidala') return 'toroidala';\n", '', 'toro', 'toroidala „merge” pe operații ca o plată')
# 3.Bs (23.12): mutată pe codul de azi (99cd4b623: felFrezei numește și profilul, ramura toroidalei e acum înaintea lui)
o('L02', FF, "forma.tip === 'toroidala' ? 'toroidală' : forma.tip === 'profil'", "forma.tip === 'profil'", 'toro',
  'motivele numesc toroidala „în V”')
# 3.Bs (23.12): mutată pe codul de azi (aea57b7c3, cf67e8580: refuzul toroidalei ține cont de calea frezei și de motivul formei
# pe operație; greșeala rămâne refuzul doar al frezei operației)
o('L03', JB, "        if (scula.forma?.tip === 'toroidala' && !(cale === 'scula' && motivRotunda === null)) {",
  "        if (scula.forma?.tip === 'toroidala' && cale === 'scula' && motivRotunda !== null) {", 'toro',
  'o toroidală de rest, a fundului plat sau a dopului se taie pe tăcute ca o plată')
# 3.Bs (23.12): mutată pe codul de azi (aea57b7c3, cf67e8580: profilul cu toroidala se taie acum, și buzunarul; greșeala
# de același fel: o operație scoasă de tot din judecata frezelor ei, aici buzunarul, cu frezele de rest și ale dopului)
o('L04', JB, "      for (const { cale, scula } of frezeleOperatiei(o)) {\n        if (scula.forma?.tip === 'toroidala'",
  "      for (const { cale, scula } of frezeleOperatiei(o).filter(() => o.tip !== 'buzunar')) {\n        if (scula.forma?.tip === 'toroidala'",
  'toro', 'buzunarul cu o toroidală de rest sau a dopului se taie pe tăcute ca o plată')
# 3.Bs (23.12): mutată pe codul de azi (91009cf6d, 16.A↑e-4: rândul poartă acum bila și toroidala; greșeala rămâne lista neagră
# în locul celei albe: o formă necunoscută primește rând). În aplicație e practic echivalentă: ușa nu lasă altă formă, iar
# sculaDinFreza nu dă alta; o prinde doar aserțiunea pe contract cu „conica” (toroidala.lucrare.test.ts:108).
o('L05', FF, "  return forma === undefined || forma.tip === 'v' || forma.tip === 'bila' || forma.tip === 'toroidala' || forma.tip === 'profil';",
  "  return true;", 'toro',
  'fereastra exportului face rând unei forme pe care copia rândului n-o poartă: Exportă ar scrie o plată în locul ei')
# 3.Bs (23.12): mutată pe codul de azi (91009cf6d: operatieCuRand judecă fiecare freză cu calea ei, pe mai multe rânduri)
o('L06', FF, "    && frezeleOperatiei(o).every((f) => formaPeRand(f.scula.forma)\n      && (f.cale === 'scula' ||",
  "    && [{ cale: 'scula', scula: o.scula }].every((f) => formaPeRand(f.scula.forma)\n      && (f.cale === 'scula' ||", 'toro',
  'rândul ferestrei judecă doar freza operației: o toroidală de rest ajunge pe rând')

SETURI = {
    'sim': ['test/unit/simulare.toroidala.test.ts'],
    'sim2': ['test/unit/simulare.toroidala.test.ts', 'test/unit/simulare.scule.test.ts'],
    'doc': ['test/unit/document.v31.oracol.test.ts'],
    'toro': ['test/unit/toroidala.lucrare.test.ts'],
}

E2E = []
