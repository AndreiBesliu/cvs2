# Lista de otrăvuri a feliei 28.1↑n (refuzul unui gest al uneltei Transformare, mutat de sub cutie în zona „mesaj”;
# ADR 0250), aleasă de autor: legătura spre zonă, cele două refuzuri (scalarea, ușa documentului).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/ancore.spec.ts', 'test/e2e/editare.spec.ts']

o('T01', ED, "setDocPreviz : null} spuneRefuz={spuneRefuz} />", "setDocPreviz : null} spuneRefuz={() => {}} />",
  'e2e', 'refuzurile Transformării tac')
o('T02', ED, "        setMotiv(t(`editare.transformare.${r.motiv}`));\n        return;\n      }\n      // Și refuzul ușii",
  "        return;\n      }\n      // Și refuzul ușii", 'e2e', 'scalarea refuzată tace')
o('T03', ED, "      const rez = ap(tr);\n      if (!rez.ok) setMotiv(t(rez.motiv));", "      const rez = ap(tr);\n      if (!rez.ok) { void rez.motiv; }",
  'e2e', 'refuzul ușii documentului tace')
