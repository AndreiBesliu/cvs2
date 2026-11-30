# Lista de otrăvuri a feliei 20.1↑c-6 (rețeaua modelului 3D în fișierul `.cvs2`; ADR 0350 §2, ADR 0370 §3), 30.11.2026, alese
# de autor: calea și felul resursei în `src/app/fisierCvs2.ts`. Prinse de `test/unit/fisierCvs2.test.ts`. Plus un martor.
# Strângerea și punerea la loc din browser (`src/app/proiectFisier.ts`) se probează în e2e cu felia 20.1↑c-7, când un model
# se poate pune pe planșă. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/app/fisierCvs2.ts'

o('Z00', F, "export type FelResursa = 'imagine' | 'harta' | 'dala' | 'model';", "export type FelResursa = 'imagine' | 'harta' | 'dala' | 'model' ;", 'unit',
  'martorul: un spațiu în tip (trebuie să scape)')
o('Z01', F, "    : fel === 'dala' ? `resurse/relief/dale/${amprenta}` : `resurse/modele/${amprenta}.cvm`;",
  "    : fel === 'dala' ? `resurse/relief/dale/${amprenta}` : `resurse/modele/${amprenta}`;", 'unit',
  'rețeaua fără extensia `.cvm`')
o('Z02', F, "  if (fel !== 'imagine' && fel !== 'harta' && fel !== 'dala' && fel !== 'model') return null;",
  "  if (fel !== 'imagine' && fel !== 'harta' && fel !== 'dala') return null;", 'unit',
  'cititorul nu știe felul `model` (fișierul cu un model nu se deschide)')
o('Z03', F, "    : fel === 'dala' ? `resurse/relief/dale/${amprenta}` : `resurse/modele/${amprenta}.cvm`;",
  "    : fel === 'dala' ? `resurse/relief/dale/${amprenta}` : `resurse/relief/dale/${amprenta}`;", 'unit',
  'rețeaua în dosarul dalelor')


SETURI = {
    'unit': ['test/unit/fisierCvs2.test.ts'],
}
E2E = []
