# Lista de otrăvuri a feliei 21.C↑b (ADR 0394 §2): câmpul `felie` pe relief și pe model (documentul v43: ușa, migrarea
# v42 → v43) și fereastra în lucrare (`reliefElement`: z′ = clamp(z, jos, sus) − jos, înaintea planului zero și, la model,
# înaintea scării). Judecate de oracolul documentului (`document.v43.oracol.test.ts`) și de probele lucrării pe hârtie și pe
# oracolul 3D (`felii.lucrare.test.ts`). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/cam/reliefElement.ts'
S = 'src/model/schemaDocument.ts'
M = 'src/model/migrari.ts'

o('B00', R, "import { fereastraFelie } from './felii.ts';", "import { fereastraFelie } from './felii.ts';\nconst NEFOLOSIT_B = 1;", 'u',
  'martorul (trebuie să scape)')
o('B01', R, '    return { ok: true, r: reliefDinModel(f ? { nx: camp.nx, ny: camp.ny, v: fereastraFelie(camp.v, f) } : camp, r.forma.celula, r.matrice, planZero) };',
  '    return { ok: true, r: reliefDinModel(camp, r.forma.celula, r.matrice, planZero) };', 'u', 'modelul tăiat întreg, fără fereastra feliei')
o('B02', R, '  const valori = r.forma.felie ? fereastraFelie(c.valori, r.forma.felie) : c.valori;', '  const valori = c.valori;', 'u',
  'relieful tăiat întreg, fără fereastra feliei')
o('B03', R, '  for (const v of valori) if (v > max) max = v;', '  for (const v of c.valori) if (v > max) max = v;', 'u',
  'fără planul zero, vârful luat din câmpul întreg, nu din fereastră')
o('B04', R, '  for (let k = 0; k < z.length; k++) z[k] = valori[k]! + dz;', '  for (let k = 0; k < z.length; k++) z[k] = c.valori[k]! + dz;', 'u',
  'grila reliefului din câmpul întreg, cu planul zero al ferestrei')
o('B05', S, "  v.check((f) => f.jos < f.sus, 'felia are jos peste sus (sau egal)'),", "  v.check((f) => f.jos <= f.sus, 'felia are jos peste sus (sau egal)'),",
  'u', 'o felie fără grosime primită de ușă')
o('B06', S, '  v.looseObject({ jos: intre0(PLAFON.latura), sus: pozitiv(PLAFON.latura) }),', '  v.looseObject({ jos: v.number(), sus: pozitiv(PLAFON.latura) }),',
  'u', 'jos negativ (sau infinit) primit de ușă')
o('B07', S, '  v.looseObject({ jos: intre0(PLAFON.latura), sus: pozitiv(PLAFON.latura) }),', '  v.looseObject({ jos: intre0(PLAFON.latura), sus: v.number() }),',
  'u', 'sus peste plafonul laturii primit de ușă')
o('B08', S, '    felie: v.optional(SchemaFelie),\n  }),\n  v.check((f) => f.nx', '  }),\n  v.check((f) => f.nx', 'u',
  'felia unui relief nejudecată de ușă')
o('B09', M, "      if (n['tip'] === 'element' && ob(f) && (f['tip'] === 'relief' || f['tip'] === 'model') && Object.hasOwn(f, 'felie')) {",
  "      if (n['tip'] === 'element' && ob(f) && f['tip'] === 'relief' && Object.hasOwn(f, 'felie')) {", 'u',
  'un v42 cu `felie` pe un model trecut pe tăcute în v43')
o('B10', M, "      if (n['tip'] === 'element' && ob(f) && (f['tip'] === 'relief' || f['tip'] === 'model') && Object.hasOwn(f, 'felie')) {",
  "      if (n['tip'] === 'element' && ob(f) && (f['tip'] === 'relief' || f['tip'] === 'model') && f['felie'] !== undefined && f['felie'] !== null) {",
  'u', 'un v42 cu `felie: null` pe un model trecut pe tăcute în v43')
o('B11', M, "      if (Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));\n    }\n  }\n  return { ok: true, doc: { ...doc, schema: 43 } };",
  "    }\n  }\n  return { ok: true, doc: { ...doc, schema: 43 } };", 'u', 'ciocnirea căutată doar pe rădăcina piesei, nu și în grupuri')
o('B12', M, "  return { ok: true, doc: { ...doc, schema: 43 } };", "  return { ok: true, doc: { ...doc, schema: 43, rev: Number(doc['rev']) + 1 } };",
  'u', 'migrarea schimbă și altceva decât numărul')

SETURI = {
    'u': ['test/unit/document.v43.oracol.test.ts', 'test/unit/felii.lucrare.test.ts', 'test/unit/documente.aur.test.ts'],
}
E2E = []
