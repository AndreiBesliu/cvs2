# Lista de otrăvuri a feliei 10.9↑e-8 (catalogul controalelor: ciocnirile de nume, `var` din blocul static, `enum`, textele;
# ADR 0262), 22.12.2026, alese de autor. Înlocuiește lista 10.9e7: ia otrăvurile ei (Y08 refăcută: ștergerea rândului lăsa un
# `else if` fără `if`, deci modulul nu se mai încărca și „prinsă” venea din eroarea de sintaxă; acum corpul e gol; Y17 și Y30 mutate pe codul nou) și adaugă
# Z26–Z31. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# Din 22.12.2026 (felia 10.9↑e-9), otrăvurile care mai au codul lor au trecut în `test/otravuri/10.9e9.py`; restul au
# plecat cu cititorul după domeniu.
O = []

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts', 'test/unit/utilizare.catalog.oracol.test.ts'],
}
E2E = []
