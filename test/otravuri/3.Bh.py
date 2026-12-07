# Lista de otrăvuri a feliei 3.Bh (fereastra Setări cu înălțimea fixă; cererea owner-ului din 07.12.2026), aleasă de autor:
# înălțimea cutiei, derularea secțiunii, ecranul scund, corpul strâns între titlu și „Închide”.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/setari.css'

o('H01', C, "  height: 46rem;\n", "", 'e2e', 'cutia n-are înălțimea ei: crește cu secțiunea')
o('H02', C, "  overflow-y: auto;\n  overscroll-behavior: contain;", "  overscroll-behavior: contain;", 'e2e',
  'secțiunea nu se mai derulează: ce nu încape se taie')
o('H05', C, "  height: 46rem;\n", "  height: 46rem;\n  max-height: none;\n", 'e2e',
  'pe un ecran scund, cutia nu se mai strânge și iese din ecran')
o('H06', C, "  grid-template-rows: auto minmax(0, 1fr) auto;\n  overflow: hidden;", "  grid-template-rows: auto auto auto;\n  overflow: hidden;", 'e2e',
  'corpul nu mai e strâns între titlu și „Închide”')
o('H07', C, "  position: sticky;\n  top: 0;\n  z-index: 1;", "  position: sticky;\n  top: calc(-1 * var(--sp-4));\n  z-index: 1;", 'e2e',
  'cota de probă, lipită după vechiul container al derulării: iese tăiată sus (3.Bh-2)')
o('H08', C, "  position: sticky;\n  top: 0;\n  z-index: 1;", "  position: static;\n  top: 0;\n  z-index: 1;", 'e2e',
  'cota de probă nu mai stă la vedere cât se derulează (3.Bh-2)')
# H03 și H04 (rândurile corpului, `minmax(0, 1fr)`, pe calculator și pe telefon) au scăpat: erau echivalente (grila
# întinde singură rândurile cât corpul, iar secțiunea, fiind derulabilă, nu-l împinge), deci regulile au fost scoase.

SETURI = {}
E2E = ['test/e2e/setari.inaltime.spec.ts']
