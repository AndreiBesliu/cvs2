# Lista de otrăvuri a reparației culoarului în fanta îngustă a insulei urechii (ADR 0394, recenzia reparațiilor lotului,
# 15.12, constatarea 1): înainte să iasă din insula urechii, culoarul se oprește când distanța discului la ea începe să scadă
# (`src/cam/culoarFelie.ts`). Prinse de `culoarFelie.test.ts` (setul „c”). Plus un martor. Se rulează cu `scripts/otravuri.py`,
# dintr-o clonă, după commit. Ancorele, mutate pe regula din 21.C↑h-4 (toleranța de un pas și distanța de la ureche).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/cam/culoarFelie.ts'

o('K00', C, 'const distantaLaCutie', 'const NEFOLOSIT_K = 1;\nconst distantaLaCutie', 'c', 'martorul (trebuie să scape)')
o('K01', C, '      else if (d < Math.max(d0, dMax - pas)) return Math.max(0, l - pas);\n', '', 'c',
  'fără oprirea la apropiere: în fanta îngustă culoarul trece prin brațul opus, până la L')
o('K02', C, '      else if (d < Math.max(d0, dMax - pas)) return', '      else if (d <= dMax) return', 'c',
  'oprirea și când distanța rămâne aceeași: culoarul de-a lungul fantei nu mai iese pe gura ei')
o('K03', C, '      else if (d < Math.max(d0, dMax - pas)) return Math.max(0, l - pas);', '      else if (d < Math.max(d0, dMax - pas)) return l;', 'c',
  'oprirea cu un pas prea târziu: discul trece de mijlocul fantei, spre brațul opus')
# „Oprirea la apropiere și după ieșire” nu e o otravă: după ieșire, distanța sub prag oprește culoarul chiar la începutul
# pasului (verificarea intrării înapoi), iar peste prag ramura nouă nu se citește; încercată întâi, a scăpat.

SETURI = {
    'c': ['test/unit/culoarFelie.test.ts', 'test/unit/felii.urechi.test.ts'],
}
