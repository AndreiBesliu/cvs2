# Lista de otrăvuri a feliei 10.9↑e-3 (catalogul controalelor: valorile citite pe arborele sintactic, după domeniu;
# ADR 0262), 22.12.2026, alese de autor. Înlocuiește listele 10.9e și 10.9e2 (codul lor, pe text, a plecat). Se rulează
# cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'scripts/catalog-valori.ts'
C = 'scripts/catalog-controale.ts'

o('X01', V, "  return l && 'lista' in l ? [...l.lista] : null;", "  return null;", 'ca', 'constanta de modul nu se mai citește')
o('X02', V, "        const lista = modul && s.kind === 'const' && id?.type === 'Identifier'", "        const lista = s.kind === 'const' && id?.type === 'Identifier'", 'ca', 'și o constantă locală dă lista')
o('X03', V, "    for (let d: Domeniu | null = this; d; d = d.parinte) {", "    for (let d: Domeniu | null = this; d; d = null) {", 'ca', 'legarea se caută doar în domeniul de acum')
o('X04', V, "    if (primul && deLaMap) return { valori: deLaMap };", "    if (deLaMap) return { valori: deLaMap };", 'ca', 'și al doilea parametru al lui .map ia lista')
o('X05', V, "      if (!v) return null;\n      toate.push(...v);", "      if (!v) continue;\n      toate.push(...v);", 'ca', 'uniunea deschisă (| string) citită')
o('X06', V, "    if (x.type === 'CatchClause') for (const v of legate(nod(x.param))) dom.nume.set(v, NECUNOSCUT);", "", 'ca', 'catch nu leagă numele')
o('X07', V, "    for (const v of variabileVar(f?.body)) dom.nume.set(v, NECUNOSCUT);", "", 'ca', 'var din funcție nu ascunde parametrul')
o('X08', V, "        if (q.type === 'AssignmentPatternProperty') legate(nod(q.key), acc);", "", 'ca', 'destructurarea { k } nu leagă')
o('X09', V, "    if (v === null) return null;\n    valori.push(v);", "    if (v === null) continue;\n    valori.push(v);", 'ca', 'o listă cu un element care nu e șir')
o('X10', V, "    return a && b ? [...a, ...b] : null;", "    return a;", 'ca', 'doar prima ramură a condiției')
o('X11', V, "        rezultat = rezultat.flatMap((r) => parte.map((p) => r + p));", "        rezultat = rezultat.map((r) => r + parte[0]);", 'ca', 'doar prima valoare a unei părți din șablon')
o('X12', V, "['ParenthesisExpression', 'TsConstAssertion', 'TsAsExpression'", "['ParenthesisExpression', 'TsAsExpression'", 'ca', 'as const nu se desface')
o('X13', C, "    const potrivite = citite && citite.length === aparitii.length ? citite : null;", "    const potrivite = citite ?? null;", 'ca', 'aparițiile din text și din arbore, potrivite orbește')
o('X14', V, "      parcurge(cb, d, iesire, lista);", "      parcurge(cb, d, iesire, null);", 'ca', 'lista lui .map nu ajunge la parametru')
o('X15', V, "    if (prop?.type === 'Identifier' && sir(prop, 'value') === 'map' && cb", "    if (prop?.type === 'Identifier' && cb", 'ca', 'orice parcurgere ia lista, nu doar .map')
o('X16', V, "      if (init?.type === 'VariableDeclaration' && init.kind !== 'var') for", "      if (false) for", 'ca', 'for … of nu leagă numele')
o('X17', V, "    declaratii(noduri(x.stmts), dom, false);\n", "", 'ca', 'const dintr-un bloc nu leagă numele')
o('X18', V, "  if (typeof n === 'object' && n !== null && !eNod(n)) {\n    for (const [k, v] of Object.entries(n)) if (k !== 'span') parcurge(v, d, iesire);", "  if (typeof n === 'object' && n !== null && !eNod(n)) {\n    for (const [k, v] of []) if (k !== 'span') parcurge(v, d, iesire);", 'ca', 'argumentele apelurilor nu se parcurg')
o('X19', V, "    return l && 'valori' in l ? [...l.valori] : null;", "    return l && 'lista' in l ? [...l.lista] : l && 'valori' in l ? [...l.valori] : null;", 'ca', 'un nume legat de o listă luat drept valorile lui')
o('X20', V, "    modul = parseSync(text, { syntax: 'typescript', tsx: fisier.endsWith('.tsx') }) as unknown as Nod;", "    modul = parseSync(text, { syntax: 'typescript', tsx: true }) as unknown as Nod;", 'ca', 'fișierele .ts citite ca TSX')

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts'],
}
E2E = []
