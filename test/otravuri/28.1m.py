# Lista de otrăvuri a feliei 28.1↑m (refuzurile unealtei Noduri, mutate din sfat în zona „mesaj”; ADR 0250), aleasă de
# autor: legătura spre zonă, sfatul care rămâne sfat.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/noduri.spec.ts', 'test/e2e/pen.spec.ts', 'test/e2e/noduri-arce.spec.ts']

o('N01', ED, " leaga={leagaLaNod} spuneRefuz={spuneRefuz} />", " leaga={leagaLaNod} spuneRefuz={() => {}} />",
  'e2e', 'refuzurile Nodurilor tac')
o('N02', ED, "        setMotiv(t(`editare.noduri.${r}`));\n        return;\n      }\n      // Ca „Scoate nodul”",
  "        return;\n      }\n      // Ca „Scoate nodul”", 'e2e', 'scoaterea refuzată a unui nod tace')
# 3.Bs (23.12): mutată pe codul de azi (cead503a3: după refuzul tipului vine întâi refuzul documentului, apoi `setMotiv(null)`)
o('N03', ED, "      setMotiv(t(`editare.noduri.${r}`));\n      return;\n    }\n    if (JSON.stringify",
  "      return;\n    }\n    if (JSON.stringify", 'e2e', 'tipul refuzat al unui nod tace')
