# Lista de otrăvuri a feliei 20.1↑d-4 (mărunțișurile recenziei lui 20.1↑d-3: încărcarea modelelor neluată de la capăt la o
# editare care nu le atinge, câmpul căzut încercat din nou, motivul prin `t()`), 05.12.2026, alese de autor:
# `src/app/modelVedere3d.ts`, `src/app/Vedere3D.tsx`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md),
# dintr-o clonă, după commit. Setul `e2e` cere build-ul (vederea 3D în Edge, cu WebGL2).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MV = 'src/app/modelVedere3d.ts'
V = 'src/app/Vedere3D.tsx'

o('N00', MV, "    const y = b[i]!;", "    const y  = b[i]!;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('N01', MV, "x.slot === y.slot && x.fel === y.fel && x.forma === y.forma", "x.fel === y.fel && x.forma === y.forma", 'unit',
  'un model mutat în alt loc trece drept același')
o('N02', MV, " && (x.s ?? 1) === (y.s ?? 1);", ";", 'unit', 'altă scară trece drept același model')
o('N03', MV, "  return a.length === b.length && a.every(", "  return a.every(", 'unit', 'un relief plecat de pe foaie nu schimbă lista')
o('N04', MV, "(m.s !== (r.s ?? 1) || m.lipsa || m.motiv !== undefined)", "(m.s !== (r.s ?? 1) || m.motiv !== undefined)", 'unit',
  'o rețea lipsă nu se mai încearcă')
o('N05', MV, "(m.s !== (r.s ?? 1) || m.lipsa || m.motiv !== undefined)", "(m.s !== (r.s ?? 1) || m.lipsa)", 'unit',
  'un câmp cu motiv nu se mai încearcă')
o('N06', MV, "    return r.fel === 'model' && (", "    return (", 'unit', 'un relief cu straturile lipsă se reia la fiecare schimbare')
o('N07', V, "  if (!aceleasiModele(deIncarcatRef.current, reliefuri)) deIncarcatRef.current = reliefuri;",
  "  deIncarcatRef.current = reliefuri;", 'e2e', 'orice schimbare a documentului reia încărcarea (vederea nu se vede, se probează pe unitar)')
o('N08', V, "    if ([...modele.current.values()].some((m) => m.forma.tip === 'model' && (m.lipsa || m.motiv !== undefined))) setReincercare((n) => n + 1);",
  "", 'e2e', 'un model căzut nu se încearcă la schimbarea următoare a documentului')
o('N11', V, "  }, [vedere, pentruIncarcare, reincercare]);",
  "  }, [vedere, pentruIncarcare, stareModel.fel === 'lipsa' || stareModel.fel === 'eroare' ? doc : null]);", 'e2e',
  'reîncercarea pe o dependență care urmează starea: bucla fără sfârșit (prima variantă a feliei)')
o('N09', V, "  useEffect(() => { cere(); }, [analiza, reliefuri]);", "  useEffect(() => { cere(); }, [analiza]);", 'e2e',
  'o mutare a modelului nu se redesenează')
o('N10', V, "    const alese = new Set(deIncarcat(forme, ms)),",
  "    const alese = new Set([...forme].filter(([k, r]) => ms.get(k)?.forma !== r.forma).map(([k]) => k)),", 'e2e',
  'alegerea de dinainte (fără reîncercare, fără scară)')
o('N12', V, "    if (vedere !== 'model' || doc === incercatLa.current || incarcInCurs.current) return;",
  "    if (vedere !== 'model' || doc === incercatLa.current) return;", 'e2e',
  'o editare cât se încarcă un model, cu altul căzut, anulează încărcarea (a doua recenzie)')
o('N13', V, "      if (acum.current.doc !== incercatLa.current && areCazut()) {", "      if (false) {", 'e2e',
  'un model căzut nu se mai încearcă după o încărcare în timpul căreia s-a editat')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/model3d.vedere.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.vedere.spec.ts']
