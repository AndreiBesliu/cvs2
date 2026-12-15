# Lista de otrăvuri a feliei 21.C↑h-4 (ADR 0394, mărunțișul și observația recenziei reparațiilor din 15.12). Toleranța
# culoarului: înainte de ieșire, culoarul se oprește când distanța la insula urechii scade sub cea de la ureche sau cu mai mult
# de un pas sub cea mai mare de până atunci (`src/cam/culoarFelie.ts`; setul „c”, `culoarFelie.test.ts`). Banda: raza frezelor
# finisărilor piesei, sau a degroșărilor fără finisare (`src/cam/job.ts`; setul „u”, `felii.urechi.test.ts`). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/cam/culoarFelie.ts'
J = 'src/cam/job.ts'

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
o('T06', J, 'for (const g of fin.length > 0 ? fin : aleP) banda', 'for (const g of aleP) banda', 'u',
  'banda de dinainte, a tuturor frezelor reliefului: culoarul se oprește lângă o insulă pe lângă care ar trece')
o('T07', J, 'for (const g of fin.length > 0 ? fin : aleP) banda', 'for (const g of fin) banda', 'u',
  'doar frezele finisărilor, fără degroșare: o piesă doar degroșată are banda zero și lasă lemn pe marginea altei insule')
o('T08', J, "fin = aleP.filter((g) => g.operatie.tip === 'finisare')", "fin = aleP.filter((g) => g.operatie.tip === 'degrosare')", 'u',
  'banda din degroșare când piesa are și finisare')

SETURI = {
    'c': ['test/unit/culoarFelie.test.ts', 'test/unit/felii.urechi.test.ts'],
    'u': ['test/unit/felii.urechi.test.ts'],
}
