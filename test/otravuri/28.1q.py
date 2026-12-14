# Lista de otrăvuri a feliei 28.1↑q (rezultatul reparațiilor din Verificare, mutat din panou în zona „mesaj”; ADR 0250),
# aleasă de autor: textul propriu al reușitei (reparația, legarea), refuzul, panoul după reușită.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
PV = 'src/app/PanouVerificare.tsx'
SETURI = {}
E2E = ['test/e2e/verificare.spec.ts', 'test/e2e/legare.spec.ts']

o('Q01', ED, "onRepara={(r, text) => {\n                      textActiune.current = text;\n", "onRepara={(r, text) => {\n", 'e2e',
  'reușita unei reparații arată doar numele acțiunii')
o('Q02', PV, "        const v = onRepara({ doc: laCerere, piese: x.piese, sterse: x.sterse }, facut);",
  "        const v = onRepara({ doc: laCerere, piese: x.piese, sterse: x.sterse }, '');", 'e2e', 'reparația nu-și spune textul')
o('Q03', PV, "        const v = onRepara({ doc: laCerere, piese: x.piese, sterse: x.sterse }, textLegare(x));",
  "        const v = onRepara({ doc: laCerere, piese: x.piese, sterse: x.sterse }, '');", 'e2e', 'legarea din Verificare nu-și spune textul')
o('Q04', PV, "        if (v.ok) setReparare(null);\n        else refuz(t(v.motiv));\n      }, (e: unknown) => { if (!(e instanceof calc.CalculAnulat)) cade(e); });\n    }, cade);\n  };\n\n  /**",
  "        if (v.ok) setReparare({ fel: 'calcul' });\n        else refuz(t(v.motiv));\n      }, (e: unknown) => { if (!(e instanceof calc.CalculAnulat)) cade(e); });\n    }, cade);\n  };\n\n  /**",
  'e2e', 'după reușită, panoul rămâne pe „se repară”')
o('Q05', PV, "  const refuz = (text: string): void => { setReparare(null); spuneRefuz(text); };",
  "  const refuz = (text: string): void => { setReparare(null); void text; };", 'e2e', 'refuzul reparației tace')
