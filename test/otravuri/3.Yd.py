# Lista de otrăvuri a feliei 3.Yd (construcțiile omului printre cele gata, „Salvează ca șablon”; ADR 0346 §4), 12.12.2026,
# alese de autor: marginea numărului și a mărimii, numele care nu se mai face liber, id-ul care se poate ciocni, oprirea „de la
# capăt”, fișierul prea lung lăsat, numele de rezervă, id-ul prea lung; în atelier, butonul pornit fără piese, numele
# construcției făcute din șablon, scoaterea fără „Sigur?”, salvarea și citirea uitate, „Fă construcția” pornit pe un șablon
# care nu se poate face, câmpurile arătate la un șablon, engleza.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '  const SABLOANE_MAX = 24, SABLOANE_OCTETI_MAX = 2 * 1024 * 1024;', '  const SABLOANE_MAX = 24, SABLOANE_OCTETI_MAX = 2 * 1024 * 1024 ;', 'mele', 'martorul (un spațiu în plus)')
# --- motorul
o('M01', LG, '  const SABLOANE_MAX = 24, SABLOANE_OCTETI_MAX', '  const SABLOANE_MAX = 25, SABLOANE_OCTETI_MAX', 'mele', 'cel mult 25 de șabloane')
o('M02', LG, '|| octetiSabloane(lista) + fisier.length > SABLOANE_OCTETI_MAX) return', '|| fisier.length > SABLOANE_OCTETI_MAX) return', 'mele', 'marginea mărimii, doar pe șablonul nou')
o('M03', LG, 'const numeNou = numeLiber(lista.map(s => s.nume), nume), fisier', 'const numeNou = curataNume(nume), fisier', 'mele', 'numele șablonului, nefăcut liber')
o('M04', LG, '    let id = idNou();\n    while (ids.has(id)) id = idNou();\n', '    const id = idNou();\n', 'mele', 'id-ul nou poate fi al altui șablon')
o('M05', LG, '      if (out.length >= SABLOANE_MAX || octeti + fisier.length > SABLOANE_OCTETI_MAX) break;', '      if (out.length >= SABLOANE_MAX || octeti + fisier.length > SABLOANE_OCTETI_MAX) continue;', 'mele', 'din stocare, sare peste cel care nu încape, nu se oprește')
o('M06', LG, 'curataNume(nume) || "Construcția"', 'curataNume(nume)', 'mele', 'din stocare, fără nume de rezervă')
o('M07', LG, "if (typeof fisier !== \"string\" || !fisier || fisier.length > FISIER_CONSTRUCTIE_MAX) continue;", "if (typeof fisier !== \"string\" || !fisier) continue;", 'mele', 'din stocare, un fișier prea lung lăsat (oprește restul)')
o('M08', LG, '&& id.length <= 64 && !ids.has(id)', '&& !ids.has(id)', 'mele', 'din stocare, un id prea lung păstrat')
# --- atelierul
o('A01', AT, 'id="at-c-sablon"${model.length ? "" : " disabled"}>', 'id="at-c-sablon">', 'e2e', '„Salvează ca șablon” pornit și fără piese')
o('A02', AT, 'nume: Lego.numeLiber(constructii.map(numeC), s.nume), nr: Lego.nrLiber(constructii.map(x => x.nr)), model: r.piese as unknown as InModel[] };\n    constructii.push(c); treciPe(c);\n    toast(tr`„${numeC(c)}” e în model.`);\n  }\n  /** „Salvează ca șablon”',
  'nume: s.nume, nr: Lego.nrLiber(constructii.map(x => x.nr)), model: r.piese as unknown as InModel[] };\n    constructii.push(c); treciPe(c);\n    toast(tr`„${numeC(c)}” e în model.`);\n  }\n  /** „Salvează ca șablon”', 'e2e', 'construcția făcută din șablon, cu numele lui chiar dacă e luat')
o('A03', AT, '$("#at-cg-scoate").onclick = () => { $("#at-cg-scoate-confirma").hidden = false; };', '$("#at-cg-scoate").onclick = scoateSablonul;', 'e2e', '„Scoate din ale mele”, fără „Sigur?”')
o('A04', AT, 'sabloane = r.lista; salveazaSabloane(); editorModel();\n    toast(tr`„${r.sablon.nume}” e la', 'sabloane = r.lista; editorModel();\n    toast(tr`„${r.sablon.nume}” e la', 'e2e', 'șablonul nou, nesalvat în stocare')
o('A05', AT, '    try { sabloane = Lego.curataSabloane((JSON.parse(localStorage.getItem(CHEIE_SABLOANE) || "null") || {}).sabloane, idNou); } catch (e) { sabloane = []; }\n', '', 'e2e', 'șabloanele, necitite la pornire')
o('A06', AT, 'id="at-cg-fa"${citit && !citit.ok ? " disabled" : ""}>', 'id="at-cg-fa">', 'e2e', '„Fă construcția” pornit pe un șablon care nu se poate face')
o('A07', AT, '(mea ? [] : CAMPURI_GATA[gata.fel]!)', '(CAMPURI_GATA[gata.fel] ?? CAMPURI_GATA.sasiu!)', 'e2e', 'câmpurile șasiului, arătate la un șablon')
o('N01', T, '"Ale mele": "Mine"', '"Ale mele": "My builds"', 'e2e', 'grupul „Ale mele”, altfel, în engleză')

SETURI = {
    'mele': ['test/unit/trenulet.sabloane.mele.test.ts'],
}
# Probele din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloaneMele.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'Salvează ca șablon|nu-l poate face|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
