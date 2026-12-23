# Lista de otrăvuri a feliei 28.1↑o (rezultatul tăierii și al tăierii în panouri, mutat din panou în zona „mesaj”;
# ADR 0250), aleasă de autor: textul propriu al reușitei, refuzul, legătura spre zonă a blocului panourilor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
PT = 'src/app/PanouTaiere.tsx'
PP = 'src/app/PanouriTaiere.tsx'
SETURI = {}
E2E = ['test/e2e/taiere.spec.ts', 'test/e2e/surori.spec.ts']

o('O01', ED, '                    onLinie={setLinieTaiere} onTaie={(r, text) => {\n                      textActiune.current = text;\n', '                    onLinie={setLinieTaiere} onTaie={(r, text) => {\n', 'e2e', 'reușita tăierii arată doar numele acțiunii')
o('O02', PT, "    const refuz = (text: string): void => { setStare(null); spuneRefuz(text); };",
  "    const refuz = (text: string): void => { setStare(null); void text; };", 'e2e', 'refuzul tăierii tace')
o('O03', PT, "onTaie={onTaie} spuneRefuz={spuneRefuz}\n", "onTaie={(r) => onTaie(r, '')} spuneRefuz={spuneRefuz}\n",
  'e2e', 'reușita tăierii în panouri nu-și spune textul')
o('O04', PP, "    const refuz = (text: string): void => { setStare(null); spuneRefuz(text); };",
  "    const refuz = (text: string): void => { setStare(null); void text; };", 'e2e', 'refuzul tăierii în panouri tace')
o('O05', PT, "    setStare({ fel: 'calcul' });\n    const refuz", "    const refuz", 'e2e', 'panoul nu mai arată că lucrează')
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): O01.
