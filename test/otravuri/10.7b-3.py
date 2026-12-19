# Lista de otrăvuri a feliei 10.7↑b-3 (recenzia lui 10.7↑b-2: căderea workerului CAM în timpul calculului; ADR 0186),
# 19.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


B = 'src/jobs/bazinCam.ts'
W = 'src/jobs/lucratorCam.ts'

o('M01', B, "e.message || 'fără mesaj'}`, primit ? 'calcul' : 'cazut'));", "e.message || 'fără mesaj'}`));", 'baz', 'căderea din calcul trece drept worker neadus')
o('M02', B, "      if ('primit' in e.data) { primit = true; return; }\n", "      if ('primit' in e.data) return;\n", 'baz', '„am primit” nu se ține minte')
o('M03', W, "  lucrator.postMessage({ id, primit: true });\n", '', 'baz', 'workerul nu spune că a primit cererea')

SETURI = {
    'baz': ['test/unit/cam.bazin.test.ts'],
}
E2E = []
