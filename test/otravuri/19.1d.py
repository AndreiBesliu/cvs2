# Lista de otrăvuri a feliei 19.1↑d (Zero și Zero Rest; ADR 0325 §2, răspunsurile 2a și 3a), 29.11.2026, alese de autor: valorile
# (`src/relief/zero.ts`), regiunea (`mascaForma`, `src/relief/forme.ts`), cererea `zero` a workerului (`src/jobs/calculRelief.ts`),
# stratul copt (`cuStratCopt`, `src/model/straturiRelief.ts`), ajutorul din aplicație (`src/app/reliefZero.ts`) și secțiunea din
# panou (`src/app/ZeroRelief.tsx`). Prinse de `relief.zero.test.ts` și, în aplicația construită, de `relief.zero.spec.ts`. Plus un
# martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


Z = 'src/relief/zero.ts'
F = 'src/relief/forme.ts'
C = 'src/jobs/calculRelief.ts'
M = 'src/model/straturiRelief.ts'
A = 'src/app/reliefZero.ts'
P = 'src/app/ZeroRelief.tsx'

o('D00', Z, "/** Ce devin celulele: goale sau 0. */", "/** Ce devin celulele: goale sau 0.  */", 'unit', 'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('D01', Z, "inauntru = unde === 'inauntru' ? 1 : 0;", "inauntru = 1;", 'unit', 'Zero Rest lucrează tot înăuntru')
o('D02', Z, "v = fel === 'gol' ? NaN : 0,", "v = NaN,", 'unit', '„pune la zero” golește')
o('D03', Z, "out[k] = masca[k] === inauntru ? v : (valori[k] ?? NaN);", "out[k] = masca[k] === inauntru && valori[k] === valori[k] ? v : (valori[k] ?? NaN);", 'unit',
  'celulele goale din regiune nu primesc 0')
o('D04', Z, "out[k] = masca[k] === inauntru ? v : (valori[k] ?? NaN);", "out[k] = masca[k] === inauntru ? v : 0;", 'unit', 'restul stratului pierdut')
o('D05', F, "  return regiune(g, bucati(laturi(contururi)));", "  return regiune({ ...g, celula: g.celula * 2 }, bucati(laturi(contururi)));", 'unit',
  'regiunea pe altă grilă decât a stratului')
o('D06', C, "  const m = mascaForma({ nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.contururi);", "  const m = mascaForma({ nx: c.nx, ny: c.ny, celula: c.celula }, c.contururi);", 'unit',
  'regiunea cu celula reliefului, nu cu cea de pe foaie (relieful mărit)')
o('D07', C, "  if (c.unde === 'inauntru' && !m.includes(1)) return { ok: false, cod: 'forma', detaliu: 'regiunea nu cuprinde centrul niciunei celule a reliefului' };\n",
  "", 'unit', 'Zero pe o regiune fără celule trece (și nu schimbă nimic)')
o('D08', C, "Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };\n  const h = hartaDinText(c.strat.harta);\n  if (!h || h.nx !== c.nx || h.ny !== c.ny) return { ok: false, cod: 'harta' };",
  "Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };\n  const h = hartaDinText(c.strat.harta);\n  if (!h) return { ok: false, cod: 'dale-lipsa' };", 'unit',
  'o hartă greșită, cu alt cod (ancora cu rândul de dinainte: cererea `operatie` are același cod)')
# 3.Bs (23.12): mutată pe codul de azi (b1f83cc4c, 20.1↑k: stratul copt își pierde și `conservativ`, v47)
o('D09', M, "  if (!s || s.dale === dale) return null;\n  const { reteta: _r, conservativ: _c, ...rest } = s;",
  "  if (!s) return null;\n  const { reteta: _r, conservativ: _c, ...rest } = s;", 'unit',
  'aceeași hartă tot coace stratul')
o('D10', M, "  straturi[k] = { ...rest, dale };\n  return { ...f, straturi };\n}\n\n", "  straturi[k] = { ...s, dale };\n  return { ...f, straturi };\n}\n\n", 'unit',
  'stratul copt își păstrează rețeta')
o('D12', A, "    strat: { mod: s.mod, vizibil: s.vizibil, harta: st.text, octeti: st.octeti }, unde, fel,", "    strat: { mod: s.mod, vizibil: s.vizibil, harta: st.text, octeti: st.octeti }, unde, fel: 'gol',", 'e2e',
  'felul ales ignorat: mereu golește')
o('D13', P, "  const strat = (ales !== null ? f.straturi.find((x) => x.id === ales) : undefined) ?? sus[0];", "  const strat = f.straturi[0];", 'e2e',
  'stratul implicit e cel de jos')
o('D14', P, "      {strat?.reteta && <p className=\"prop-nota-piesa\" data-testid=\"relief-zero-copt\">", "      {false && strat?.reteta && <p className=\"prop-nota-piesa\" data-testid=\"relief-zero-copt\">", 'e2e',
  'pierderea rețetei nu e spusă înainte')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.zero.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.zero.spec.ts']
