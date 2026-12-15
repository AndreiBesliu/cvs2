# Lista de otrăvuri a feliei 3.Cx (construcția ca fișier; ADR 0344), alese de autor: citirea fișierului în motor (capul,
# versiunea, marginile, felurile știute, piesele pe care atelierul nu le poate face, id-urile dublate, numele, numărătoarea
# celor sărite), textul fișierului (ordinea câmpurilor, o piesă pe rând), piesele din stocare (`curataModel`, mutată din
# atelier: legăturile fără bază, culoarea, glisarea) și atelierul (butonul oprit pe o construcție goală, construcția nouă
# după cele de acum, numele următor, aleasă, numele fișierului, motivele, piesele judecate prin construire). Plus un martor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'

o('M00', LG, 'const FISIER_CONSTRUCTIE_MAX = 4 * 1024 * 1024, FISIER_PIESE_MAX = 1000;',
  'const FISIER_CONSTRUCTIE_MAX = 4 * 1024 * 1024 , FISIER_PIESE_MAX = 1000;', 'fisier', 'martorul: un spațiu (trebuie să scape)')
# --- citirea fișierului
o('F01', LG, 'if (f.format !== FORMAT_CONSTRUCTIE || !Number.isInteger(f.v)', 'if (!Number.isInteger(f.v)', 'fisier',
  'orice JSON cu `v` și `piese` trece drept construcție')
o('F02', LG, '    if ((f.v as number) > 1) return { ok: false, motiv: "versiune" };', '    if ((f.v as number) > 2) return { ok: false, motiv: "versiune" };', 'fisier',
  'un fișier din versiunea 2 a formatului e citit ca 1')
o('F03', LG, '    if (!f.piese.length) return { ok: false, motiv: "gol" };\n', '', 'fisier', 'fără piese: motivul „nimic”, nu „gol”')
o('F04', LG, '    if (f.piese.length > FISIER_PIESE_MAX) return { ok: false, motiv: "multe" };', '    if (f.piese.length >= FISIER_PIESE_MAX) return { ok: false, motiv: "multe" };', 'fisier',
  'exact 1 000 de piese refuzate')
o('F05', LG, 'if (typeof text !== "string" || text.length > FISIER_CONSTRUCTIE_MAX) return', 'if (typeof text !== "string") return', 'fisier',
  'fără marginea de 4 MB în motor')
o('F06', LG, 'Object.prototype.hasOwnProperty.call(TIPURI, d.tip)', 'd.tip in TIPURI', 'fisier',
  'un fel care e un nume al obiectelor din JavaScript („constructor”, „toString”) trece drept piesă')
o('F07', LG, ' && (!seFace || seFace(d as PiesaStocata["def"]));', ';', 'fisier', 'piesele pe care atelierul nu le poate face intră')
o('F08', LG, 'p["id"].length <= 64 && !vazute.has(p["id"]) ? p["id"] : idNou();', 'p["id"].length <= 64 ? p["id"] : idNou();', 'fisier',
  'un id dublat rămâne: legătura poate merge la a doua piesă')
o('F09', LG, 'typeof p["id"] === "string" && p["id"] && p["id"].length <= 64 &&', 'typeof p["id"] === "string" && p["id"] &&', 'fisier',
  'un id oricât de lung rămâne')
o('F10', LG, 'sarite: f.piese.length - piese.length };', 'sarite: bune.length - piese.length };', 'fisier',
  'cele sărite numărate doar printre cele cu felul știut')
o('F11', LG, '    return { ok: true, nume: curataNume(f.nume), piese,', '    return { ok: true, nume: typeof f.nume === "string" ? f.nume : "", piese,', 'fisier',
  'numele din fișier nu se curăță (spațiile, cele 60 de caractere)')
o('F12', LG, '    if (!piese.length) return { ok: false, motiv: "nimic" };\n', '', 'fisier',
  'nicio piesă care se poate face: o construcție goală, în loc de refuz')
# --- textul fișierului
o('T01', LG, '...(p.prins ? { prins: { de: p.prins.de, a: p.prins.a, b: p.prins.b, unghi: p.prins.unghi, alunec: p.prins.alunec } } : {}),',
  '...(p.prins ? { prins: p.prins } : {}),', 'fisier', 'legătura scrisă cu câmpurile în ordinea primită (alt text pentru aceeași construcție)')
o('T02', LG, '"\\n" + piese.map(rand).join(",\\n") + "\\n"', 'piese.map(rand).join(",")', 'fisier', 'toate piesele pe un rând')
o('T03', LG, "x: p.x, y: p.y, z: p.z, rot: p.rot, culoare: p.culoare,\n", "x: p.x, y: p.y, z: p.z, rot: p.rot,\n", 'fisier',
  'culoarea nu se scrie (se pierde la deschidere)')
# --- piesele din stocare (curataModel, mutată din atelier)
o('C01', LG, '    for (const x of m) if (x.prins && (x.prins.de === x.id || !m.some(y => y.id === x.prins!.de))) delete x.prins;\n    return m;\n  }\n  const FORMAT',
  '    return m;\n  }\n  const FORMAT', 'fisier', 'legătura fără bază (sau cu piesa însăși) rămâne')
o('C02', LG, 'alunec: Number.isFinite(q.alunec) ? Math.max(-200, Math.min(200, q.alunec!)) : 0 };\n        if (l && typeof l === "object" && Array.isArray(l.m) && l.m.length === 9',
  'alunec: Number.isFinite(q.alunec) ? q.alunec! : 0 };\n        if (l && typeof l === "object" && Array.isArray(l.m) && l.m.length === 9', 'fisier',
  'glisarea nu se mai ține în ±200 mm')
o('C03', LG, 'culoare: /^#[0-9a-f]{6}$/i.test(x!.culoare) ? x!.culoare : "#c8322b" };\n        // legatura si locul liber (ADR 0284, 3.Cf), doar cu forma buna',
  'culoare: x!.culoare };\n        // legatura si locul liber (ADR 0284, 3.Cf), doar cu forma buna', 'fisier', 'orice culoare intră (și „rosu”)')
# --- atelierul
o('A01', AT, '"${model.length ? "" : " disabled"}>Salvează ca fișier</button>', '">Salvează ca fișier</button>', 'e2e',
  '„Salvează ca fișier” pornit și pe o construcție goală')
o('A02', AT, '    constructii.push(c); treciPe(c);\n    toast(tr`„${numeC(c)}” e în model.` + sariteFisier(r.sarite));',
  '    constructii.splice(constructii.indexOf(tineConstructia()), 1, c); treciPe(c);\n    toast(tr`„${numeC(c)}” e în model.` + sariteFisier(r.sarite));', 'e2e',
  'construcția din fișier ia locul celei alese')
o('A03', AT, 'const c: Constructie = { id: idNou(), nume: r.nume ? Lego.numeLiber(constructii.map(numeC), r.nume) : "",',
  'const c: Constructie = { id: idNou(), nume: r.nume,', 'e2e', 'numele din fișier rămâne, chiar luat (două „Șasiu cu patru roți”)')
o('A04', AT, '    constructii.push(c); treciPe(c);\n    toast(tr`„${numeC(c)}” e în model.` + sariteFisier(r.sarite));',
  '    constructii.push(c); dupaModel();\n    toast(tr`„${numeC(c)}” e în model.` + sariteFisier(r.sarite));', 'e2e', 'construcția nouă nu e aleasă')
o('A05', AT, '    void salveazaFisier(nume + ".json", Lego.constructieInFisier(c.nume, c.model), "application/json");',
  '    void salveazaFisier(nume + ".stl", Lego.constructieInFisier(c.nume, c.model), "application/json");', 'e2e', 'numele fișierului greșit')
o('A06', AT, 'const r = Lego.constructieDinFisier(text, idNou, def => corpSigur(def as Def) !== null);',
  'const r = Lego.constructieDinFisier(text, idNou);', 'e2e', 'piesele nu sunt judecate prin construire (o cărămidă fără celule intră)')
o('A07', AT, '      : m === "versiune" ? tr("Construcția e dintr-o versiune mai nouă a lui Easy 3Draw: actualizează extensia, apoi deschide-o din nou.")\n      : m === "gol" ?',
  '      : m === "gol" ?', 'e2e', 'o versiune mai nouă, spusă „nu e o construcție”')
o('A08', AT, '    void salveazaFisier(nume + ".json", Lego.constructieInFisier(c.nume, c.model), "application/json");',
  '    void salveazaFisier(nume + ".json", Lego.constructieInFisier(c.nume, c.model.slice(1)), "application/json");', 'e2e',
  'prima piesă lipsește din fișier')
o('A09', AT, '      i.value = "";\n      if (f) void deschideConstructia(f);', '      if (f) void deschideConstructia(f);', 'e2e', 'câmpul fișierului nu se golește (același fișier nu se mai deschide din nou din fereastra sistemului)')
o('A10', AT, '    const curataModel = (lista: InModel[]): InModel[] => Lego.curataModel(lista, idNou) as InModel[];',
  '    const curataModel = (lista: InModel[]): InModel[] => lista;', 'e2e', 'modelul din stocare nu se mai curăță')

SETURI = {
    'fisier': ['test/unit/trenulet.constructieFisier.test.ts'],
    'fisier2': ['test/unit/trenulet.constructieFisier.test.ts', 'test/unit/trenulet.constructii.test.ts', 'test/unit/trenulet.engleza.test.ts'],
}
E2E = ['test/e2e/trenulet.constructieFisier.spec.ts', 'test/e2e/trenulet.constructii.spec.ts']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
