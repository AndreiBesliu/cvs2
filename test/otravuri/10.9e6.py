# Lista de otrăvuri a feliei 10.9↑e-6 (catalogul controalelor: o singură regulă pentru funcția dată lui .map, pe orice listă;
# ADR 0262), 22.12.2026, alese de autor. Înlocuiește lista 10.9e5: ia otrăvurile ei (Z03–Z06 și Z12 mutate pe funcția
# comună `functieAdmisa`) și adaugă Z14–Z15. Z13 rămâne scoasă (practic echivalentă, vezi 10.9e5). Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# Din 22.12.2026 (felia 10.9↑e-7), otrăvurile au trecut (unele mutate) în `test/otravuri/10.9e7.py`.
O = []

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts', 'test/unit/utilizare.catalog.oracol.test.ts'],
}
E2E = []
