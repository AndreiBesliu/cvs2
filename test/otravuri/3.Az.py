# Otrăvurile feliei 3.Az (bara de sus și extensia ei pe două rânduri când nu încap; cererea owner-ului din 29.11.2026; ADR 0053,
# completarea), alese de autor. Totul e așezare în pagină: setul „e2e” (build înaintea fiecărei otrăvi).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/stil.css'
A = 'src/app/App.tsx'

RUPE = """  .sus > .bara,
  .sus > .bara > .grup,
  .sus > .bara .bara-sus,
  .extensie {
    flex-wrap: wrap;
    max-width: 100%;
  }
"""

o('E01', C, RUPE, RUPE.replace("  .sus > .bara .bara-sus,\n  .extensie {", "  .sus > .bara .bara-sus {"), 'e2e', 'extensia nu se mai rupe pe rânduri')
o('E02', C, RUPE, RUPE.replace("  .sus > .bara,\n", ""), 'e2e', 'bara de sus nu se mai rupe pe rânduri')
o('E03', C, RUPE, RUPE.replace("  .sus > .bara > .grup,\n", ""), 'e2e', 'un grup al barei nu se mai rupe')
o('E04', C, RUPE, RUPE.replace("  .sus > .bara .bara-sus,\n", ""), 'e2e', 'uneltele și opțiunile lor nu se mai rup pe rânduri')
o('E05', C, "@media (min-width: 40.0625rem) {\n  .sus > .bara,", "@media (min-width: 0) {\n  .sus > .bara,", 'e2e', 'și pe telefon bara se rupe pe rânduri (acolo se derulează)')
o('E06', C, """  .sus:not(:has(> .unelte)) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'bara' 'extensie';
  }
""", "", 'e2e', 'rândul rămâne cu trei coloane: extensia lățește grila și nu se rupe peste 75rem')
o('E07', C, """  .sus:not(:has(> .unelte)) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'bara' 'extensie';
  }
""", """  .sus:not(:has(> .unelte)) {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  }
""", 'e2e', 'trei coloane fără minim: golurile iau barei 24 px (două rânduri la 1280 px cu fontul lat)')
o('E08', C, """  .extensie button {
    padding: 0 var(--sp-2);
  }
""", "", 'e2e', 'butoanele extensiei rămân de 42 px: la 1280 px nu încape pe un rând')
o('E09', C, """  .sus:not(:has(> .unelte)) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'bara' 'extensie';
  }
""", """  .sus:not(:has(> .unelte)) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'bara' 'extensie';
  }

  .sus:not(:has(> .unelte)) > .bara {
    justify-self: start;
  }
""", 'e2e', 'bara de acțiuni nu mai stă la mijlocul ferestrei')
o('E10', A, "        if (insule && ext.offsetHeight <= rezervat) return;", "        if (insule) return;", 'e2e',
  'în Insule, foaia nu se mai potrivește din nou când extensia iese pe două rânduri')
o('E11', A, "    const rezervat = ext.offsetHeight;", "    const rezervat = 1000;", 'e2e', 'locul rezervat, socotit greșit: foaia nu se mai potrivește din nou')
o('E12', C, "@media (min-width: 40.0625rem) and (max-width: 75rem) {\n  .extensie {\n    max-width: calc(100% - var(--r-3));",
  "@media (min-width: 40.0625rem) and (max-width: 75rem) {\n  .extensie {\n    max-width: none;", 'e2e', 'sub 75rem, extensia fără lățime maximă')
o('E13', C, RUPE, RUPE.replace("    max-width: 100%;\n", ""), 'e2e', 'barele fără lățime maximă')

SETURI = {}
E2E = ['test/e2e/bara.randuri.spec.ts']
