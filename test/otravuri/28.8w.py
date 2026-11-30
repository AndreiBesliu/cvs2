# Lista de otrăvuri a feliei 28.8↑w (proba barei din `export.formate.spec.ts`, primul test: „bara întreagă încape în
# fereastră”), alese de autor, după completul roșu de pe `main` din 30.11 (3.Bd a reparat aceeași greșeală în
# `import.spec.ts`). Felia e doar a probei (așteaptă bara întreagă, cu modulul editării întârziat anume), deci otrăvurile cer
# că proba reparată prinde ce păzește: lățimea barei de sus la 1 280 px. W01 lățește doar o unealtă a editării, care vine
# după butoanele carcasei: proba de dinainte o putea măsura înaintea ei. W02 lățește grupul fișierelor, al carcasei. Controlul
# probei înseși (fără așteptare, paza „bara măsurată are uneltele” cade) e scris în fișa feliei: o otravă nu poate schimba proba.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CSS = 'src/app/stil.css'
ANCORA = ".insula.bara:has(:hover > .sfat, :focus-visible > .sfat, .panou-retea) {"

# Butoanele editării au `min-width: 34px` din `.bara-editare button` (rigle.css): otrava stă pe o regulă mai specifică.
o('W01', 'src/canvas/rigle.css', ".bara-editare .aliniaza {\n  padding: 0;", ".bara-editare .aliniaza {\n  padding: 0;\n  min-width: 1400px;",
  'e2e', 'butoanele de aliniere ale editării (Lipire) sunt mai late decât fereastra: bara întreagă iese din 1 280 px abia după ce '
  'vine editarea')
o('W02', CSS, ANCORA, "[data-grup=\"fisier\"] {\n  min-width: 1400px;\n}\n\n" + ANCORA, 'e2e',
  'grupul fișierelor (al carcasei) e mai lat decât fereastra: bara iese din 1 280 px')

SETURI = {}
E2E = ['test/e2e/export.formate.spec.ts']
