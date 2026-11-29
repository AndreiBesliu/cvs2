# Lista de otrăvuri a feliei 19.1↑f (operațiile simple pe strat; ADR 0325 §4, răspunsul 2a), 29.11.2026, alese de autor: operațiile
# pure și planul (`src/relief/operatii.ts`), sin și cos (`sinCosGrade`, `src/relief/forme.ts`), cererea `operatie` a workerului
# (`src/jobs/calculRelief.ts`), ajutorul din aplicație (`src/app/reliefOperatii.ts`) și secțiunea din panou
# (`src/app/OperatiiRelief.tsx`). Prinse de `relief.operatii.test.ts` și, în aplicația construită, de `relief.operatii.spec.ts`.
# Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/relief/operatii.ts'
F = 'src/relief/forme.ts'
C = 'src/jobs/calculRelief.ts'
A = 'src/app/reliefOperatii.ts'
P = 'src/app/OperatiiRelief.tsx'

o('F00', R, "/** Planul z = a·x + b·y + c. */", "/** Planul z = a·x + b·y + c.  */", 'unit', 'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('F01', R, "      if (z !== z) { out[k] = NaN; continue; }", "      if (z !== z) { out[k] = 0; continue; }", 'unit', 'golul devine 0')
o('F03', R, "          if (o.jos !== undefined && v < o.jos) v = o.jos;\n", "", 'unit', 'limita de jos ignorată')
o('F04', R, "          if (o.sus !== undefined && v > o.sus) v = o.sus;", "          if (o.sus !== undefined && v >= o.sus) v = o.sus - 1e-3;", 'unit', 'limita de sus mutată')
o('F05', R, "          const p = o.a * ((i + 0.5) * g.celula) + o.b * ((j + 0.5) * g.celula) + o.c;",
  "          const p = o.a * (i * g.celula) + o.b * (j * g.celula) + o.c;", 'unit', 'planul în colțul celulei, nu în centru')
o('F06', R, "          out[k] = o.inlocuieste ? p : z + p;", "          out[k] = o.inlocuieste ? z + p : p;", 'unit', 'adună și înlocuiește, inversate')
o('F07', R, "    case 'scara': return finit(o.k) && o.k > 0 ? null : 'scara înălțimii trebuie să fie un număr pozitiv';",
  "    case 'scara': return finit(o.k) ? null : 'scara înălțimii trebuie să fie un număr pozitiv';", 'unit', 'scara 0 sau negativă primită')
o('F08', R, "      return o.sus !== undefined && o.jos !== undefined && o.jos > o.sus ? 'limita de jos e mai sus decât cea de sus' : null;",
  "      return null;", 'unit', 'limita de jos peste cea de sus primită')
o('F09', R, "  if (!(Math.abs(D) > 1e-12 * scara * scara)) return null;\n", "", 'unit', 'trei puncte pe o dreaptă dau un plan (împărțire la 0)')
o('F10', R, "  const a = (z2 * y3 - z3 * y2) / D, b = (x2 * z3 - x3 * z2) / D;", "  const a = (z2 * y3 - z3 * y2) / D, b = (x3 * z2 - x2 * z3) / D;", 'unit',
  'panta pe Y cu semnul întors')
o('F11', R, "  const t = unghi === 0 ? 0 : tanGrade(unghi), [s, c] = sinCosGrade(directie), a = t * c, b = t * s;",
  "  const t = unghi === 0 ? 0 : tanGrade(unghi), [s, c] = sinCosGrade(directie), a = t * s, b = t * c;", 'unit', 'direcția măsurată de la Y')
o('F12', R, "  return { a: p.a * m.a + p.b * m.b, b: p.a * m.c + p.b * m.d, c: p.a * m.e + p.b * m.f + p.c };",
  "  return { a: p.a * m.a + p.b * m.c, b: p.a * m.b + p.b * m.d, c: p.a * m.e + p.b * m.f + p.c };", 'unit', 'matricea transpusă')
o('F13', R, "  const u = (g.nx * g.celula) / 2, v = (g.ny * g.celula) / 2,", "  const u = 0, v = 0,", 'unit', 'z₀ în colțul reliefului, nu la centru')
o('F14', F, "    case 1: return [c, 0 - s];", "    case 1: return [c, s];", 'unit', 'cos în al doilea cadran, cu semnul greșit')
o('F15', F, "  if (x <= 45) [s, c] = sinCosMic((x * PI) / 180);", "  if (x <= 90) [s, c] = sinCosMic((x * PI) / 180);", 'unit', 'seria peste 45°, fără simetrie')
o('F16', C, "  const motiv = motivOperatie(c.operatie);\n  if (motiv) return { ok: false, cod: 'operatie', detaliu: motiv };\n", "", 'unit',
  'workerul nu judecă operația')
o('F17', C, "  if (!h || h.nx !== c.nx || h.ny !== c.ny) return { ok: false, cod: 'harta' };\n  const d = daleDinHarta(h, (a) => c.strat.octeti[a]);\n  if (!d.ok) return { ok: false, cod: 'dale-lipsa', detaliu: d.lipsa.join(',') };\n  return dinValori(operatiePeStrat(",
  "  if (!h) return { ok: false, cod: 'harta' };\n  const d = daleDinHarta(h, (a) => c.strat.octeti[a]);\n  if (!d.ok) return { ok: false, cod: 'dale-lipsa', detaliu: d.lipsa.join(',') };\n  return dinValori(operatiePeStrat(",
  'unit', 'o hartă a altei grile primită')
o('F18', A, "  if (r.amprenta === s.dale) return { ok: true, forma: null };\n", "", 'e2e', 'aceeași hartă tot dă un pas (ok, nu „acelasi”)')
o('F19', A, "  return { ok: true, forma: cuStratCopt(f, s.id, r.amprenta) };", "  return { ok: true, forma: { ...f, straturi: f.straturi.map((x) => (x.id === s.id ? { ...x, dale: r.amprenta } : x)) } };", 'e2e',
  'stratul nu e copt: își păstrează rețeta')
o('F20', A, "  const o = operatieDinAlegere(op, el.matrice, f);", "  const o = operatieDinAlegere(op, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, f);", 'e2e',
  'planul nu e dus în grila reliefului')
o('F21', P, "  const strat = (ales !== null ? f.straturi.find((x) => x.id === ales) : undefined) ?? sus[0];", "  const strat = f.straturi[0];", 'e2e',
  'stratul implicit e cel de jos')
o('F22', P, "      return k > 0 ? { fel: 'scara', k } : { camp: t('prop.relief.op.k'), motiv: 'prop.relief.forma.pozitiv' };", "      return { fel: 'scara', k };", 'e2e',
  'factorul 0 trimis la calcul')
o('F23', P, "      return { fel: 'plan-puncte', puncte: [p[0]!, p[1]!, p[2]!], inlocuieste: c.inlocuieste };",
  "      return { fel: 'plan-puncte', puncte: [p[0]!, p[1]!, p[2]!], inlocuieste: false };", 'e2e', 'bifa „În locul valorilor” ignorată')
o('F24', P, "      {strat?.reteta && <p className=\"prop-nota-piesa\" data-testid=\"relief-op-copt\">", "      {false && strat?.reteta && <p className=\"prop-nota-piesa\" data-testid=\"relief-op-copt\">", 'e2e',
  'pierderea rețetei nu e spusă înainte')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.operatii.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.operatii.spec.ts']
