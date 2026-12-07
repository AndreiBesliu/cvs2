# Lista de otrăvuri a feliei 3.Bh (fereastra Setări cu înălțimea fixă; cererea owner-ului din 07.12.2026), aleasă de autor:
# înălțimea cutiei, derularea secțiunii, rândurile grilei pe calculator și pe telefon, ecranul scund.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/setari.css'

o('H01', C, "  height: min(46rem, calc(100vh - 2rem));\n", "", 'e2e', 'cutia n-are înălțimea ei: crește cu secțiunea')
o('H02', C, "  overflow-y: auto;\n  overscroll-behavior: contain;", "  overscroll-behavior: contain;", 'e2e',
  'secțiunea nu se mai derulează: ce nu încape se taie')
o('H03', C, "  grid-template-columns: 10rem 1fr;\n  grid-template-rows: minmax(0, 1fr);", "  grid-template-columns: 10rem 1fr;", 'e2e',
  'pe calculator, rândul secțiunii crește cu ea')
o('H04', C, "    grid-template-columns: 1fr;\n    grid-template-rows: auto minmax(0, 1fr);", "    grid-template-columns: 1fr;", 'e2e',
  'pe telefon, secțiunea crește cu conținutul')
o('H05', C, "  height: min(46rem, calc(100vh - 2rem));", "  height: min(46rem, calc(100vh + 2rem));", 'e2e',
  'pe un ecran scund, cutia iese din ecran')
o('H06', C, "  grid-template-rows: auto minmax(0, 1fr) auto;\n  overflow: hidden;", "  grid-template-rows: auto auto auto;\n  overflow: hidden;", 'e2e',
  'corpul nu mai e strâns între titlu și „Închide”')

SETURI = {}
E2E = ['test/e2e/setari.inaltime.spec.ts']
