# Lista de otrăvuri a feliei 21.A↑c-3 (ADR 0392 §5, recenzia 47886163259): tăișul operațiilor 3D scutite se judecă ca azi
# ori de câte ori judecata exactă a coliziunii nu se poate face: fără mașină în cerere, sau cu un program pe care simularea nu-l
# primește (o elice cu V pe aceeași foaie). Plus judecata exactă pe degroșare, la export. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/jobs/calculCam.ts'
F = 'src/model/frezeColiziune.ts'

o('U00', C, 'function coliziuniFoii(', 'const NEFOLOSIT_U = 1;\nfunction coliziuniFoii(', 'u', 'martorul (trebuie să scape)')
o('U01', C, '  if (!r.judecata) return nejudecat;', '  if (!r.judecata) return { judecata: true, atingeri: [] };', 'u',
  'un program pe care simularea nu-l primește e luat drept judecat, fără atingeri (întoarcerea `[]` a recenziei)')
o('U02', C, '  if (!judecata && operatiiTaisExact(doc).size > 0) {', '  if (!p.masina && operatiiTaisExact(doc).size > 0) {', 'u',
  'tăișul se judecă doar fără mașină (condiția de dinainte de c-3)')
o('U03', C, '  if (!masina) return nejudecat;', '  if (!masina) return { judecata: true, atingeri: [] };', 'u',
  'fără mașină, luat drept judecat')
o('U04', C, "  const nejudecat = { judecata: false, atingeri: [] };", "  const nejudecat = { judecata: true, atingeri: [] };", 'u',
  'orice drum fără judecată e luat drept judecat')
o('U05', F, "if (o.tip === 'finisare' || o.tip === 'degrosare') rez.add", "if (o.tip === 'finisare') rez.add", 'u',
  'degroșarea nu e 3D: atingerea cozii pe ea se poate confirma (judecata exactă pe degroșare, la export)')

SETURI = {
    'u': ['test/unit/coliziune.tais3d.test.ts'],
}
E2E = []
