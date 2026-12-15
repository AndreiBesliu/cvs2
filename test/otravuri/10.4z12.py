# Lista de otrăvuri a feliei 10.4↑z-12 (ADR 0333 §2, „Leagă din nou”).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/coteLegare.ts'
COTE = 'src/app/Cote.tsx'
PANOU = 'src/app/PanouCota.tsx'

o('G01', M, "export const TOLERANTA_LEGARE = 0.001;", "export const TOLERANTA_LEGARE = 0.1;", 'unit',
  'toleranța largă: un capăt la 0,003 mm se leagă (nu mai e „exact acolo”)')
o('G02', M, "    if (q?.stare !== 'dezlegata') return structuredClone(a);", "    if (q?.stare === 'libera') return structuredClone(a);", 'unit',
  'un capăt legat se leagă din nou (poate pe alt punct)')
o('G03', M, "    return { ...structuredClone(a), x: t.p.x, y: t.p.y, legatura: structuredClone(t.date) };",
  "    return { ...structuredClone(a), x: t.p.x, y: t.p.y };", 'unit', 'punctul găsit, dar fără legătură')
o('G04', M, "      ramase++;\n", "", 'unit', 'capetele rămase nu se numără')
o('G05', M, "const FELURI: ReadonlySet<FelPunct> = new Set(['varf', 'mijloc', 'centru', 'cadran', 'cutie']);",
  "const FELURI: ReadonlySet<FelPunct> = new Set(['varf', 'mijloc', 'cadran', 'cutie']);", 'unit', 'centrul cercului nu se mai leagă')
o('G06', M, "  if (!Array.isArray(c.puncte) || !puncte.some((q) => q.stare === 'dezlegata')) return null;",
  "  if (!Array.isArray(c.puncte)) return null;", 'unit', 'fără capete dezlegate: tot o cotă nouă, nu nimic')
o('G07', COTE, "return r && r.legate > 0 ? scrie(() => r.cota) : { ok: false, motiv: 'prop.cota.leaga.nimic' };",
  "return r ? scrie(() => r.cota) : { ok: false, motiv: 'prop.cota.leaga.nimic' };", 'e2e', 'nimic legat: fără refuz')
o('G08', PANOU, "            {cota.stare === 'dezlegata' ? (", "            {cota.stare !== 'libera' ? (", 'e2e',
  'butonul se vede și pe o cotă legată')

SETURI = {'unit': ['test/unit/cote.legare.test.ts']}
E2E = ['test/e2e/cote.leaga.spec.ts']
