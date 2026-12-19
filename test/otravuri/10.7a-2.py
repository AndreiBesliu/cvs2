# Lista de otrăvuri a feliei 10.7↑a-2 (recenzia lui 10.7↑a: găurile comune la unire; ADR 0186), 19.12.2026, alese de autor.
# Textul nou al unei erori a workerului (`editare.boolean.eroare`) n-are otravă: nicio probă nu poate opri workerul din
# browser fără o ușă de probă în aplicație; e doar alt text pe aceeași cale.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


B = 'src/model/boolean.ts'

o('R01', B, "        ...comune,\n", "", 'bool', 'partea comună a două găuri se pierde')
o('R02', B, "(seAting(h, g) ? pas(h, g, 'intersectie').regiuni : [])", "(seAting(h, g) ? pas(h, g, 'diferenta').regiuni : [])", 'bool', 'partea comună socotită ca diferență')
o('R03', B, "      const comune = noua.gauri.flatMap(", "      for (const h of noua.gauri) for (const g of k.gauri) if (seAting(h, g)) throw new Refuz('complicat');\n      const comune = noua.gauri.flatMap(", 'bool', 'garda veche: refuzul fals la găurile cuprinse')

SETURI = {
    'bool': ['test/unit/boolean.multe.test.ts', 'test/unit/boolean.test.ts', 'test/unit/boolean.oracol.test.ts'],
}
