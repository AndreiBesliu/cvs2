# Lista de otrăvuri a feliei 10.9↑e-3 (catalogul controalelor: valorile citite pe arborele sintactic, după domeniu;
# ADR 0262), 22.12.2026, alese de autor. Înlocuiește listele 10.9e și 10.9e2 (codul lor, pe text, a plecat). Se rulează
# cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. X20 (fișierele `.ts` citite ca TSX) a fost scoasă,
# practic echivalentă: un fișier `.ts` n-are atribute JSX, deci nu are ce valori să dea.
# Din 22.12.2026 (felia 10.9↑e-4), cititorul a fost rescris pe regula „necunoscut din principiu”: otrăvurile acestei
# liste n-au mai rămas cod de prins. Lista care le ia locul e `test/otravuri/10.9e4.py`.
O = []

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts'],
}
E2E = []
