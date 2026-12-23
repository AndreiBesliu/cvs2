# Lista de otrăvuri a feliei 28.2↑-31: grila proprietăților în Clasic (eticheta și valoarea pe același rând, cu linia dintre
# ele, aceeași coloană, titlurile ca bare de grup; doar CSS, adus cu bucata panoului).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


G = 'src/app/grilaProprietati.css'
P = 'src/app/PanouProprietati.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.grila.spec.ts']

o('E01', P, "import './grilaProprietati.css';\n", '', 'e2e', 'grila nu vine cu panoul')
o('E02', G, "    border-right: 1px solid var(--l-margine);\n    overflow-wrap: anywhere;\n  }\n\n  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-rand > dd {", "    overflow-wrap: anywhere;\n  }\n\n  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-rand > dd {", 'e2e', 'fără linia dintre etichetă și valoare')
o('E03', G, "  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-rand {\n    grid-template-columns: var(--coloana-eticheta) minmax(0, 1fr);\n", "  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-rand {\n    grid-template-columns: auto minmax(0, 1fr);\n", 'e2e',
  'coloana etichetelor după fiecare rând: valorile nu mai stau una sub alta')
o('E04', G, "    background: var(--s-peste);\n", '', 'e2e', 'titlurile secțiunilor fără bara de grup')
o('E05', G, "  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-rand > dt {\n    display: flex;\n    align-items: center;\n    min-width: 0;\n    padding: 3px var(--sp-2);\n    border-right", "  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-rand > dt {\n    display: flex;\n    align-items: center;\n    min-width: 0;\n    padding: 14px var(--sp-2);\n    border-right", 'e2e', 'rândurile nu mai sunt strânse')
o('E06', G, """  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-rand select {
    width: 100%;
  }
""", '', 'e2e', 'lista rolului lățește celula și iese din panou cu fontul lat')
o('E07', G, "@media not (max-width: 40rem) {\n  :root .aplicatie[data-aranjament='clasic'] .proprietati {", "@media all {\n  :root .aplicatie[data-aranjament='clasic'] .proprietati {", 'e2e', 'grila și pe telefon (unde Clasicul e Insulele)')
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): E02, E03, E05, E07.
