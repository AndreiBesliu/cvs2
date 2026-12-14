# Lista de otrăvuri a feliei 29.A↑f-5 (fila Utilizatori cu abonamentele, ADR 0400 §G 22; reparațiile recenziei 48081483086),
# 12.12.2026, alese de autor: abonamentul citit, planul „Abonament” din dreptul serverului și ordinea lui (personal, dezactivat),
# starea pe rând, filtrul, dreptul pe scurt, panoul contului ales. Prinse de `test/unit/admin.utilizatori.abonament.test.ts` și
# `test/unit/admin.utilizatori.test.ts` (set `u`) și, în browser, de `test/e2e-emulator/utilizatori.emulator.spec.ts` (setul
# „e2e”, cu `scripts/otravuri-emulatoare.py`). Plus un martor. „Abonamentul peste personal” nu e o otravă: personalul și
# abonamentul vin din același drept (`drept.plan`), deci nu pot fi amândouă adevărate. Proba Veniturilor la schimbarea orei
# e doar a probei: căderea ei pe socoteala veche (în ore) e spusă în fișă, nu e o otravă a codului.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


D = 'src/admin/utilizatori/date.ts'
V = 'src/admin/utilizatori/vedere.ts'
F = 'src/admin/utilizatori/FilaUtilizatori.tsx'

o('A00', V, "export function stareAbonament(a: Abonament): StareAbonament {",
  "export function stareAbonament(a: Abonament): StareAbonament {\n  const nefolositA = 1; void nefolositA;", 'u', 'martorul (trebuie să scape)')
o('A01', D, "    abonament: abonamentDin(d['abonament']),", "    abonament: null,", 'u', 'abonamentul nu se citește')
o('A02', D, "  if (c.plan !== 'dezactivat' && c.dreptAbonament !== null && acum < c.dreptAbonament.pana) return 'abonament';", "", 'u',
  'planul „Abonament” nu apare niciodată')
o('A03', D, "  if (c.plan !== 'dezactivat' && c.dreptAbonament !== null && acum < c.dreptAbonament.pana) return 'abonament';",
  "  if (c.plan !== 'dezactivat' && c.dreptAbonament !== null) return 'abonament';", 'u', 'abonamentul ține și după capătul dreptului')
o('A04', D, "  if (c.plan !== 'dezactivat' && c.dreptAbonament !== null && acum < c.dreptAbonament.pana) return 'abonament';",
  "  if (c.dreptAbonament !== null && acum < c.dreptAbonament.pana) return 'abonament';", 'u', 'abonamentul peste dezactivat')
o('A06', D, "  if (c.plan !== 'dezactivat' && c.dreptAbonament !== null && acum < c.dreptAbonament.pana) return 'abonament';",
  "  if (c.plan !== 'dezactivat' && c.abonament !== null && c.abonament.stare !== 'canceled') return 'abonament';", 'u',
  'ghicit din abonamentul ținut, nu din dreptul serverului')
o('A07', V, "    case 'active': return a.anulatLaCapat ? 'anulat-la-capat' : 'activ';", "    case 'active': return 'activ';", 'u',
  'anulat la capăt arătat activ')
o('A08', V, "    case 'past_due':\n    case 'unpaid': return 'esuat';\n", "", 'u',
  'plata eșuată arătată încheiată')
o('A09', V, "    case 'trialing': return 'proba';", "    case 'trialing': return 'activ';", 'u', 'proba arătată activă')
o('A10', V, "export const FILTRE_PLAN: readonly FiltruPlan[] = ['toate', 'abonament', ...PLANURI.filter((p) => p !== 'abonament')];",
  "export const FILTRE_PLAN: readonly FiltruPlan[] = ['toate', ...PLANURI.filter((p) => p !== 'abonament')];", 'u', 'fără filtrul „Abonament”')
o('A11', V, "    return { fel: 'abonament', nivel: c.dreptAbonament.nivel,",
  "    return { fel: 'abonament', nivel: c.abonament?.nivel ?? c.dreptAbonament.nivel,", 'u', 'nivelul abonamentului ținut, nu al dreptului')
o('E01', F, "                                {d?.fel === 'abonament' ? <span className=\"admin-slab\" data-util=\"nivel\"> · {d.nivel}</span> : null}\n", "",
  'e2e', 'în browser, fără nivelul pe rând')
o('E02', F, "      <AbonamentCont con={con} c={c} acum={acum} limba={limba} poateReduceri={poateReduceri} faraAppCheck={faraAppCheck} dupa={reciteste} />\n", "", 'e2e',
  'în browser, fără panoul abonamentului (ancora mutată de 29.A↑f-6)')
o('E03', F, "  const d = c.dreptAbonament !== null && acum < c.dreptAbonament.pana ? c.dreptAbonament : null;\n  if (a === null && d === null) return null;",
  "  const d = c.dreptAbonament;\n  if (a === null && d === null) return null;", 'e2e', 'în browser, un abonament încheiat cu dreptul vechi arătat')

SETURI = {
    'u': ['test/unit/admin.utilizatori.abonament.test.ts', 'test/unit/admin.utilizatori.test.ts'],
}
E2E = ['test/e2e-emulator/utilizatori.emulator.spec.ts']
GREP = {'E01': 'abonamentele', 'E02': 'abonamentele', 'E03': 'abonamentele'}
