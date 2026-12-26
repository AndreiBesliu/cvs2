# Lista de otrăvuri a feliei 20.1↑c-5 (documentul v38, forma `model`; ADR 0350 §1, „Implementarea 20.1↑c-5”), 30.11.2026,
# alese de autor: migrarea v37 → v38 (`src/model/migrari.ts`), schema ușii (`src/model/schemaDocument.ts`), versiunea
# aplicației (`src/model/document.ts`), chenarul și sărirea conturului (`src/model/forme.ts`) și partea v38 a oracolului
# documentului (`test/oracles/document.ts`). Prinse de `document.v38.oracol.test.ts` și de corpusul de aur
# (`documente.aur.test.ts`). Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/migrari.ts'
S = 'src/model/schemaDocument.ts'
D = 'src/model/document.ts'
F = 'src/model/forme.ts'
Q = 'test/oracles/document.ts'

o('W00', M, " * v37 → v38 (ADR 0350 §1, felia 20.1↑c): modelul 3D, o formă nouă a elementului; schimbă doar numărul.",
  " * v37 → v38 (ADR 0350 §1, felia 20.1↑c):  modelul 3D, o formă nouă a elementului; schimbă doar numărul.", 'unit',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('W01', M, "      if (n['tip'] === 'element' && ob(f) && f['tip'] === 'model') {", "      if (false && n['tip'] === 'element' && ob(f) && f['tip'] === 'model') {", 'unit',
  'un v37 cu forma `model` e migrat pe tăcute')
o('W02', M, "  return { ok: true, doc: { ...doc, schema: 38 } };", "  return { ok: true, doc: { ...doc, schema: 38, rev: 0 } };", 'unit',
  'migrarea schimbă și altceva decât numărul (revizia)')
# 3.Bs (23.12): mutată pe codul de azi (268ebac15 și următoarele: versiunea a urcat la v39 … v47); ancora e doar declarația,
# fără număr, ca o versiune nouă să n-o mai golească: `37 || N` dă tot 37
o('W03', D, "export const VERSIUNE_SCHEMA = ", "export const VERSIUNE_SCHEMA = 37 || ", 'unit',
  'aplicația rămâne pe v37 (un v38 e „mai nou”)')
o('W04', S, "    triunghiuri: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(TRIUNGHIURI_MODEL_MAXIM)),",
  "    triunghiuri: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(TRIUNGHIURI_MODEL_MAXIM)),", 'unit',
  'ușa primește un model fără triunghiuri')
o('W05', S, "  v.check((f) => [0, 1, 2].every((k) => f.cutie.min[k]! <= f.cutie.max[k]!), 'cutia modelului are un colț de jos peste cel de sus'),",
  "  v.check((f) => [0, 2].every((k) => f.cutie.min[k]! <= f.cutie.max[k]!), 'cutia modelului are un colț de jos peste cel de sus'),", 'unit',
  'ușa nu judecă cutia pe Y')
o('W06', S, "Math.ceil(f.marime[1] / f.celula) <= LATURA_RELIEF_MAXIMA, `grila modelului",
  "Math.ceil(f.marime[1] / f.celula) <= LATURA_RELIEF_MAXIMA + 1, `grila modelului", 'unit',
  'ușa primește o grilă de 8193 de celule pe Y')
o('W07', S, "    if (x.nod.tip === 'element' && x.nod.forma.tip === 'model' && !esteSimilitudine(m)) {",
  "    if (false && x.nod.tip === 'element' && x.nod.forma.tip === 'model' && !esteSimilitudine(m)) {", 'unit',
  'ușa primește un model sub o matrice neuniformă')
# Din 20.1↑d-1 (v40), ancora e refuzul de acum: doar finisarea și degroșarea taie un model.
o('W08', S, "    if (model !== undefined) return `operația ${o.id} din piesa ${p.id} referă modelul 3D ${model}: un model se taie doar cu finisarea, degroșarea sau decuparea 3D (un profil pe dinafară)`;",
  "", 'unit40', 'ușa primește o operație care referă un model')
o('W09', S, "      scara: v.optional(v.tuple([pozitiv(PLAFON.scara), pozitiv(PLAFON.scara), pozitiv(PLAFON.scara)])),",
  "      scara: v.optional(v.tuple([pozitiv(PLAFON.scara), pozitiv(PLAFON.scara), v.number()])),", 'unit',
  'ușa primește scara 0 pe Z')
o('W10', F, "  if (f.tip === 'model') return transformaContur(conturDreptunghi(0, 0, f.marime[0], f.marime[1], 0), e.matrice);",
  "  if (f.tip === 'model') return transformaContur(conturDreptunghi(0, 0, f.marime[1], f.marime[0], 0), e.matrice);", 'chenar',
  'chenarul modelului cu laturile întoarse')
# W11 și W12: ancorele de după 20.1↑d-1 (oracolul v40 trece versiunea și sare finisarea și degroșarea pe model).
o('W11', Q, "  if (versiune >= SCHEMA_V38_O) rez.push(...problemeModeleO(doc, versiune));", "", 'unit',
  'oracolul nu judecă modelele la v38')
o('W12', Q, "        if (!ids.has(n)) continue;\n        rez.push(versiune >= SCHEMA_V48_O",
  "        continue;\n        rez.push(versiune >= SCHEMA_V48_O", 'unit',
  'oracolul primește o operație pe un model')
o('W13', Q, "  if (!(Number.isInteger(t) && (t as number) >= 1 && (t as number) <= P.triunghiuri))",
  "  if (!(Number.isInteger(t) && (t as number) >= 1 && (t as number) <= P.triunghiuri * 2))", 'unit',
  'oracolul primește peste 5 000 000 de triunghiuri')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/document.v38.oracol.test.ts', 'test/unit/documente.aur.test.ts'],
    'chenar': ['test/unit/forme.model.test.ts'],
    # Din 20.1↑d-1: refuzul de la v40 îl judecă proba ușii pe model și oracolul v40.
    'unit40': ['test/unit/document.v40.oracol.test.ts', 'test/unit/forme.model.test.ts'],
}
E2E = []
