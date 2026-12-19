# Lista de otrăvuri a feliei 28.2↑-11 (recenzia lui 28.2↑-10, ADR 0254 §2), aleasă de autor: meniul foii nu ocolește garda
# modului urechilor deschis din export.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


APP = 'src/app/App.tsx'
SETURI = {}
E2E = ['test/e2e/urechi-alese.spec.ts']

o('F01', APP, "    proprietati: (id) => {\n      if (dialogDeschis.current) return;\n", "    proprietati: (id) => {\n", 'e2e',
  'în mod, „Proprietăți” din meniul foii schimbă foaia activă')
o('F02', APP, "    aseaza: (id) => {\n      if (dialogDeschis.current) return;\n", "    aseaza: (id) => {\n", 'e2e',
  'în mod, „Așază pe foi…” din meniul foii deschide dialogul')
# F03 scapă azi: dialogul nu se mai poate deschide din mod (F02); garda rămâne pentru un drum nou.
o('F03', APP, "aseaza={(c) => (modDinExport ? { ok: false, motiv: 'motiv.nimic-ales' } : ruleaza(", "aseaza={(c) => (false ? { ok: false, motiv: 'motiv.nimic-ales' } : ruleaza(", 'e2e',
  'dialogul „Așază pe foi”, deschis peste mod, mută instanțele de sub el')
