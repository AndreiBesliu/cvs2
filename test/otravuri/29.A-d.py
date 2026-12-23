# Lista de otrăvuri a feliei 29.A↑d (ADR 0400 §G 25: fila Abonamente din `/admin`), 07.12.2026, alese de autor: prețurile
# în euro ca text, ziua de sfârșit, nivelul și reducerea noi, catalogul din formular (id-urile Stripe păstrate, greșelile pe
# câmp, judecata), „schimbat”, fila văzută doar cu permisiunea, istoricul în citire. Prinse de
# `test/unit/admin.abonamente.test.ts` și `admin.personal.test.ts` (set `u`) și, pe emulatoare, de
# `functions/test/abonamente.emulator.test.ts` (set `e`). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FO = 'src/admin/abonamente/formular.ts'
PD = 'src/admin/personal/date.ts'
AC = 'functions/src/abonamente/actiuni.ts'

o('D00', FO, "const ZI_MS = 86_400_000;", "const ZI_MS = 86_400_000;\nconst NEFOLOSIT_D = 1;", 'u', 'martorul (trebuie să scape)')
o('D01', FO, "  const m = /^(\\d{1,6})(?:[.,](\\d{1,2}))?$/.exec(t);", "  const m = /^(\\d{1,6})(?:[.,](\\d{1,3}))?$/.exec(t);", 'u',
  'un preț cu trei zecimale trece (rotunjit pe tăcute)')
o('D02', FO, "  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));", "  return Number(m[1]) * 100 + Number(m[2] ?? '0');", 'u',
  '„0,5” înseamnă 5 cenți, nu 50')
o('D03', FO, "  return c === 0 ? String(e) : `${e}${limba === 'ro' ? ',' : '.'}${String(c).padStart(2, '0')}`;",
  "  return c === 0 ? String(e) : `${e}.${String(c).padStart(2, '0')}`;", 'u', 'în română, prețul cu punct')
o('D04', FO, "  if (!Number.isFinite(ms) || ziDin(ms) !== text.trim()) return null;", "  if (!Number.isFinite(ms)) return null;", 'u',
  'o zi care nu există (30 februarie) trece')
o('D05', FO, "  return ms + ZI_MS - 1;", "  return ms;", 'u', 'reducerea se termină la începutul zilei, nu la sfârșitul ei')
# 3.Bs (23.12): mutată pe codul de azi (0e429174f: rândul nivelului poartă și ordinea scrisă în câmpuri)
o('D06', FO, "preturi: { luna: { ...n.nivel.preturi.luna, suma: luna ?? 0 }, an: { ...n.nivel.preturi.an, suma: an ?? 0 } } };",
  "preturi: { luna: { suma: luna ?? 0, stripe: null }, an: { suma: an ?? 0, stripe: null } } };", 'u',
  'formularul pierde id-urile Stripe ale prețurilor')
o('D07', FO, "    if (luna === null) greseala(n.cheie, 'luna');\n", '', 'u', 'un preț de neînțeles nu e greșeala câmpului lui')
o('D08', FO, "  const probleme = problemeCatalog(catalog);", "  const probleme: ProblemaCatalog[] = [];", 'u',
  'judecata catalogului nu se face înainte de „Salvează”')
o('D09', FO, "  return citit === null || stabil(catalogCurat(r.catalog)) !== stabil(catalogCurat(citit));", "  return citit === null || r.catalog !== citit;", 'u',
  'un catalog neschimbat pare schimbat (Salvează pornit fără motiv)')
o('D10', FO, "  for (let i = 1; ; i++) if (!folosite.has(`${baza}-${i}`)) return `${baza}-${i}`;", "  return `${baza}-${folosite.size + 1}`;", 'u',
  'id-ul nivelului nou nu ocolește unul folosit')
o('D11', FO, "  ...n, capabilitati: CAPABILITATI.filter((x) => (x === c ? are : n.capabilitati.includes(x))),",
  "  ...n, capabilitati: are ? [...n.capabilitati, c] : n.capabilitati.filter((x) => x !== c),", 'u',
  'capabilitățile în ordinea bifării, nu a catalogului')
# 3.Bs (23.12): mutată pe codul de azi (0e429174f: reducerea poartă și durata citită din câmpuri)
o('D12', FO, "    return { ...r.reducere, cod: r.reducere.cod.trim().toUpperCase(), valoare: valoare ?? 0, durata, pana, maxFolosiri };",
  "    return { ...r.reducere, cod: r.reducere.cod.trim(), valoare: valoare ?? 0, durata, pana, maxFolosiri };", 'u',
  'codul promoțional rămâne cu litere mici')
o('D13', PD, "  abonamente: ['abonamente.administreaza'],", "  abonamente: 'owner',", 'u', 'fila nu se vede cu „Abonamente: administrează”')
o('D14', AC, "  const q = await refCatalog(db).collection('istoric').orderBy('catalog.versiune', 'desc').limit(VERSIUNI_ARATATE).get();",
  "  const q = await refCatalog(db).collection('istoric').orderBy('cand', 'desc').limit(VERSIUNI_ARATATE).get();", 'e',
  'istoricul după ceas, nu după versiune')
o('D15', AC, "  const q = await refCatalog(db).collection('istoric').orderBy('catalog.versiune', 'desc').limit(VERSIUNI_ARATATE).get();",
  "  const q = await refCatalog(db).collection('istoric').orderBy('catalog.versiune', 'desc').get();", 'e', 'istoricul fără plafon')

SETURI = {
    'u': ['test/unit/admin.abonamente.test.ts', 'test/unit/admin.personal.test.ts'],
    'e': ['functions/test/abonamente.emulator.test.ts'],
}
