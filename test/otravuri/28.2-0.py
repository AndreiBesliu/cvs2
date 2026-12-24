# Lista de otrăvuri a feliei 28.2↑-0 (Clasicul: scheletul și locul în pornire; ADR 0254 §1, acceptat cu „Da, 1a–5a”),
# aleasă de autor: datele Clasicului, verificarea locurilor, oferta din Aspectul, locurile din carcasă, CSS-ul scheletului,
# degruparea mutată din jurnal (locul făcut în pornire).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AR = 'src/ui/aranjament.ts'
AC = 'src/ui/aranjamentClasic.ts'
IA = 'src/ui/incarcaAranjament.ts'
APP = 'src/app/App.tsx'
CSS = 'src/ui/clasic.css'
J = 'src/model/jurnal.ts'
JD = 'src/model/jurnalDegrupare.ts'
SETURI = {
  'clasic': ['test/unit/aranjamentClasic.test.ts', 'test/unit/aranjamentAtelier.test.ts', 'test/unit/aranjament.test.ts'],
  'grup': ['test/unit/degrupare.test.ts', 'test/unit/grupare.test.ts', 'test/unit/taiere.surori.test.ts'],
}
E2E = ['test/e2e/clasic.schelet.spec.ts']

# Datele și verificarea, pe hârtie.
o('C01', AC, "  'clasic.meniu.fisier', 'clasic.meniu.editare', 'clasic.meniu.vectori',",
  "  'clasic.meniu.editare', 'clasic.meniu.fisier', 'clasic.meniu.vectori',", 'clasic', 'ordinea meniurilor schimbată')
# 3.Bs (23.12): mutată pe codul de azi (a275117b5: locurile Clasicului au și filele foilor, `foi: []`)
o('C02', AC, "  locuri: { meniuri: MENIURI_CLASIC, context: [], foi: [], stare: [] },",
  "  locuri: { meniuri: MENIURI_CLASIC, foi: [], stare: [] },", 'clasic', 'Clasicul fără bara de context')
o('C03', AC, "  ...ARANJAMENT_MODERN,\n  id: 'clasic',",
  "  ...ARANJAMENT_MODERN,\n  taierea: 'butoane',\n  id: 'clasic',", 'clasic', 'zonele nu mai sunt ale Insulelor')
o('C04', AR, "    if (!cunoscut(LOCURI, l)) probleme.push(`locul „${l}” nu există`);",
  "    if (false) probleme.push(`locul „${l}” nu există`);", 'clasic', 'verificarea primește un loc necunoscut')
o('C05', AR, "    if (new Set(titluri).size !== (titluri ?? []).length)",
  "    if (new Set(titluri).size > (titluri ?? []).length)", 'clasic', 'un titlu dublat trece de verificare')
# C06 scoasă în 3.Bs (23.12): Aspectul oferă Clasicul din 95bd09833 (28.2↑-23, decizia owner-ului din 20.12:
# `ARANJAMENTE_OFERITE = ARANJAMENTE_DISPONIBILE`), deci comportamentul probat (Clasicul neoferit) nu mai există;
# otrava inversă (Aspectul nu-l mai oferă) e F01 din `28.2-23.py`.
o('C07', IA, "  clasic: () => import('./clasic.ts').then((m) => m.ARANJAMENT_CLASIC),\n", '', 'clasic',
  'Clasicul nu mai e în build')

# Carcasa și scheletul, în browser.
o('S01', APP, "        {loc('meniuri')}\n", '', 'e2e', 'bara de meniuri nu se randează')
o('S02', APP, "        {titluri.map((k) => <span key={k} className=\"titlu-loc\">{t(k)}</span>)}",
  "        {titluri.slice(1).map((k) => <span key={k} className=\"titlu-loc\">{t(k)}</span>)}", 'e2e', 'lipsește primul meniu')
o('S03', CSS, "    height: calc(var(--tinta) + 8px);", "    height: auto;", 'e2e',
  'bara de context fără înălțimea ei: se strânge cât e goală și crește când vin câmpurile')
o('S04', CSS, "    height: 2rem;\n    margin-top: calc(-1 * var(--sp-3));",
  "    height: 2rem;\n    margin-top: calc(-1 * var(--sp-3));\n    display: none;", 'e2e', 'bara de meniuri ascunsă pe ecranul mare')
# 3.Bs (23.12): mutată pe codul de azi (95bd09833: interogarea telefonului, aceeași în JS și în CSS, `not (max-width: 40rem)`)
# A scăpat la rularea 3.Bs (24.12): pe telefon, locurile nu se randează, deci doar grila se schimba. O prinde acum
# comparația grilei din „pe telefon (390 px), Clasicul arată ce arată Insulele” (clasic.schelet.spec.ts).
o('S05', CSS, "@media not (max-width: 40rem) {", "@media not (max-width: 1rem) {", 'e2e', 'locurile se văd și pe telefon')
o('S06', CSS, "      'stare stare stare' auto\n      'jos jos jos' auto",
  "      'jos jos jos' auto\n      'stare stare stare' auto", 'e2e', 'bara de stare sub rândul de jos')
# Degruparea mutată din jurnal: tot aplicată, la fel.
o('G01', JD, "inregistreazaDegruparea(aplicaDegrupare);\n", '', 'grup', 'degruparea nu se mai înregistrează')
o('G02', J, "    return aplicaGrup(doc, c);\n", "    return doc;\n", 'grup', 'jurnalul ignoră degruparea')
