# Lista de otrăvuri a feliei 28.9↑h-5 (audit M11, M12, M13): focusul modurilor pânzei, ținta de 44 px pe atingere,
# nimic pe orizontală la densitatea mare. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/stil.css'
SETURI = {}
E2E = ['test/e2e/export.ecrane.spec.ts']

o('R01', 'src/app/ModUrechi.tsx', '    banda.current?.focus();\n', '', 'e2e', 'modul urechilor nu ia focusul')
o('R02', 'src/app/ModUrechi.tsx', '[data-buton="urechi-alege"]`)?.focus(); };', '[data-buton="urechi-alege-x"]`)?.focus(); };', 'e2e',
  'focusul nu se întoarce pe „Alege pe desen…”')
o('R03', 'src/app/ModIncrucisari.tsx', '    banda.current?.focus();\n', '', 'e2e', 'modul încrucișărilor nu ia focusul')
o('R04', C, "  .dialog-export input[type='text'],\n  .dialog-export select {\n    min-height: var(--tinta);\n  }\n",
  "  .dialog-export input[type='text'],\n  .dialog-export select {\n    min-height: 32px;\n  }\n", 'e2e', 'câmpurile de 32 px pe atingere')
o('R05', C, '  .dialog-export .setari-masina > summary {\n    line-height: var(--tinta);\n  }\n', '', 'e2e', 'rezumatul setărilor de 23 px')
o('R06', C, "  max-width: 100%;\n  grid-template-columns: minmax(0, max-content);\n}", "}", 'e2e', 'lista lungă iese din fișă')
o('R07', C, "  .dx-cap {\n    flex-wrap: wrap;", "  .dx-cap {\n    flex-wrap: nowrap;", 'e2e', 'cartonașele nu trec pe rândul al doilea')
