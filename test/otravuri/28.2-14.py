# Lista de otrăvuri a feliei 28.2↑-14: docul din stânga al Clasicului cu filele Proiect și Vectori; straturile după felul
# tăieturii, cu ochiul (pânza nu le desenează) și lacătul (clicul și cadrul nu le aleg), doar pe ecran; plus locul în pornire
# (ștergerea selecției, cu calculul la cerere).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/app/straturiRol.ts'
D = 'src/app/desen.ts'
A = 'src/model/alegere.ts'
AA = 'src/ui/actiuniAlegere.ts'
E = 'src/app/Editare.tsx'
B = 'src/app/BaraMeniuri.tsx'
C = 'src/app/baraMeniuri.css'
AD = 'src/ui/actiuniDocument.ts'
SETURI = {
  'rol': ['test/unit/straturiRol.test.ts'],
  'calcul': ['test/unit/actiuni.calcul.test.ts'],
}
E2E = ['test/e2e/clasic.straturi.spec.ts']

o('U01', R, "const k = STRATURI.indexOf(o.tip === 'profil' ? o.latura : o.tip);", "const k = STRATURI.indexOf(o.tip);", 'rol',
  'profilurile nu mai merg după latură: exteriorul și interiorul cad în „fara”')
o('U02', R, "if (k >= 0 && k < cel) cel = k;", "if (k >= 0) cel = k;", 'rol',
  'stratul e al ultimei operații, nu al primei în ordinea straturilor')
o('U03', R, "    return instante ? [{ id, instante }] : [];", "    return [{ id, instante: instante ?? [] }];", 'rol',
  'și straturile fără instanțe apar în fila Vectori')
o('U04', AD, "    return s === true ? dupaCalcul() : s;", "    return s;", 'calcul',
  'ștergerea fără calcul aruncă, în loc să spună că editarea se încarcă')
o('E01', D, ".filter((e) => !ascunse?.has(e.instanta))", "", 'e2e', 'pânza desenează și straturile ascunse')
o('E02', A, "    if (!e || sari?.has(e.instanta)) continue;", "    if (!e) continue;", 'e2e',
  'alegerea nu mai sare instanțele nealegibile: clicul alege cercul ascuns')
o('E03', AA, "  return alegereLa(doc, x, y, toleranta, indexFoaie, doarContur, straturiEcran.citeste()?.nealegibile);",
  "  return alegereLa(doc, x, y, toleranta, indexFoaie, doarContur);", 'e2e', 'clicul pânzei (modulul alegerii) nu mai sare straturile')
o('E04', E, "  return alegereLa(doc, x, y, toleranta, indexFoaie, doarContur, straturiEcran.citeste()?.nealegibile);",
  "  return alegereLa(doc, x, y, toleranta, indexFoaie, doarContur);", 'e2e',
  'editarea (apăsarea de pornire a cadrului) alege stratul blocat')
o('E05', E, ".filter((id) => !nealegibile?.has(id));", ";", 'e2e', 'cadrul prinde și stratul blocat')
o('E06', E, "        if (a || b) nealegibile.add(i);", "        if (b) nealegibile.add(i);", 'e2e',
  'un strat ascuns rămâne de ales cu clicul')
o('E07', E, "    if (!nealegibile || !selectie.some((i) => nealegibile.has(i))) return;",
  "    return;", 'e2e', 'forma aleasă rămâne în selecție după ce i se ascunde stratul (sau după ce trece, prin rol, într-un strat ascuns)')
o('E13', E, "    ruleaza('selectie.din-lista', { alese: () => selectie.filter((i) => !nealegibile.has(i)) });",
  "    ruleaza('selectie.din-lista', { alese: () => selectie.filter((i) => nealegibile.has(i)) });", 'e2e',
  '28.2↑-30: efectul păstrează în selecție tocmai formele din straturile ascunse sau blocate (filtrul întors)')
o('E14', E, "const tinteToate = useMemo(() => tinteFoaie(doc, ascunsePeEcran, !ghidajeAscunsePe, indexFoaie)",
  "const tinteToate = useMemo(() => tinteFoaie(doc, new Set<string>(), !ghidajeAscunsePe, indexFoaie)", 'e2e',
  'recenzia lui -30: desenul se lipește iar de formele unui strat ascuns')
o('E15', E, "    if (!noi) {", "    if (noi) {", 'e2e',
  'recenzia lui -30: mesajul vine la ascunderea stratului formei alese, nu la alegerea din arbore')
o('E16', E, "      pastreazaRefuzul.current = true;\n", "", 'e2e',
  'recenzia lui -30: mesajul alegerii golite e șters de schimbarea selecției pe care chiar el o face')
o('E08', C, ".panou[data-fila='vectori'] > .lista-vectori,", ".panou[data-fila='vectori'] > .lista-vectori-x,", 'e2e',
  'pe fila Vectori, arborele rămâne la vedere sub straturi')
o('E09', C, ".panou[data-deschis='false'] > .file-stanga,", ".panou[data-deschis='false'] > .file-stanga-x,", 'e2e',
  'panoul strâns își arată filele')
o('E10', C, "  margin: 0 calc(var(--tinta, 32px) + var(--sp-5)) var(--sp-2) 0;", "  margin: 0 0 var(--sp-2) 0;", 'e2e',
  'filele intră sub butonul care strânge panoul')
o('E11', B, "    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;\n    e.preventDefault();\n    const urm = file[",
  "    return;\n    e.preventDefault();\n    const urm = file[", 'e2e', 'săgețile nu mai trec între file')
o('E12', B, "    p.tinta.dataset['fila'] = fila;", "    p.tinta.dataset['fila'] = 'proiect';", 'e2e',
  'fila aleasă nu ajunge pe panou: arborele nu se ascunde pe Vectori')
