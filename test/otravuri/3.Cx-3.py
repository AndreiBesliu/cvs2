# Lista de otrăvuri a feliei 3.Cx-3 („Deschide un fișier… ca șablon”; completarea lui ADR 0344), 12.12.2026, alese de
# autor: numele din fișier sau din numele fișierului uitat, „.json” lăsat sau judecat cu majuscule, numele de rezervă lipsă,
# ordinea numelor întoarsă, piesele sărite nenumărate, verificarea atelierului uitată, motivele fișierului pierdute, motivele
# listei inversate; în atelier, șablonul nou neales sau nesalvat, piesele sărite nespuse, motivul listei greșit, o
# construcție nouă în locul șablonului, butonul legat de alt câmp, engleza.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '    const s = sablonNou(lista, nume, r.piese, idNou);', '    const s = sablonNou(lista, nume, r.piese, idNou) ;', 'fisier', 'martorul (un spațiu în plus)')
# --- motorul
o('M01', LG, 'const nume = r.nume || curataNume(String(numeFisier).replace(/\\.json\\s*$/i, "")) || "Construcția";', 'const nume = r.nume || "Construcția";', 'fisier', 'fără numele fișierului')
o('M02', LG, 'const nume = r.nume || curataNume(String(numeFisier).replace(/\\.json\\s*$/i, "")) || "Construcția";', 'const nume = r.nume || curataNume(String(numeFisier)) || "Construcția";', 'fisier', '„.json” lăsat în nume')
o('M03', LG, 'const nume = r.nume || curataNume(String(numeFisier).replace(/\\.json\\s*$/i, "")) || "Construcția";', 'const nume = r.nume || curataNume(String(numeFisier).replace(/\\.json\\s*$/, "")) || "Construcția";', 'fisier', '„.JSON” judecat cu majuscule')
o('M04', LG, 'const nume = r.nume || curataNume(String(numeFisier).replace(/\\.json\\s*$/i, "")) || "Construcția";', 'const nume = r.nume || curataNume(String(numeFisier).replace(/\\.json\\s*$/i, ""));', 'fisier', 'fără numele de rezervă')
o('M05', LG, 'const nume = r.nume || curataNume(String(numeFisier).replace(/\\.json\\s*$/i, "")) || "Construcția";', 'const nume = curataNume(String(numeFisier).replace(/\\.json\\s*$/i, "")) || r.nume || "Construcția";', 'fisier', 'numele fișierului înaintea celui din el')
o('M06', LG, '    return { ok: true, lista: s.lista, sablon: s.sablon, sarite: r.sarite };', '    return { ok: true, lista: s.lista, sablon: s.sablon, sarite: 0 };', 'fisier', 'piesele sărite, nenumărate')
o('M07', LG, '    const r = constructieDinFisier(text, idNou, seFace);\n    if (!r.ok) return r;\n    const nume = r.nume ||', '    const r = constructieDinFisier(text, idNou);\n    if (!r.ok) return r;\n    const nume = r.nume ||', 'fisier', 'verificarea atelierului (`seFace`), uitată')
o('M08', LG, '    const r = constructieDinFisier(text, idNou, seFace);\n    if (!r.ok) return r;\n', '    const r = constructieDinFisier(text, idNou, seFace);\n    if (!r.ok) return { ok: false, motiv: "format" };\n', 'fisier', 'motivele fișierului, pierdute')
o('M09', LG, '    if (!s.ok) return { ok: false, motiv: s.motiv === "multe" ? "plin" : "greu" };', '    if (!s.ok) return { ok: false, motiv: s.motiv === "multe" ? "greu" : "plin" };', 'fisier', 'motivele listei, inversate')
# --- atelierul
o('A01', AT, '    sabloane = r.lista; gata.fel = "mea:" + r.sablon.id;', '    sabloane = r.lista;', 'e2e', 'șablonul din fișier, neales')
o('A02', AT, '    salveazaSabloane(); editorModel(); $("#at-cg-deschide").focus();', '    editorModel(); $("#at-cg-deschide").focus();', 'e2e', 'șablonul din fișier, nesalvat în stocare')
o('A03', AT, '    toast(tr`„${r.sablon.nume}” e la „Construcții gata”, în „Ale mele”.` + sariteFisier(r.sarite));', '    toast(tr`„${r.sablon.nume}” e la „Construcții gata”, în „Ale mele”.`);', 'e2e', 'piesele sărite, nespuse')
o('A04', AT, 'r.motiv === "plin" ? motivSablon("multe")', 'r.motiv === "plin" ? motivSablon("mare")', 'e2e', 'lista plină, cu motivul celor 2 MB')
o('A05', AT, '      if (f) void deschideCaSablon(f);', '      if (f) void deschideConstructia(f);', 'e2e', 'o construcție nouă în locul șablonului')
o('A06', AT, '    $("#at-cg-deschide").onclick = () => $<HTMLInputElement>("#at-cg-fisier").click();', '    $("#at-cg-deschide").onclick = () => $<HTMLInputElement>("#at-c-fisier").click();', 'e2e', 'butonul deschide câmpul lui „Deschide un fișier…”')
o('A07', AT, '    return !n ? "" : " " + (n === 1 ?', '    return !n ? "" : (n === 1 ?', 'e2e', 'propozițiile mesajului, lipite')
o('N01', T, '"Deschide un fișier… ca șablon": "Open a file… as a template"', '"Deschide un fișier… ca șablon": "Open as template"', 'e2e', 'butonul, altfel, în engleză')

SETURI = {
    'fisier': ['test/unit/trenulet.sabloane.fisier.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloaneMele.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'3\.Cx-3|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
