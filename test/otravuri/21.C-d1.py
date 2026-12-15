# Lista de otrăvuri a feliei 21.C↑d-1 (ADR 0394, găsit de fișa plăcii feliilor): a treia încercare a offsetului, fără vârfurile
# aproape coliniare ale segmentelor foarte scurte, verificată pe intrarea întreagă. Plus un martor. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


OF = 'src/geom/offset.ts'

o('F00', OF, 'const SEGMENT_FOARTE_SCURT = 1e-2;', 'const SEGMENT_FOARTE_SCURT = 1e-2;\nconst NEFOLOSIT_F = 1;', 'g', 'martorul (trebuie să scape)')
o('F01', OF, '    const aTreia = simplu ? incearca(simplu, distanta, trig) : null;', '    const aTreia = null as RezultatOffset | null;', 'g',
  'fără a treia încercare: conturul cu un segment de 0,5 µm e refuzat')
o('F02', OF, 'const SEGMENT_FOARTE_SCURT = 1e-2;', 'const SEGMENT_FOARTE_SCURT = 0;', 'g', 'niciun segment nu e „foarte scurt”')
o('F03', OF, '      if (!(Math.min(lab, lbc) < SEGMENT_FOARTE_SCURT)) continue;', '      if (!(Math.max(lab, lbc) < SEGMENT_FOARTE_SCURT)) continue;', 'g',
  'vârful se scoate doar cu amândouă segmentele scurte')
o('F04', OF, 'const ABATERE_COLINIAR = 1e-4;', 'const ABATERE_COLINIAR = 1e-9;', 'g', 'pragul coliniarității prea strâns: vârful nu se scoate')

SETURI = {
    'g': ['test/unit/geom.offset.garzi.test.ts'],
}
E2E = []
