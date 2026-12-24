# Otrăvurile feliei 3.Az (bara de sus și extensia ei pe două rânduri când nu încap; cererea owner-ului din 29.11.2026; ADR 0053,
# completarea), alese de autor. Totul e așezare în pagină: setul „e2e” (build înaintea fiecărei otrăvi).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/stil.css'
A = 'src/app/App.tsx'

RUPE = """  .sus > .bara,
  .sus > .bara .bara-sus,
  .extensie {
    flex-wrap: wrap;
  }
"""

o('E01', C, RUPE, RUPE.replace("  .sus > .bara .bara-sus,\n  .extensie {", "  .sus > .bara .bara-sus {"), 'e2e', 'extensia nu se mai rupe pe rânduri')
o('E02', C, RUPE, RUPE.replace("  .sus > .bara,\n", ""), 'e2e', 'bara de sus nu se mai rupe pe rânduri')
# E03 (grupurile barei fără rupere) și E13 (barele fără lățime maximă) au scăpat fiindcă regulile lor erau de prisos (un
# element al grilei nealiniat „stretch” se strânge singur la locul lui): scoase din cod, cu otrăvurile lor. E12 (lățimea
# maximă a extensiei sub 75rem) ținea de o regulă de dinaintea feliei, rămasă neatinsă.
o('E04', C, RUPE, RUPE.replace("  .sus > .bara .bara-sus,\n", ""), 'e2e', 'uneltele și opțiunile lor nu se mai rup pe rânduri')
# 3.Bs (23.12): mutată pe codul de azi (75d771af9: „peste telefon” e negația interogării telefonului, `not (max-width: 40rem)`).
o('E05', C, "@media not (max-width: 40rem) {\n  .sus > .bara,", "@media (min-width: 0) {\n  .sus > .bara,", 'e2e', 'și pe telefon bara se rupe pe rânduri (acolo se derulează)')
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
# E08: din 3.Bf (12.12), regula butoanelor extensiei e în afara pragului de 95rem, la orice lățime.
o('E08', C, """.extensie button {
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
SETURI = {}
E2E = ['test/e2e/bara.randuri.spec.ts']
