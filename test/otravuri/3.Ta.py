# Sabotajele feliei 3.Ta, Planificatorul Trenuleț ca extensie (ADR 0129), 03.11.2026: fiecare apărare a serviciului
# `descarcari.salveaza` (permisiunea, metoda, numele curățat, lista albă, datele, plafonul, răspunsul), a catalogului, a
# construcției fără Python (`repr`, JSON-ul ca `json.dumps`, catalogul, licențele, pachetul) și a adaptoarelor din cadru
# (`window.claude` cu `db` și `downloads`, `localStorage`, atributele `style`, ordinea scripturilor), stricată o dată;
# proba care o apără trebuie să pice. Alese de autorul feliei: plasa autorului, nu runda independentă.
#
# Lăsate afară, echivalente: `revokeObjectURL` după încărcarea unui script (doar memorie) și cel de după descărcare (tot
# memorie; descărcarea a pornit deja); `?? ''` după `pop()` (`split` dă mereu cel puțin un element).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


DES = 'src/extensii/descarcari.ts'
PAC = 'src/extensii/pachet.ts'
GAZ = 'src/extensii/cadru.ts'
CON = 'scripts/construieste-trenulet.ts'
INT = 'extensii/trenulet/intrare.ts'

E2E = ['test/e2e/trenulet.spec.ts']

SETURI = {
    'descarcari': ['test/unit/extensii.descarcari.test.ts'],
    'trenulet': ['test/unit/trenulet.test.ts'],
    'adaptoare': ['test/unit/trenulet.adaptoare.test.ts'],
}

# ---- serviciul descărcărilor (unitar) ----
o('D01', DES, "  if (!permisiuni.includes('descarcari')) return refuz('permisiune');\n", '', 'descarcari', 'descărcarea fără permisiune')
o('D02', DES, "  if (metoda !== 'salveaza') return refuz('necunoscut');\n", '', 'descarcari', 'o metodă necunoscută salvează')
o('D03', DES, r"(x.split(/[\\/]/).pop() ?? '')", '(x)', 'descarcari', 'calea rămâne în nume')
o('D04', DES, r"x.split(/[\\/]/)", r"x.split(/[/]/)", 'descarcari', 'calea cu \\ rămâne în nume')
# D05, D06 și D07, mutate în 3.Bu-13: numele fișierelor folosesc lista comună cu numele extensiilor (`CARACTERE_OPRITE`).
o('D05', 'src/extensii/numeOprit.ts', '\\\\u2028-\\\\u202e', '\\\\u2028-\\\\u2029', 'descarcari', 'caracterele de direcție rămân')
o('D06', 'src/extensii/descarcari.ts', '[${CARACTERE_OPRITE}<>:|?*]', '[${CARACTERE_OPRITE}]', 'descarcari',
  'caracterele oprite de sistemele de fișiere rămân')
o('D07', 'src/extensii/numeOprit.ts', "= '\\\\u0000-\\\\u001f\\\\u007f", "= '\\\\u007f", 'descarcari',
  'caracterele de control rămân')
o('D08', DES, r"/^[\s.]+|[\s.]+$/g", r"/^$/g", 'descarcari', 'punctele și spațiile de la capete rămân')
o('D09', DES, 'n.length > LIMITE_DESCARCARE.nume', 'n.length > LIMITE_DESCARCARE.nume + 1', 'descarcari', 'numele cu un caracter peste plafon trece')
o('D10', DES, 'tip !== undefined && TIPURI_DESCARCARE.includes(tip) ? n : null', 'n', 'descarcari', 'orice tip trece (și fără tip)')
o('D11', DES, '?.[1]?.toLowerCase();', '?.[1];', 'descarcari', 'tipul scris cu majuscule, refuzat')
o('D12', DES, 'return new Blob([new Uint8Array(x)]);', 'return new Blob([x.buffer]);', 'descarcari', 'din octeți se ia tot tamponul, nu doar vederea')
o('D13', DES, "  if (date.size > LIMITE_DESCARCARE.octeti) return refuz('prea-mare');\n", '', 'descarcari', 'peste 64 MB trece')
o('D14', DES, 'date.size > LIMITE_DESCARCARE.octeti', 'date.size >= LIMITE_DESCARCARE.octeti', 'descarcari', 'exact 64 MB, refuzat')
o('D15', DES, 'if (x instanceof Uint8Array)', 'if (ArrayBuffer.isView(x))', 'descarcari', 'alte tablouri (Uint16Array) trec')
o('D16', DES, "typeof x === 'string' || ", '', 'descarcari', 'textul refuzat')
o('D17', DES, '  salveaza(nume, date);\n', '', 'descarcari', 'răspunsul bun fără salvare')
o('D18', DES, 'return { ok: true, rezultat: nume };', 'return { ok: true, rezultat: argumente[0] };', 'descarcari', 'răspunsul dă numele necurățat')

# ---- catalogul (unitar) ----
# 3.Bs (23.12): mutată pe codul de azi (2517e2936 și următoarele: catalogul are acum și masina, cont, forme, imprimanta)
o('K01', PAC, "export const CATALOG_PERMISIUNI: readonly string[] = ['stocare', 'descarcari', 'masina',", "export const CATALOG_PERMISIUNI: readonly string[] = ['stocare', 'masina',", 'trenulet', 'descărcările scoase din catalog')

# ---- construcția (unitar) ----
o('B01', CON, 'if (exp < -4 || exp >= 16) {', 'if (exp < -5 || exp >= 16) {', 'trenulet', '1e-05 scris lung')
o('B02', CON, 'if (exp < -4 || exp >= 16) {', 'if (exp < -4 || exp > 16) {', 'trenulet', '1e+16 scris lung')
o('B03', CON, "return `${semn}${cifre}${'0'.repeat(exp - cifre.length + 1)}.0`;", "return `${semn}${cifre}${'0'.repeat(exp - cifre.length + 1)}`;", 'trenulet', 'întregii float fără .0')
o('B04', CON, 'out += /[.eE]/.test(m[0]) ? reprPython(Number(m[0])) : BigInt(m[0]).toString();', 'out += reprPython(Number(m[0]));', 'trenulet', 'întregii JSON scriși ca float')
o('B05', CON, "jsonCaPython(citeste('planificator', 'catalog.json'))", "JSON.stringify(JSON.parse(citeste('planificator', 'catalog.json')))", 'trenulet', 'catalogul serializat ca de JavaScript (40 în loc de 40.0)')
o('B06', CON, ";window.Cavalier=Cavalier;`", '`', 'trenulet', 'cavalier fără globala lui')
o('B07', CON, "    ['body.html', octeti(citeste('planificator', 'body.html'))],\n", '', 'trenulet', 'marcajul lipsește din pachet')
o('B08', CON, "stiluri: ['trenulet.css']", 'stiluri: []', 'trenulet', 'stilurile pachetului nedeclarate')
o('B09', INT, "'lego.js', 'profiluri.js'", "'profiluri.js', 'lego.js'", 'trenulet', 'scripturile în altă ordine decât pagina')

# ---- adaptoarele (unitar) ----
o('A01', INT, 'return { id, exists: v !== null, data: () => v };', 'return { id, exists: true, data: () => v };', 'adaptoare', 'documentul lipsă „există”')
o('A02', INT, "code: x.message === 'stocare:plin' ? 'quota_exceeded' : x.message", 'code: x.message', 'adaptoare', 'stocarea plină fără codul paginii')
o('A03', INT, 'if (activ && nr === ultima) cb(', 'if (activ) cb(', 'adaptoare', 'o citire veche ajunge după una nouă')
o('A04', INT, "docs.sort((a, b) => (val(a) === val(b) ? 0 : (val(a) < val(b) ? -1 : 1) * (dir === 'desc' ? -1 : 1)));", "docs.sort((a, b) => (val(a) === val(b) ? 0 : (val(a) < val(b) ? -1 : 1)));", 'adaptoare', 'ordinea descrescătoare ignorată')
o('A05', INT, 'return () => { activ = false; set.delete(f); };', 'return () => { set.delete(f); };', 'adaptoare', 'o citire pornită înainte de dezabonare ajunge după ea')
# 3.Bs (23.12): mutată pe codul de azi (66edbd2a5: ștergerea trece acum prin `scriere(lucru, …)`, ca salvările să fie văzute la închidere)
o('A06', INT, "removeItem: (k: string): void => { m.delete(String(k)); scrie(scriere(lucru, LS + String(k), () => host.stocare.sterge(LS + String(k)))); },", "removeItem: (k: string): void => { m.delete(String(k)); },", 'adaptoare', 'ștergerea din localStorage nu ajunge în stocare')
o('A07', INT, '.filter((x) => x.startsWith(LS))', '', 'adaptoare', 'localStorage citește și cheile documentelor')
o('A08', INT, "await host.cere('descarcari.salveaza', filename, data)", "await host.cere('descarcari.salveaza', filename, String(data))", 'adaptoare', 'datele descărcării ajung ca text')
o('A09', INT, "const prefix = `${DB}${col}/`;", "const prefix = DB;", 'adaptoare', 'lista amestecă colecțiile')

# ---- legarea (e2e) ----
# 3.Bs (23.12): mutată pe codul de azi (1abd44abc, 3.Tb: adaptorul atributelor style a plecat; culorile din date se pun prin
# CSSOM, cu `fundaluri` din atelier.ts; apelurile lui sunt E13 și E14 din 3.Tb, aici e chiar definiția)
o('E01', 'extensii/trenulet/sursa/planificator/atelier.ts', 'e.style.background = e.dataset.fundal!; };', 'void e; };', 'e2e', 'culorile din date (data-fundal) nu se aplică: mostrele fără culoare')
# 3.Bs (23.12): mutată pe codul de azi (66edbd2a5: adaptoarele primesc acum și lucrul amânat al paginii)
o('E02', INT, '  claudePeste(host, lucru);\n', '', 'e2e', 'pagina fără window.claude: circuitele doar „pe acest dispozitiv”')
# 3.Bs (23.12): mutată pe codul de azi (66edbd2a5: adaptoarele primesc acum și lucrul amânat al paginii)
o('E03', INT, '  await localStoragePeste(host, lucru);\n', '', 'e2e', 'fără localStorage: modul 3D uitat')
o('E04', INT, '          f();\n', '', 'e2e', 'abonarea nu dă lista de la început')
o('E05', INT, "throw cuCod(e); });\n        anunta(col);\n      },\n      async get()", "throw cuCod(e); });\n      },\n      async get()", 'e2e', 'o scriere nu reanunță lista')
# 3.Bs (23.12): mutată pe codul de azi (66edbd2a5: ștergerea trece acum prin `scriere(lucru, …)`)
o('E06', INT, "() => host.stocare.sterge(DB + cale)).catch((e: unknown) => { throw cuCod(e); });\n        anunta(col);\n", "() => host.stocare.sterge(DB + cale)).catch((e: unknown) => { throw cuCod(e); });\n", 'e2e', 'o ștergere nu reanunță lista')
# E07 scoasă în 3.Bs (23.12): adaptorul atributelor style (observatorul mutațiilor, cu bucla lui) a plecat în 1abd44abc (3.Tb);
# culorile se pun acum o dată, prin CSSOM, fără observator, deci nu mai e nicio buclă de stricat
# E08 scoasă în 3.Bs (23.12): observatorul care urmărea marcajul adăugat de scripturi a plecat în 1abd44abc (3.Tb); echivalentul
# (`fundaluri` după fiecare redesenare) e definiția, ținta lui E01, iar apelurile, E13 și E14 din 3.Tb
o('E09', GAZ, "serviciu === 'descarcari'", "serviciu === 'descarcare'", 'e2e', 'cererea descărcării nu ajunge la serviciu')
o('E10', GAZ, '  a.download = nume;\n', '', 'e2e', 'descărcarea fără numele dat')
