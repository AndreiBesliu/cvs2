# Lista de otrăvuri a feliei 28.1↑p (rezultatul conversiei, mutat din panou în zona „mesaj”; ADR 0250), aleasă de autor:
# textul propriu al reușitei, refuzul, „nimic de convertit” ca refuz, panoul fără rezultat.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
PC = 'src/app/PanouConversie.tsx'
SETURI = {}
E2E = ['test/e2e/conversie.spec.ts', 'test/e2e/surori.spec.ts']

o('P01', ED, "onConverteste={(r, text) => {\n              textActiune.current = text;\n", "onConverteste={(r, text) => {\n", 'e2e', 'reușita conversiei arată doar numele acțiunii')
o('P02', PC, "  const refuz = (text: string): void => { setStare(null); spuneRefuz(text); };",
  "  const refuz = (text: string): void => { setStare(null); void text; };", 'e2e', 'refuzul conversiei tace')
o('P03', PC, "        if (r.piese.length === 0) {\n          refuz(text);", "        if (r.piese.length === 0) {\n          setStare(null);",
  'e2e', '„nimic de convertit” nu se mai spune')
o('P04', PC, "        if (v.ok) setStare(null);", "        if (v.ok) setStare({ fel: 'calcul' });", 'e2e',
  'după reușită, panoul rămâne pe „se calculează”')
