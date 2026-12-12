# Lista de otrăvuri a feliei 20.1↑f-3 (zona în document, v43, și legată în lucrare; ADR 0350, „Forma în document (20.1↑f-3)”),
# 12.12.2026, alese de autor. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SD = 'src/model/schemaDocument.ts'
MG = 'src/model/migrari.ts'
ZO = 'src/cam/zonaOperatie.ts'
JB = 'src/cam/job.ts'
RE = 'src/cam/reliefElement.ts'
FN = 'src/model/finisare.ts'

o('X00', ZO, "const TOLERANTA_ZONA = 0.001;", "const TOLERANTA_ZONA =  0.001;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('X01', SD, "    unghi: v.optional(v.pipe(v.number(), v.finite(), v.minValue(0), v.ltValue(360))),",
  "    unghi: v.optional(v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(360))),", 'unit', 'ușa primește unghiul 360')
o('X02', SD, "  v.check((z) => z.fel !== 'dreptunghi' || (z.x !== undefined && z.y !== undefined && z.w !== undefined && z.h !== undefined),",
  "  v.check((z) => z.fel !== 'dreptunghi' || (z.x !== undefined && z.y !== undefined && z.h !== undefined),", 'unit',
  'ușa nu mai cere lățimea dreptunghiului')
o('X03', SD, "  v.check((z) => (z.inJur === 'nivel') === (z.nivel !== undefined), 'nivelul zonei vine doar cu inJur: nivel, și invers'),",
  "  v.check((z) => z.inJur !== 'nivel' || z.nivel !== undefined, 'nivelul zonei vine doar cu inJur: nivel, și invers'),", 'unit',
  'nivelul primit fără inJur: nivel')
o('X04', SD, "    margine: v.optional(v.picklist(['centru', 'trece'])),", "    margine: v.optional(v.picklist(['centru', 'trece', 'inauntru'])),",
  'unit', 'ușa primește „inauntru” scris (lipsa e „inauntru”)')
o('X05', MG, "      if (!ob(o) || !Object.hasOwn(o, 'zona')) continue;", "      if (!ob(o) || !Object.hasOwn(o, 'zonaa')) continue;", 'unit',
  'migrarea nu mai refuză un v42 cu `zona`')
o('X06', ZO, "    const u = ((z.unghi ?? 0) * Math.PI) / 180, cu = Math.cos(u), su = Math.sin(u);",
  "    const u = (-(z.unghi ?? 0) * Math.PI) / 180, cu = Math.cos(u), su = Math.sin(u);", 'unit', 'dreptunghiul rotit invers')
o('X07', ZO, "      const p = aplica(f.matricePiesa, { x: x + cu * lx - su * ly, y: y + su * lx + cu * ly });",
  "      const p = { x: x + cu * lx - su * ly, y: y + su * lx + cu * ly };", 'unit', 'dreptunghiul rămâne în sistemul piesei')
o('X08', ZO, "      if (!c.contur.inchis) return", "      if (false && !c.contur.inchis) return", 'unit', 'o cale deschisă primită în zonă')
o('X09', ZO, "  if (grile.length !== 1) {", "  if (grile.length < 1) {", 'unit', 'silueta pe două elemente primită')
o('X10', ZO, "  return { ok: true, zona: { inele: silueta(grile[0]!), d: z.distanta ?? 0, margine } };",
  "  return { ok: true, zona: { inele: silueta(grile[0]!), d: 0, margine } };", 'unit', 'lărgirea conturului ignorată')
o('X11', ZO, "      inel[k] = m.a * lx + m.c * ly + m.e;", "      inel[k] = m.a * lx + m.c * ly;", 'unit', 'silueta fără mutarea grilei')
o('X12', ZO, "  const v = inJur === 'fata' ? 0 : -(nivel ?? 0);", "  const v = inJur === 'fata' ? 0 : (nivel ?? 0);", 'unit',
  'nivelul din jur pus deasupra feței')
o('X13', ZO, "  for (let k = 0; k < g.gol.length; k++) if (g.gol[k] === 1) g.r.z[k] = v;", "  for (let k = 0; k < g.gol.length; k++) g.r.z[k] = v;",
  'unit', 'nivelul pus și pe celulele pline')
o('X14', ZO, "  const margine = z.margine ?? 'inauntru';", "  const margine = z.margine ?? 'centru';", 'unit', 'marginea implicită „centru”')
o('X15', JB, "      if (o.zona !== undefined && o.tip !== 'finisare' && o.tip !== 'degrosare') return",
  "      if (o.zona !== undefined && o.tip === 'tesire') return", 'unit', 'zona primită pe un profil')
o('X16', JB, "    ...(zo.zona ? { zona: zo.zona } : {}),", "", 'unit', 'zona nu ajunge în lucrare')
o('X17', JB, "    cuNivelulDinJur(g, o.zona?.inJur, o.zona?.nivel);", "", 'unit', 'nivelul din jur ignorat')
o('X18', RE, "    for (let k = 0; k < gol.length; k++) { const v = camp.v[k]!; if (v !== v) gol[k] = 1; }", "", 'unit',
  'modelul fără celule goale (silueta = toată grila)')
o('X19', RE, "if (!(c.valori[k]! > min)) gol[k] = 1;", "if (!(c.valori[k]! >= min)) gol[k] = 1;", 'unit', 'relieful: toate celulele goale')
o('X20', FN, "      if (o.zona?.fel === 'vectori') {", "      if (o.zona?.fel === 'contur') {", 'unit', 'elementele zonei vectori nu se iau')

SETURI = {
    'unit': [
        'test/unit/zonaOperatie.test.ts', 'test/unit/document.v43.oracol.test.ts', 'test/unit/document.v42.oracol.test.ts',
        'test/unit/documente.aur.test.ts',
    ],
}
