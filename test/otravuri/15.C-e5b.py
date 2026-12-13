# Lista de otrăvuri a reparației din 15.C↑e-5 (13.12.2026, alese de autor): citirile de la pornire din lista proiectelor
# (titlul filei și, pe telefon, legătura cu contul) rămân legate de `catch`. Fără IndexedDB cad, iar căderea lor e o
# condiție de operare, care nu pleacă la raportor (proba din `test/e2e/raportor.spec.ts`, căzută în completul unirii 226).
# Rularea: `python3 -X utf8 scripts/otravuri.py test/otravuri/15.C-e5b.py e2e R01 R02` (build înaintea fiecărei otrăvi).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/app/App.tsx'
o('R01', A, "    void import('./proiecteBaza.ts').then((m) => Promise.all([\n      m.puneTitlulProiectului(idProiect, t('proiecte.prefix')),",
  "    void import('./proiecteBaza.ts').then((m) => Promise.all([\n      void m.puneTitlulProiectului(idProiect, t('proiecte.prefix')),",
  'e2e', 'citirea titlului desprinsă de catch')
o('R02', A, "      }) : undefined,\n    ])).catch(() => undefined);\n", "      }) : undefined,\n    ]));\n",
  'e2e', 'fără catch pe citirile de la pornire')

SETURI = {}
E2E = ['test/e2e/raportor.spec.ts']
