# Lista de otrăvuri a feliei 10.9↑e-9 (catalogul controalelor: regula prudentă după nume, nu după domeniu; ADR 0262),
# 22.12.2026, alese de autor. Înlocuiește lista 10.9e8: păstrează otrăvurile ei al căror cod a rămas (citirea valorilor,
# lista albă, pozițiile, ciocnirile de nume, `enum`) și adaugă W01–W33 pe codul nou al cititorului. W19 (`L[0] = …`
# fără scrierea lui `L`) a fost scoasă, practic echivalentă: o proprietate a listei citită așa e o citire în afara listei albe,
# care face lista necunoscută oricum. W28 a scăpat întâi și a cerut probele parametrului cu valoare implicită. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'scripts/catalog-valori.ts'
C = 'scripts/catalog-controale.ts'

# Din 10.9e8, cu codul neschimbat.
o('Y05', V, "      if (!v) return null;\n      toate.push(...v);", "      if (!v) continue;\n      toate.push(...v);", 'ca', 'uniunea deschisă (| string) citită')
o('Y09', V, "    if (v === null) return null;\n    valori.push(v);", "    if (v === null) continue;\n    valori.push(v);", 'ca', 'o listă cu un element care nu e șir')
o('Y10', V, "    return a && b ? [...a, ...b] : null;", "    return a;", 'ca', 'doar prima ramură a condiției')
o('Y11', V, "        rezultat = rezultat.flatMap((r) => parte.map((p) => r + p));", "        rezultat = rezultat.map((r) => r + parte[0]);", 'ca', 'doar prima valoare a unei părți din șablon')
o('Y12', V, "  while (x && (x.type === 'ParenthesisExpression' || TS_EXPRESII.has(x.type))) x", "  while (x && (x.type === 'ParenthesisExpression')) x", 'ca', 'as const nu se desface')
o('Y29', V, "      if (!x.type.startsWith('Ts') || TS_CU_COD.has(x.type)) this.necunoscut = true;", "      if (TS_CU_COD.has(x.type)) this.necunoscut = true;", 'ca', 'un tip necunoscut nu face fișierul necunoscut')
o('Y30', V, "  'TsModuleDeclaration', 'TsImportEqualsDeclaration', 'TsExportAssignment',", "  'TsImportEqualsDeclaration', 'TsExportAssignment',", 'ca', 'namespace citit ca un tip')
o('Z08', V, "  ['map', 2], ['forEach', 2], ['filter', 2], ['some', 2], ['every', 2], ['find', 2], ['findIndex', 2], ['reduce', 3],", "  ['map', 3], ['forEach', 3], ['filter', 2], ['some', 3], ['every', 2], ['find', 2], ['findIndex', 2], ['reduce', 4],", 'ca', 'maximele de parametri cu unu în plus')
o('Z11', V, "const FARA_FUNCTIE = new Set(['includes', 'indexOf', 'join', 'at']);", "const FARA_FUNCTIE = new Set(['includes', 'indexOf', 'join', 'at', 'slice', 'concat']);", 'ca', 'slice și concat permise')
o('Z03', V, "  if (maxim === undefined || cb?.type !== 'ArrowFunctionExpression') return false;", "  if (maxim === undefined || cb === null) return false;", 'ca', 'o function (cu arguments) e admisă')
o('Z04', V, "  return params.length <= maxim && params.every((q) => q.type !== 'RestElement');", "  return params.every((q) => q.type !== 'RestElement');", 'ca', 'al treilea parametru admis')
o('Z05', V, "  return params.length <= maxim && params.every((q) => q.type !== 'RestElement');", "  return params.length <= maxim;", 'ca', 'parametrul rest admis')
o('Z17', V, "    const poz = octeti.subarray(0, off).toString('utf8').length;", "    const poz = off;", 'ca', 'pozițiile în octeți, nu în indici JS')
o('Z19', V, "primul.span.start + 1 : null;", "primul.span.start : null;", 'ca', 'baza fără `;`-ul din față')
o('Z20', C, "  const dinArbore = atribute.some((a) => text.includes(a)) ? valoriAtribute(text, fisier, atribute) : null;", "  const dinArbore = text.includes('={') ? valoriAtribute(text, fisier, atribute) : null;", 'ca', 'fișierul doar cu forma cu spații nu se citește')
o('Z21', C, "      : [...text.matchAll(new RegExp(`(?<![\\\\w-])${escapa(a)}\\\\s*=\\\\s*\\\\{`, 'g'))]", "      : [...text.matchAll(new RegExp(`(?<![\\\\w-])${escapa(a)}=\\\\{`, 'g'))]", 'ca', 'căutarea de rezervă nu vede forma cu spații')
o('Z22', C, "    const aparitii: readonly { poz: number; valori: readonly string[] | null }[] = dinArbore\n      ? (dinArbore.get(a) ?? [])", "    const aparitii: readonly { poz: number; valori: readonly string[] | null }[] = false\n      ? (dinArbore?.get(a) ?? [])", 'ca', 'aparițiile din text (cu comentariile), nu din arbore')
o('Z26', C, "  const refuzuri = [...refuzuriExpresii(judecaExpresii(gasite)), ...ciocniriNume(nume)];", "  const refuzuri = [...refuzuriExpresii(judecaExpresii(gasite))];", 'ca', 'două valori cu același nume nu opresc scriptul')
o('Z27', C, "  return [...nume].filter(([, v]) => v.size > 1)", "  return [...nume].filter(([, v]) => v.size > 2)", 'ca', 'ciocnirea a două valori nu se vede')
o('Z28', C, "    v.add(`${atribut}=\"${valoare}\"`);", "    v.add(`${atribut}=\"${valoare.toLowerCase()}\"`);", 'ca', 'valorile comparate fără litere mari (RGuilloche = rGuilloche)')
o('Z31', V, "  // Inițializatorii unui `enum` sunt cod (felia 10.9↑e-8); în sursa editorului, `erasableSyntaxOnly` îl refuză oricum.\n  'TsEnumDeclaration',\n", "", 'ca', 'enum citit ca un tip')

# 10.9↑e-9: legările, scrierile și citirile, după nume.
o('W01', V, "        if (legare) n.legari.push({ ...legare(x), poz });\n        else n.scrieri.push(poz);", "        if (legare) n.legari.push({ ...legare(x), poz });", 'ca', 'scrierile nu se numără')
o('W02', V, "    if (n.legari.some((c) => c !== ales && inauntru(c.poz)) || n.scrieri.some(inauntru)) return null;", "    if (n.scrieri.some(inauntru)) return null;", 'ca', 'o altă legare în funcție nu contează')
o('W03', V, "    if (n.legari.some((c) => c !== ales && inauntru(c.poz)) || n.scrieri.some(inauntru)) return null;", "    if (n.legari.some((c) => c !== ales && inauntru(c.poz))) return null;", 'ca', 'o scriere în funcție nu contează')
o('W05', V, "    for (const c of n.legari) if (c.end !== Infinity && c.start <= poz && poz <= c.end && (!l || c.end - c.start < l.end - l.start)) l = c;", "    for (const c of n.legari) if (c.end !== Infinity && (!l || c.end - c.start < l.end - l.start)) l = c;", 'ca', 'atributul în afara funcției care leagă')
o('W06', V, "    for (const c of n.legari) if (c.end !== Infinity && c.start <= poz && poz <= c.end && (!l || c.end - c.start < l.end - l.start)) l = c;", "    for (const c of n.legari) if (c.end !== Infinity && c.start <= poz && poz <= c.end && (!l || c.end - c.start > l.end - l.start)) l = c;", 'ca', 'cea mai largă funcție, nu cea mai strâmtă')
o('W07', V, "    const ll = m && m.legari.length === 1 && m.scrieri.length === 0 && m.citiriAlte === 0 ? m.legari[0] : undefined;", "    const ll = m && m.scrieri.length === 0 && m.citiriAlte === 0 ? m.legari[0] : undefined;", 'ca', 'lista de modul legată de două ori')
o('W08', V, "    const ll = m && m.legari.length === 1 && m.scrieri.length === 0 && m.citiriAlte === 0 ? m.legari[0] : undefined;", "    const ll = m && m.legari.length === 1 && m.citiriAlte === 0 ? m.legari[0] : undefined;", 'ca', 'lista de modul scrisă')
o('W09', V, "    const ll = m && m.legari.length === 1 && m.scrieri.length === 0 && m.citiriAlte === 0 ? m.legari[0] : undefined;", "    const ll = m && m.legari.length === 1 && m.scrieri.length === 0 ? m.legari[0] : undefined;", 'ca', 'lista de modul dată mai departe')
o('W10', V, "    if (this.periculos) return null;\n    const n = this.nume.get(v);\n    if (!n) return null;", "    const n = this.nume.get(v);\n    if (!n) return null;", 'ca', 'eval și arguments nu opresc citirea')
o('W11', V, "        const v = simplu && numita ? valoriTip(pat.typeAnnotation) : null;", "        const v = simplu ? valoriTip(pat.typeAnnotation) : null;", 'ca', 'tipul unei funcții scrise pe loc ca argument citit')
o('W12', V, "      const simplu = pat?.type === 'Identifier' && pat.optional !== true;", "      const simplu = pat?.type === 'Identifier';", 'ca', 'parametrul opțional își dă tipul')
o('W13', V, "        if (simplu && i === 0 && deLaMap) return { fel: 'map', ...deLaMap, start: l.start, end: l.end };", "        if (simplu && deLaMap) return { fel: 'map', ...deLaMap, start: l.start, end: l.end };", 'ca', 'și al doilea parametru al lui .map ia lista')
o('W14', V, "      const deLaMap = metoda === 'map' && permisa ? (scrisa", "      const deLaMap = permisa ? (scrisa", 'ca', 'orice metodă cu funcție dă lista, nu doar map')
o('W15', V, "      const deLaMap = metoda === 'map' && permisa ? (scrisa", "      const deLaMap = metoda === 'map' ? (scrisa", 'ca', 'funcția refuzată a lui .map ia lista')
o('W16', V, "    else if (obiect) this.citire(obiect, permisa);", "    else if (obiect) this.citire(obiect, true);", 'ca', 'o formă nepermisă pe listă nu se numără')
o('W17', V, "    const permisa = CU_FUNCTIE.has(metoda) ? functieAdmisa(cb, metoda) : true;", "    const permisa = CU_FUNCTIE.has(metoda) ? cb !== null : true;", 'ca', 'orice funcție scrisă pe loc e admisă')
o('W18', V, "        if (p?.type === 'Identifier' && sir(p, 'value') === 'length' && o?.type === 'Identifier') this.citire(o, true);", "        if (p?.type === 'Identifier' && o?.type === 'Identifier') this.citire(o, true);", 'ca', 'orice proprietate a listei e în lista albă')
o('W20', V, "      case 'AssignmentExpression':\n        this.tipar(x.left, null);", "      case 'AssignmentExpression':\n        this.parcurge(x.left);", 'ca', 'atribuirea nu scrie numele')
o('W21', V, "      case 'UpdateExpression':\n        this.tipar(x.argument, null);", "      case 'UpdateExpression':\n        this.parcurge(x.argument);", 'ca', 'k++ nu scrie')
o('W22', V, "        else this.tipar(st, null);", "        else this.parcurge(st);", 'ca', 'for (k of w) nu scrie')
o('W23', V, "      case 'CatchClause':\n        this.tipar(x.param, this.alta(TOT_FISIERUL));", "      case 'CatchClause':", 'ca', 'catch nu leagă numele')
o('W24', V, "    if (eNod(f) && f.type === 'FunctionExpression') this.tipar(f.identifier, this.alta(l));", "", 'ca', 'numele unei function scrise pe loc nu leagă')
o('W25', V, "      case 'FunctionDeclaration':\n        this.tipar(x.identifier, this.alta(TOT_FISIERUL));", "      case 'FunctionDeclaration':", 'ca', 'o declarație function nu leagă numele')
o('W26', V, "      case 'ClassDeclaration': case 'ClassExpression':\n        this.tipar(x.identifier, this.alta(TOT_FISIERUL));", "      case 'ClassDeclaration': case 'ClassExpression':", 'ca', 'o clasă nu leagă numele')
o('W27', V, "          if (q.type === 'AssignmentPatternProperty') { this.tipar(q.key, legare); this.parcurge(q.value); }", "          if (q.type === 'AssignmentPatternProperty') { this.parcurge(q.value); }", 'ca', 'destructurarea { k } nu leagă')
o('W28', V, "      case 'AssignmentPattern': this.tipar(x.left, legare); this.parcurge(x.right); return;", "      case 'AssignmentPattern': this.parcurge(x.right); return;", 'ca', 'k = valoare implicită nu leagă')
o('W30', V, "      const lista = modul && !exportata && x.kind === 'const'", "      const lista = modul && x.kind === 'const'", 'ca', 'o listă exportată rămâne citită')
o('W31', V, "      if (lista) this.tipar(id, () => ({ fel: 'lista', valori: lista, ...TOT_FISIERUL }));", "      if (lista) this.tipar(id, () => ({ fel: 'map', valori: lista, start: 0, end: 1e12 }));", 'ca', 'o listă de modul dă valori ca un parametru')
o('W32', V, "    if (x && (x.type === 'ArrowFunctionExpression' || x.type === 'FunctionExpression')) this.functie(x, true, null);", "    if (x && (x.type === 'ArrowFunctionExpression' || x.type === 'FunctionExpression')) this.functie(x, false, null);", 'ca', 'funcția dintr-o variabilă nu e numită (prea strict)')
o('W33', V, "        if (legare) n.legari.push({ ...legare(x), poz });", "        if (legare && n.legari.length === 0) n.legari.push({ ...legare(x), poz });", 'ca', 'doar prima legare se ține')

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts', 'test/unit/utilizare.catalog.oracol.test.ts'],
}
E2E = []
