# Lista de otrăvuri a feliei 28.1↑j (rezultatul legării căilor, mutat din secțiunea booleanului în zona „mesaj”; ADR 0250),
# aleasă de autor: textul propriu al acțiunii, refuzul, curățarea textului când acțiunea nu trece.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/legare.spec.ts', 'test/e2e/mesaj.zona.spec.ts']

o('L01', ED, "(propriu ?? p.numeActiune?.(id) ?? null)", "(p.numeActiune?.(id) ?? null)",
  'e2e', 'reușita legării arată doar numele acțiunii, nu ce s-a legat')
o('L02', ED, "      textActiune.current = textLegare(r);\n", "", 'e2e', 'legarea nu-și pune textul')
o('L03', ED, "      if (!r.ok) return refuz(motivLegare(r, virgula));", "      if (!r.ok) return motivLegare(r, virgula);",
  'e2e', 'legarea refuzată tace')
o('L04', ED, "    const refuz = (text: string): string => { spuneRefuz(text); return text; };",
  "    const refuz = (text: string): string => { textActiune.current = text; return text; };",
  'e2e', 'refuzul legării nu ajunge în zonă')
o('L05', ED, "    textActiune.current = null;\n    const nume", "    const nume",
  'e2e', 'textul legării rămâne și pentru acțiunea următoare')
