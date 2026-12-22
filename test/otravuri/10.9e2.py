# Lista de otrăvuri a feliei 10.9↑e-2 (catalogul controalelor: o legare a numelui fără listă lasă valorile necunoscute;
# ADR 0262), 22.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# Din 22.12.2026 (felia 10.9↑e-3), cititorul pe text a fost înlocuit de cel pe arborele sintactic
# (`scripts/catalog-valori.ts`): otrăvurile acestei liste n-au mai rămas cod de prins. Lista care le ia locul e
# `test/otravuri/10.9e3.py`.
# W03 (`function f(k)`) a fost scoasă pe 22.12 (`aab637cb`), practic echivalentă: ramura ei o prindea deja regula metodei
# (`(k) {`), scoasă și ea din cod; de aceea numerele săreau de la W02 la W04. W07 (`k =>`) a fost rescrisă pe ramura rămasă.
O = []

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts'],
}
E2E = []
