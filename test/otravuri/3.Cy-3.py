# Lista de otrăvuri a feliei 3.Cy-3 (proba pe hârtie a manivelei măsoară distanța până la linia de centru a axului vecin, nu
# până la colțul cutiei crucii; recenzia 47974694790 a lui 3.Cy-2), 08.12.2026, alese de autor. Felia schimbă doar proba, deci
# otrăvurile sunt pe oracol: punctul prin care se măsoară axul vecin. Motorul nu se schimbă (Easy 3Draw rămâne 18.65.0); în el,
# o grindă mutată spre ax nu se poate scrie fără să cadă cotele de pe hârtie (`departe` = brațul + 3,6, brațul pe grila de
# 8 mm), iar un ax vecin mutat își mută roata (cade „roțile, pe locul lor”); listele 3.Cy și 3.Cy-2 se rulează din nou.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PR = 'test/unit/trenulet.sabloane.manivela.test.ts'
ANC = 'fa(g.piese[i]!.def).prinderi[0]!.p), O, n)[1]);'

# martorul: nu schimbă nimic din ce măsoară proba, deci trebuie să scape
o('P00', PR, ANC, 'fa(g.piese[i]!.def).prinderi[0]!.p), O, n)[1] );', 'manivela', 'martorul (un spațiu în plus)')
# --- punctul prin care se măsoară axul vecin
o('P01', PR, ANC, '[0, 0, 0]), O, n)[1]);', 'manivela', 'ancora greșită din 3.Cy-2: originea piesei, colțul cutiei crucii (la 1 : 15, 18,53 în loc de 16)')
o('P02', PR, ANC, '[0, 4.75 / 2, 4.75]), O, n)[1]);', 'manivela', 'vârful unui braț al crucii, la 2,375 mm de linia de centru')
o('P03', PR, ANC, 'fa(g.piese[i]!.def).prinderi[0]!.p.map(x => x + 1.4)), O, n)[1]);', 'manivela', 'un punct la ~2 mm de linia de centru (câte 1,4 mm pe y și pe z)')

SETURI = {
    'manivela': ['test/unit/trenulet.sabloane.manivela.test.ts'],
}
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
