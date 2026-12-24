# Lista de otrăvuri a feliei 19.1↑c, partea cu numărul (documentul v37; ADR 0325 §1, „Implementarea 19.1↑c”), 30.11.2026,
# alese de autor: migrarea v36 → v37 (`src/model/migrari.ts`), versiunea aplicației (`src/model/document.ts`) și partea v37 a
# oracolului documentului (`test/oracles/document.ts`: rândul din `CAMPURI_NOI_O`, ciocnirea pe strat, judecata rețetei de la
# v37). Prinse de `document.v37.oracol.test.ts`, `document.v36.oracol.test.ts` și de corpusul de aur
# (`documente.aur.test.ts`). Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/migrari.ts'
D = 'src/model/document.ts'
Q = 'test/oracles/document.ts'

o('V00', M, " * v36 → v37 (ADR 0325 §1, „Implementarea 19.1↑c”): rețeta stratului din formă, schimbă doar numărul.",
  " * v36 → v37 (ADR 0325 §1, „Implementarea 19.1↑c”):  rețeta stratului din formă, schimbă doar numărul.", 'unit',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('V01', M, "          if (ob(st) && Object.hasOwn(st, 'reteta')) {", "          if (false && ob(st) && Object.hasOwn(st, 'reteta')) {", 'unit',
  'un v36 cu `reteta` pe un strat e migrat pe tăcute (ciocnirea pierdută)')
o('V02', M, "      if (Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));\n    }\n  }\n  return { ok: true, doc: { ...doc, schema: 37 } };",
  "    }\n  }\n  return { ok: true, doc: { ...doc, schema: 37 } };", 'unit',
  'ciocnirea se caută doar pe rădăcină: un relief dintr-un grup scapă')
o('V03', M, "  return { ok: true, doc: { ...doc, schema: 37 } };", "  return { ok: true, doc: { ...doc, schema: 37, rev: 0 } };", 'unit',
  'migrarea schimbă și altceva decât numărul (revizia)')
o('V04', M, "      if (n['tip'] === 'element' && ob(f) && f['tip'] === 'relief' && Array.isArray(f['straturi'])) {\n        for (const st of f['straturi'] as unknown[]) {\n          if (ob(st) && Object.hasOwn(st, 'reteta')) {",
  "      if (n['tip'] === 'element' && ob(f) && f['tip'] === 'relief' && Array.isArray(f['straturi']) && f['straturi'].length > 1) {\n        for (const st of f['straturi'] as unknown[]) {\n          if (ob(st) && Object.hasOwn(st, 'reteta')) {", 'unit',
  'ciocnirea se caută doar pe reliefurile cu mai multe straturi')
# V05 (aplicația rămasă pe v36) a rămas fără țintă la v38 (felia 20.1↑c-5, 30.11): versiunea aplicației o păzește acum W03 din
# `test/otravuri/20.1c-5.py`, cu aceeași probă (un document al versiunii curente, „mai nou” pentru aplicația rămasă în urmă).
o('V06', Q, "  37: ['strat-relief:reteta'],", "  37: [],", 'unit',
  'oracolul fără ciocnirea v36 → v37 (un v36 cu rețetă urcă pe tăcute)')
o('V07', Q, "    if (versiune >= 37 && are(s, 'reteta')) for (const x of problemeRetetaO(s['reteta'])) rez.push(`${cs}.reteta${x}`);",
  "    if (versiune >= 38 && are(s, 'reteta')) for (const x of problemeRetetaO(s['reteta'])) rez.push(`${cs}.reteta${x}`);", 'unit',
  'oracolul nu judecă rețeta la v37 (o rețetă stricată trece pe hârtie)')
o('V08', Q, "  if (!intre(r['celula'], P.celulaMin, P.celulaMax)) rez.push(", "  if (!intre(r['celula'], P.celulaMin, P.celulaMax * 2)) rez.push(", 'unit',
  'oracolul primește o celulă a rețetei peste 100 mm')
o('V09', Q, "          if (esteObiect(x) && Object.hasOwn(x, nume)) rez.push(",
  "          if (k > 0 && esteObiect(x) && Object.hasOwn(x, nume)) rez.push(", 'unit',
  'ciocnirea pe strat se caută doar de la al doilea strat')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/document.v37.oracol.test.ts', 'test/unit/document.v36.oracol.test.ts', 'test/unit/documente.aur.test.ts'],
}
E2E = []
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): V04.
