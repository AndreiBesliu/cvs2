# Lista de otrăvuri a feliei 21.C↑k (ADR 0394, linia 3D): proba urechilor la export (11.3↑c) pe o felie. Golul unui inel se
# taie prin foaie pe dinăuntru, fără urechi, deci tot ce e în el cade, cu tot cu cupola; exportul o spune la orice rază a
# inelului, iar martorul fără inel nu spune nimic (`src/jobs/calculCam.ts`, `src/cam/partiUrechi.ts`, `src/sim/desprinse.ts`,
# `src/cam/feliiPiese.ts`; setul „d”, `felii.desprinse.test.ts`). Doar proba: programul nu se schimbă. Plus un martor. Se
# rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/jobs/calculCam.ts'
P = 'src/cam/partiUrechi.ts'
D = 'src/sim/desprinse.ts'
F = 'src/cam/feliiPiese.ts'

o('K00', D, 'export function partiDesprinse(c: CerereDesprinse)', 'const NEFOLOSIT_K = 1;\nexport function partiDesprinse(c: CerereDesprinse)', 'd',
  'martorul (trebuie să scape)')
o('K01', C, '  const parti = partiCuUrechi(doc, reliefuri);\n  if (parti.length === 0) return [];', '  const parti = partiCuUrechi(doc, reliefuri).slice(0, 0);\n  if (parti.length === 0) return [];', 'd',
  'exportul nu mai judecă nicio parte: cupola din gol cade fără să fie spusă')
o('K02', C, '    const x = parti[k];', '    const x = parti[(k + 1) % parti.length];', 'd',
  'partea desprinsă numită greșit: exportul spune inelul în locul cupolei')
o('K03', D, '    if (lemn > 0 && !legata) desprinse.push(idx);', '    if (lemn > 0 && !legata && idx === 0) desprinse.push(idx);', 'd',
  'doar prima parte se judecă: cupola, a doua, nu mai e spusă')
o('K04', D, '          if (v === LEGAT) { legata = true; break; }', '          if (v !== TAIAT) { legata = true; break; }', 'd',
  'orice lemn rămas e „legat”: lemnul din golul tăiat ține cupola, deci nimic desprins')
# K05 (golul inelului cu urechi) a ieșit pe 16.12: reparația pe care o simula a devenit regula (felia 21.C↑l, întrebarea 8, b),
# iar martorul probei (`faraUrechiPeGol`) scoate urechile golului. Otrava inversă e L01 din `21.C-l.py`.
o('K06', P, '      x: (k.minX + k.maxX) / 2, y: (k.minY + k.maxY) / 2,', '      x: k.minX, y: k.minY,', 'd',
  'locul spus al părții e colțul cutiei, nu mijlocul ei')

SETURI = {
    'd': ['test/unit/felii.desprinse.test.ts'],
}
