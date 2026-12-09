# Lista de otrăvuri a feliei 10.4↑o (frecările găsite de auditul cotelor, ADR 0331, `docs/linii/audit-cote.md`), alese de
# autor: bara selecției ascunsă în unealta Cote, cipul Măsoară deasupra sfatului, etichetele panoului cotei ținute.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CSS = 'src/app/cote.css'
STIL = 'src/app/stil.css'
COTE = 'src/app/Cote.tsx'
ZONA = 'src/app/inZona.ts'

o('E01', CSS, ".panza-cutie:has(.strat-cote[data-fel]) .bara-selectie {\n  display: none;", ".panza-cutie:has(.strat-cote[data-fel]) .bara-selectie {\n  display: block;", 'e2e',
  'în browser: bara selecției rămâne peste pânză în unealta Cote')
o('E02', CSS, ".panza-cutie:has(.strat-cote[data-fel]) .bara-selectie {", ".panza-cutie:has(.strat-cote[data-puse]) .bara-selectie {", 'e2e',
  'în browser: bara selecției ascunsă mereu (și în Selecție), nu doar cu unealta Cote')
o('E03', COTE, "  useInZona(cipMasura, REZERVA_SFAT);", "  useInZona(cipMasura);", 'e2e',
  'în browser: cipul Măsoară fără fâșia sfatului (cade sub el)')
o('E04', ZONA, "bottom: Math.max(tot.top + 100, tot.bottom - jos)", "bottom: Math.max(tot.top + 100, tot.bottom)", 'e2e',
  'în browser: useInZona ignoră fâșia de jos')
o('E05', COTE, "const REZERVA_SFAT = 48;", "const REZERVA_SFAT = 8;", 'e2e',
  'în browser: fâșia sfatului prea îngustă (cipul tot îl atinge)')
o('E06', STIL, ".prop-cota .prop-rand {\n  grid-template-columns: minmax(min-content, 1fr) auto;", ".prop-cota .prop-rand {\n  grid-template-columns: minmax(0, 1fr) auto;", 'e2e',
  'în browser: eticheta rândului din panoul cotei, strânsă la zero sub valoare')

o('E07', STIL, ".prop-cota .camp-text input {\n  box-sizing: border-box;", ".prop-cota .camp-text input {\n  box-sizing: content-box;", 'e2e',
  'în browser: câmpul Textul își ține lățimea lui și iese din panou pe dreapta')

# Felia 10.4↑o-2 (recenzia 48266461435): eticheta lungă se rupe pe rânduri, cipul unghiului deasupra sfatului.
o('E08', STIL, ".prop-cota .prop-rand {\n  grid-template-columns: minmax(min-content, 1fr) auto;", ".prop-cota .prop-rand {\n  grid-template-columns: max-content minmax(0, 1fr);", 'e2e',
  'în browser: eticheta pe un singur rând împinge câmpul numeric afară din panou (rază, diametru, abateri)')
o('E09', COTE, "  useInZona(cipColt, REZERVA_SFAT);", "  useInZona(cipColt);", 'e2e',
  'în browser: cipul unghiului din Măsoară fără fâșia sfatului (cade sub el)')
o('E10', CSS, ".cip-masura-colt {\n  pointer-events: none;", ".cip-masura-colt {\n  pointer-events: auto;", 'e2e',
  'în browser: cipul unghiului, ținut deasupra sfatului, ia clicul punctului următor al măsurii')

# Felia 10.4↑o-3 (recenzia 48286254643): proba panoului cere felul fiecărei cote și rândul „Locul cifrei”; cipul unghiului, la clic.
o('E11', COTE, "if (sub?.fel === 'arc') setPuse({ ...NIMIC, fix: s.fel, cerc: sub.cerc });", "if (sub?.fel === 'arc') setPuse({ ...NIMIC, fix: s.fel === 'raza' ? 'diametru' : s.fel, cerc: sub.cerc });", 'e2e',
  'în browser: Raza pe arc pune altă cotă (un diametru); id-urile rămân patru, felurile nu')
o('E12', 'src/app/PanouCota.tsx', "cota.fel === 'raza' || cota.fel === 'diametru' ? 'prop.cota.distanta.raza' : 'prop.cota.distanta'", "cota.fel === 'diametru' ? 'prop.cota.distanta.raza' : 'prop.cota.distanta'", 'e2e',
  'în browser: la rază, rândul „Locul cifrei” lipsește (eticheta liniarei)')

SETURI = {}
E2E = ['test/e2e/cote.frecari.spec.ts', 'test/e2e/cote.masura.unghi.spec.ts']
