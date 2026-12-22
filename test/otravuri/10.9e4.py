# Lista de otrăvuri a feliei 10.9↑e-4 (catalogul controalelor: „necunoscut din principiu”, cu oracolul care rulează
# fragmentele; ADR 0262), 22.12.2026, alese de autor. Înlocuiește lista 10.9e3 (codul ei a fost rescris). Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'scripts/catalog-valori.ts'
C = 'scripts/catalog-controale.ts'

o('Y01', V, "    return l?.lista ? { dinLista: l, atinsa: false } : null;", "    return null;", 'ca', 'constanta de modul nu se mai citește')
o('Y02', V, "        const lista = modul && s.kind === 'const' && id?.type === 'Identifier'", "        const lista = s.kind === 'const' && id?.type === 'Identifier'", 'ca', 'și o constantă locală dă lista')
o('Y03', V, "    for (let d: Domeniu | null = this; d; d = d.parinte) {", "    for (let d: Domeniu | null = this; d; d = null) {", 'ca', 'legarea se caută doar în domeniul de acum')
o('Y04', V, "    if (primul && deLaMap) return deLaMap;", "    if (deLaMap) return deLaMap;", 'ca', 'și al doilea parametru al lui .map ia lista')
o('Y05', V, "      if (!v) return null;\n      toate.push(...v);", "      if (!v) continue;\n      toate.push(...v);", 'ca', 'uniunea deschisă (| string) citită')
o('Y06', V, "        for (const v of legate(x.param)) dom.nume.set(v, necunoscut());\n        this.valoriImplicite(x.param, dom);", "        this.valoriImplicite(x.param, dom);", 'ca', 'catch nu leagă numele')
o('Y07', V, "    for (const v of variabileVar(f.body)) dom.nume.set(v, necunoscut());", "", 'ca', 'var din funcție nu ascunde parametrul')
o('Y08', V, "        if (q.type === 'AssignmentPatternProperty') legate(q.key, acc);", "", 'ca', 'destructurarea { k } nu leagă')
o('Y09', V, "    if (v === null) return null;\n    valori.push(v);", "    if (v === null) continue;\n    valori.push(v);", 'ca', 'o listă cu un element care nu e șir')
o('Y10', V, "    return a && b ? [...a, ...b] : null;", "    return a;", 'ca', 'doar prima ramură a condiției')
o('Y11', V, "        rezultat = rezultat.flatMap((r) => parte.map((p) => r + p));", "        rezultat = rezultat.map((r) => r + parte[0]);", 'ca', 'doar prima valoare a unei părți din șablon')
o('Y12', V, "  while (x && (x.type === 'ParenthesisExpression' || TS_EXPRESII.has(x.type))) x", "  while (x && (x.type === 'ParenthesisExpression')) x", 'ca', 'as const nu se desface')
o('Y13', C, "    const potrivite = citite && citite.length === aparitii.length ? citite : null;", "    const potrivite = citite ?? null;", 'ca', 'aparițiile din text și din arbore, potrivite orbește')
o('Y14', V, "          this.functie(cb, d, this.dinLista(callee.object, d),", "          this.functie(cb, d, null,", 'ca', 'lista lui .map nu ajunge la parametru')
o('Y15', V, "sir(prop, 'value') === 'map' && cb) {", "cb) {", 'ca', 'orice metodă cu o funcție ia lista, nu doar .map')
o('Y16', V, "          if (init.kind !== 'var') for (const dc of noduri(init.declarations))", "          if (false) for (const dc of noduri(init.declarations))", 'ca', 'for … of nu leagă numele')
o('Y17', V, "    declaratii(noduri(x.stmts), dom, false);\n    if (x.type === 'SwitchStatement')", "    if (x.type === 'SwitchStatement')", 'ca', 'const dintr-un bloc nu leagă numele')
o('Y18', V, "      for (const [k, v] of Object.entries(n)) if (k !== 'span') this.parcurge(v, d);\n      return;\n    }\n    const x = n;", "      return;\n    }\n    const x = n;", 'ca', 'argumentele apelurilor nu se parcurg')
o('Y19', V, "        if (l?.lista) l.atinsa = true;", "", 'ca', 'lista dată mai departe rămâne citită')
o('Y20', V, "    if (!l || l.atinsa) return null;", "    if (!l) return null;", 'ca', 'o legare atinsă rămâne citită')
o('Y21', V, "    if (l.dinLista && !l.dinLista.atinsa && l.dinLista.lista)", "    if (l.dinLista && l.dinLista.lista)", 'ca', 'o listă de modul atinsă rămâne citită prin .map')
o('Y22', V, "      if (o?.type === 'Identifier') this.atinge(sir(o, 'value'), d);\n      this.parcurge(x, d);", "      this.parcurge(x, d);", 'ca', 'FEL.length = … nu atinge lista')
o('Y23', V, "    for (const v of legate(x)) this.atinge(v, d);", "", 'ca', 'destructurarea ca țintă nu atinge')
o('Y24', V, "      case 'UpdateExpression':\n        this.tinta(x.argument, d);", "      case 'UpdateExpression':\n        this.parcurge(x.argument, d);", 'ca', 'k++ nu atinge')
o('Y25', V, "        if (x.operator === 'delete') this.tinta(x.argument, d);", "        if (false) this.tinta(x.argument, d);", 'ca', 'delete FEL[0] nu atinge lista')
o('Y26', V, "          this.tinta(init, dom);", "          this.parcurge(init, dom);", 'ca', 'for (k of w) nu atinge')
o('Y27', V, "  'toString',\n]);", "  'toString', 'push', 'sort',\n]);", 'ca', 'push și sort luate drept metode care nu schimbă lista')
o('Y28', V, "      case 'MethodProperty':\n        this.cheie(x.key, d);\n        this.functie(x, d, null, null);\n        return;\n", "", 'ca', 'metoda unui obiect literal nu-și leagă parametrii')
o('Y29', V, "      if (!x.type.startsWith('Ts') || TS_CU_COD.has(x.type)) this.necunoscut = true;", "      if (TS_CU_COD.has(x.type)) this.necunoscut = true;", 'ca', 'un tip necunoscut nu face fișierul necunoscut')
o('Y30', V, "const TS_CU_COD = new Set(['TsModuleDeclaration', ", "const TS_CU_COD = new Set([", 'ca', 'namespace citit ca un tip')

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts', 'test/unit/utilizare.catalog.oracol.test.ts'],
}
E2E = []
