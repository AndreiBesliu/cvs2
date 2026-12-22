# Lista de otrăvuri a feliei 10.9↑e-7 (catalogul controalelor: aparițiile din arbore, potrivite după poziție; parametrii
# unei funcții refuzate de regula listei; ADR 0262), 22.12.2026, alese de autor. Înlocuiește lista 10.9e6: ia otrăvurile ei
# (Y13 a plecat cu potrivirea după număr; Y14, Y15 și Z07 mutate pe codul nou) și adaugă Z17–Z25. Z14 a plecat cu verificarea din `dinLista`, rămasă de prisos (forma o judecă apelantul); Z18
# (fără verificarea că poziția cade pe nume) a fost scoasă, practic echivalentă: verificarea e o plasă pentru o bază greșită,
# iar o bază greșită (Z17, Z19) e prinsă oricum. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit.
# Din 22.12.2026 (felia 10.9↑e-8), otrăvurile au trecut în `test/otravuri/10.9e8.py` (Y08 refăcută).
O = []

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts', 'test/unit/utilizare.catalog.oracol.test.ts'],
}
E2E = []
