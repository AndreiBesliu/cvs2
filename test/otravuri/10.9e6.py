# Lista de otrăvuri a feliei 10.9↑e-6 (catalogul controalelor: o singură regulă pentru funcția dată lui .map, pe orice listă;
# ADR 0262), 22.12.2026, alese de autor. Înlocuiește lista 10.9e5: ia otrăvurile ei (Z03–Z06 și Z12 mutate pe funcția
# comună `functieAdmisa`) și adaugă Z14–Z15. Z13 rămâne scoasă (practic echivalentă, vezi 10.9e5). Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'scripts/catalog-valori.ts'
C = 'scripts/catalog-controale.ts'

o('Y01', V, "    return l?.lista ? { dinLista: l, atinsa: false } : null;", "    return null;", 'ca', 'constanta de modul nu se mai citește')
o('Y03', V, "    for (let d: Domeniu | null = this; d; d = d.parinte) {", "    for (let d: Domeniu | null = this; d; d = null) {", 'ca', 'legarea se caută doar în domeniul de acum')
o('Y05', V, "      if (!v) return null;\n      toate.push(...v);", "      if (!v) continue;\n      toate.push(...v);", 'ca', 'uniunea deschisă (| string) citită')
o('Y06', V, "        for (const v of legate(x.param)) dom.nume.set(v, necunoscut());\n        this.valoriImplicite(x.param, dom);", "        this.valoriImplicite(x.param, dom);", 'ca', 'catch nu leagă numele')
o('Y07', V, "    for (const v of variabileVar(f.body)) dom.nume.set(v, necunoscut());", "", 'ca', 'var din funcție nu ascunde parametrul')
o('Y08', V, "        if (q.type === 'AssignmentPatternProperty') legate(q.key, acc);", "", 'ca', 'destructurarea { k } nu leagă')
o('Y09', V, "    if (v === null) return null;\n    valori.push(v);", "    if (v === null) continue;\n    valori.push(v);", 'ca', 'o listă cu un element care nu e șir')
o('Y10', V, "    return a && b ? [...a, ...b] : null;", "    return a;", 'ca', 'doar prima ramură a condiției')
o('Y11', V, "        rezultat = rezultat.flatMap((r) => parte.map((p) => r + p));", "        rezultat = rezultat.map((r) => r + parte[0]);", 'ca', 'doar prima valoare a unei părți din șablon')
o('Y12', V, "  while (x && (x.type === 'ParenthesisExpression' || TS_EXPRESII.has(x.type))) x", "  while (x && (x.type === 'ParenthesisExpression')) x", 'ca', 'as const nu se desface')
o('Y13', C, "    const potrivite = citite && citite.length === aparitii.length ? citite : null;", "    const potrivite = citite ?? null;", 'ca', 'aparițiile din text și din arbore, potrivite orbește')
o('Y14', V, "          this.functie(cb, d, this.dinLista(callee.object, cb, d), cb.type", "          this.functie(cb, d, null, cb.type", 'ca', 'lista lui .map nu ajunge la parametru')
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
o('Y28', V, "      case 'MethodProperty':\n        this.cheie(x.key, d);\n        this.functie(x, d, null, null);\n        return;\n", "", 'ca', 'metoda unui obiect literal nu-și leagă parametrii')
o('Y29', V, "      if (!x.type.startsWith('Ts') || TS_CU_COD.has(x.type)) this.necunoscut = true;", "      if (TS_CU_COD.has(x.type)) this.necunoscut = true;", 'ca', 'un tip necunoscut nu face fișierul necunoscut')
o('Y30', V, "const TS_CU_COD = new Set(['TsModuleDeclaration', ", "const TS_CU_COD = new Set([", 'ca', 'namespace citit ca un tip')
o('Y02', V, "        const lista = modul && !exportata && s.kind === 'const' && id?.type === 'Identifier'", "        const lista = s.kind === 'const' && id?.type === 'Identifier'", 'ca', 'și o constantă locală dă lista')
o('Y04', V, "  if (primul && deLaMap) return deLaMap;", "  if (deLaMap) return deLaMap;", 'ca', 'și al doilea parametru al lui .map ia lista')
o('Y15', V, "        if (callee && metoda === 'map' && cb) {", "        if (callee && cb) {", 'ca', 'orice metodă cu o funcție ia lista, nu doar .map')
# 10.9↑e-5: lista albă a formelor, parametrii obligatorii, lista exportată.
o('Z01', V, "        const lista = modul && !exportata && s.kind", "        const lista = modul && s.kind", 'ca', 'o listă exportată rămâne citită')
o('Z02', V, "  if (pat?.type !== 'Identifier' || pat.optional === true) return necunoscut();", "  if (pat?.type !== 'Identifier') return necunoscut();", 'ca', 'parametrul opțional își dă tipul')
o('Z07', V, "          if (!permisa) { this.parcurge(callee.object, d); this.parcurge(args, d); return; }", "          if (!permisa) { this.parcurge(args, d); return; }", 'ca', 'o formă nepermisă nu atinge lista')
o('Z08', V, "  ['map', 2], ['forEach', 2], ['filter', 2], ['some', 2], ['every', 2], ['find', 2], ['findIndex', 2], ['reduce', 3],", "  ['map', 3], ['forEach', 3], ['filter', 2], ['some', 3], ['every', 2], ['find', 2], ['findIndex', 2], ['reduce', 4],", 'ca', 'maximele de parametri cu unu în plus')
o('Z09', V, "        if (!(lungime && this.listaDeModul(x.object, d))) this.parcurge(x.object, d);", "        if (!this.listaDeModul(x.object, d)) this.parcurge(x.object, d);", 'ca', 'orice proprietate (FEL.map luat fără apel) lasă lista citită')
o('Z10', V, "        if (!(lungime && this.listaDeModul(x.object, d))) this.parcurge(x.object, d);", "        this.parcurge(x.object, d);", 'ca', 'FEL.length face lista necunoscută (prea strict)')
o('Z11', V, "const FARA_FUNCTIE = new Set(['includes', 'indexOf', 'join', 'at']);", "const FARA_FUNCTIE = new Set(['includes', 'indexOf', 'join', 'at', 'slice', 'concat']);", 'ca', 'slice și concat permise')
# 10.9↑e-5 mutate pe funcția comună, și 10.9↑e-6.
o('Z03', V, "  if (maxim === undefined || cb?.type !== 'ArrowFunctionExpression') return false;", "  if (maxim === undefined || cb === null) return false;", 'ca', 'o function (cu arguments) e admisă')
o('Z04', V, "  return params.length <= maxim && params.every((q) => q.type !== 'RestElement');", "  return params.every((q) => q.type !== 'RestElement');", 'ca', 'al treilea parametru admis')
o('Z05', V, "  return params.length <= maxim && params.every((q) => q.type !== 'RestElement');", "  return params.length <= maxim;", 'ca', 'parametrul rest admis')
o('Z06', V, "          const permisa = CU_FUNCTIE.has(metoda) ? functieAdmisa(cb, metoda) : FARA_FUNCTIE.has(metoda);", "          const permisa = CU_FUNCTIE.has(metoda) ? functieAdmisa(cb, metoda) : true;", 'ca', 'orice metodă fără funcție e permisă (push, sort, slice)')
o('Z12', V, "            this.functie(cb, d, this.dinLista(callee.object, cb, d), null);\n            this.parcurge(args.slice(1), d);", "            this.functie(cb, d, null, null);\n            this.parcurge(args.slice(1), d);", 'ca', 'lista de modul nu ajunge la parametrul lui .map')
o('Z14', V, "    if (!functieAdmisa(cb, 'map')) return null;\n", "", 'ca', 'lista scrisă pe loc ia orice funcție (al treilea parametru, arguments, rest)')
o('Z15', V, "          const permisa = CU_FUNCTIE.has(metoda) ? functieAdmisa(cb, metoda) : FARA_FUNCTIE.has(metoda);", "          const permisa = CU_FUNCTIE.has(metoda) ? cb !== null : FARA_FUNCTIE.has(metoda);", 'ca', 'pe lista de modul, orice funcție scrisă pe loc e permisă')

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts', 'test/unit/utilizare.catalog.oracol.test.ts'],
}
E2E = []
