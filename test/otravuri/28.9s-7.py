# Lista de otrăvuri a feliei 28.9↑s-7 (drumul cel mai scurt nu trece granița nivelurilor cuibăririi: nivelul pe tăietură, din
# 28.9↑g-8, în cheia rândului lui S1), aleasă de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


JOB = 'src/cam/job.ts'
OT = 'src/model/ordineTaieturi.ts'

o('K01', JOB, "${t.operatie}\\u0000${nivelTaieturii.get(t) ?? 0}` : null;", "${t.operatie}` : null;", 'niveluri',
  'cheia rândului fără nivel: S1 pune gaura înaintea găurii din insula ei')
o('K02', JOB, "${t.operatie}\\u0000${nivelTaieturii.get(t) ?? 0}` : null;", "${t.operatie}\\u0000${t.idLume}` : null;", 'niveluri',
  'fiecare piesă într-un rând al ei: S1 nu mai reordonează nimic')
o('N01', OT, "  taieturi.forEach((t, i) => nivel.set(t, niveluri[i] ?? 0));", "  taieturi.forEach((t) => nivel.set(t, 0));", 'niveluri',
  'nivelul pierdut: toate pe nivelul 0')
o('N02', OT, "  if (!automata.some((t) => t.rang !== undefined)) return { taieturi: automata, nivel };",
  "  if (!automata.some((t) => t.rang !== undefined)) return { taieturi: automata, nivel: new Map() };", 'niveluri',
  'în ordinea automată, fără niveluri')
o('N03', OT, ": 1)).map((x) => x.t), nivel };", ": 1)).map((x) => x.t), nivel: new Map() };", 'niveluri',
  'în „A mea” (cu ranguri), fără niveluri')

SETURI = {
    'niveluri': ['test/unit/drumScurt.niveluri.test.ts'],
}
