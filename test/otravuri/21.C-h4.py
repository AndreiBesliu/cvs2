# Lista de otrăvuri a toleranței culoarului (ADR 0394, felia 21.C↑h-4, mărunțișul recenziei reparațiilor din 15.12): înainte
# de ieșire, culoarul se oprește când distanța la insula urechii scade sub cea de la ureche sau cu mai mult de un pas sub cea
# mai mare de până atunci (`src/cam/culoarFelie.ts`). Prinse de `culoarFelie.test.ts` (setul „c”). Plus un martor. Se rulează
# cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/cam/culoarFelie.ts'

o('T00', C, 'const distantaLaCutie', 'const NEFOLOSIT_T = 1;\nconst distantaLaCutie', 'c', 'martorul (trebuie să scape)')
o('T01', C, 'else if (d < Math.max(d0, dMax - pas)) return', 'else if (d < dMax - 1e-9) return', 'c',
  'toleranța absolută de dinainte: brațele aproape paralele opresc culoarul degeaba')
o('T02', C, 'else if (d < Math.max(d0, dMax - pas)) return', 'else if (d < d0) return', 'c',
  'doar distanța de la ureche: în fanta îngustă culoarul merge până lângă brațul opus')
o('T03', C, 'else if (d < Math.max(d0, dMax - pas)) return', 'else if (d < dMax - pas) return', 'c',
  'fără distanța de la ureche: lângă mijlocul fantei, discul ajunge mai aproape de brațul opus decât urechea')
o('T04', C, '      if (t === 0) d0 = d;\n', '', 'c', 'distanța de la ureche necitită: culoarul se oprește pe loc')
o('T05', C, 'else if (d < Math.max(d0, dMax - pas)) return', 'else if (d < Math.max(d0, dMax - 2 * pas)) return', 'c',
  'toleranța de doi pași: discul trece de mijlocul fantei, spre brațul opus')

SETURI = {
    'c': ['test/unit/culoarFelie.test.ts', 'test/unit/felii.urechi.test.ts'],
}
