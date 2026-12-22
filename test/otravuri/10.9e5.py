# Lista de otrăvuri a feliei 10.9↑e-5 (catalogul controalelor: lista albă a formelor listelor de modul, doar parametrii
# obligatorii; ADR 0262), 22.12.2026, alese de autor. Înlocuiește lista 10.9e4: ia otrăvurile ei care țin încă (Y01–Y30,
# cu Y02, Y04 și Y15 mutate pe codul nou; Y27 a plecat odată cu NESCHIMBATOARE) și adaugă Z01–Z13. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. Z13 (orice nume luat drept listă de modul) a fost
# scoasă, practic echivalentă: pe un nume care nu e listă de modul, ramura listei albe face exact ce face ramura generală
# (`dinLista` dă null, iar un nume care nu e listă nu se atinge prin citire).
# Din 22.12.2026 (felia 10.9↑e-6), regula funcției e una singură (`functieAdmisa`): otrăvurile au trecut, mutate, în
# `test/otravuri/10.9e6.py`.
O = []

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts', 'test/unit/utilizare.catalog.oracol.test.ts'],
}
E2E = []
