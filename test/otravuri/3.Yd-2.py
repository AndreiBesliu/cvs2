# Lista de otrăvuri a feliei 3.Yd-2 („Redenumește” și ↑ / ↓ în „Ale mele”; completarea lui ADR 0346 §4), 12.12.2026, alese
# de autor: numele gol primit, numele care nu se mai face liber sau care se ciocnește cu el însuși, id-ul lipsă care schimbă
# totuși ceva, fișierul rescris, mutarea peste capăt, mutarea în sens greșit, lista primită schimbată; în atelier, butoanele
# neoprite la capete, focusul rămas pe un buton oprit, redenumirea și mutarea nesalvate, Escape care scrie, câmpul care se
# închide la un nume gol, șablonul care nu rămâne ales, engleza.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '    const k = lista.findIndex(s => s.id === id), j = k + pas;', '    const k = lista.findIndex(s => s.id === id), j = k + pas ;', 'mele', 'martorul (un spațiu în plus)')
# --- motorul
o('M01', LG, '    if (!curataNume(nume)) return { ok: false, motiv: "nume" };\n    const k = lista.findIndex(s => s.id === id);',
  '    const k = lista.findIndex(s => s.id === id);', 'mele', 'numele gol, primit')
o('M02', LG, 'nume: numeLiber(lista.filter((_, j) => j !== k).map(s => s.nume), nume) };', 'nume: curataNume(nume) };', 'mele', 'numele, nefăcut liber printre celelalte')
o('M03', LG, 'nume: numeLiber(lista.filter((_, j) => j !== k).map(s => s.nume), nume) };', 'nume: numeLiber(lista.map(s => s.nume), nume) };', 'mele', 'numele lui însuși, socotit luat')
o('M04', LG, '    if (k < 0) return { ok: false, motiv: "lipsa" };\n', '', 'mele', 'un id lipsă, primit')
o('M05', LG, 'const sablon = { ...lista[k]!, nume: numeLiber(', 'const sablon = { ...lista[k]!, fisier: constructieInFisier(nume, []), nume: numeLiber(', 'mele', 'fișierul, rescris la redenumire')
o('M06', LG, '    if (k < 0 || j < 0 || j >= lista.length) return null;', '    if (k < 0 || j < 0) return null;', 'mele', 'mutarea peste capătul de jos')
o('M07', LG, '    if (k < 0 || j < 0 || j >= lista.length) return null;', '    if (j < 0 || j >= lista.length) return null;', 'mele', 'un id lipsă, mutat totuși')
o('M08', LG, '    const k = lista.findIndex(s => s.id === id), j = k + pas;', '    const k = lista.findIndex(s => s.id === id), j = k - pas;', 'mele', 'mutarea în sens greșit')
o('M09', LG, '    const out = lista.slice();\n    [out[k], out[j]]', '    const out = lista as Sablon[];\n    [out[k], out[j]]', 'mele', 'lista primită, schimbată pe loc')
o('M10', LG, 'return { ok: true, lista: lista.map((s, j) => (j === k ? sablon : s)), sablon };', 'return { ok: true, lista: [...lista.filter((_, j) => j !== k), sablon], sablon };', 'mele', 'șablonul redenumit, mutat la capăt')
# --- atelierul
o('A01', AT, '${locMea === 0 ? " disabled" : ""}>↑</button>', '>↑</button>', 'e2e', '↑ pornit pe primul')
o('A02', AT, '${locMea === sabloane.length - 1 ? " disabled" : ""}>↓</button>', '>↓</button>', 'e2e', '↓ pornit pe ultimul')
o('A03', AT, '(b.disabled ? $<HTMLButtonElement>(pas < 0 ? "#at-cg-jos" : "#at-cg-sus") : b).focus();', 'b.focus();', 'e2e', 'focusul rămas pe un buton oprit')
o('A04', AT, '    sabloane = l; salveazaSabloane(); editorModel();', '    sabloane = l; editorModel();', 'e2e', 'mutarea, nesalvată în stocare')
o('A05', AT, '    sabloane = r.lista; salveazaSabloane(); editorModel(); $("#at-cg-redenumeste").focus();', '    sabloane = r.lista; editorModel(); $("#at-cg-redenumeste").focus();', 'e2e', 'redenumirea, nesalvată în stocare')
o('A06', AT, 'else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); randNume.hidden = true;', 'else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); redenumesteSablonul(campNumeS.value); randNume.hidden = true;', 'e2e', 'Escape scrie numele')
o('A07', AT, '    if (!r.ok) { toast(tr("Un șablon are nevoie de un nume.")); return; }', '    if (!r.ok) { toast(tr("Un șablon are nevoie de un nume.")); editorModel(); return; }', 'e2e', 'câmpul se închide la un nume gol')
o('A08', AT, '    if (r.sablon.nume !== s.nume) toast(tr`„${s.nume}” se numește acum „${r.sablon.nume}”.`);', '', 'e2e', 'fără mesajul redenumirii')
o('A09', AT, '      $("#at-cg-sus").onclick = () => mutaSablonul(-1);', '      $("#at-cg-sus").onclick = () => mutaSablonul(1);', 'e2e', '↑ mută în jos')
# (în Chromium, `select()` mută singur focusul în câmp: fără `focus()` singur ar fi o otravă echivalentă)
o('A10', AT, 'campNumeS.value = mea.nume; campNumeS.select(); campNumeS.focus(); };', 'campNumeS.value = mea.nume; };', 'e2e', 'câmpul deschis, fără focus')
o('A11', AT, 'campNumeS.value = mea.nume; campNumeS.select(); campNumeS.focus(); };', 'campNumeS.value = mea.nume; campNumeS.focus(); };', 'e2e', 'câmpul deschis, cu numele neselectat')
o('N01', T, '"Mută mai sus în „Ale mele”": "Move up in “Mine”"', '"Mută mai sus în „Ale mele”": "Move up"', 'e2e', '↑, altfel, în engleză')
o('N02', T, '"Un șablon are nevoie de un nume.": "A template needs a name."', '"Un șablon are nevoie de un nume.": "Name required."', 'e2e', 'refuzul numelui gol, altfel, în engleză')

SETURI = {
    'mele': ['test/unit/trenulet.sabloane.mele.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloaneMele.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'3\.Yd-2|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
