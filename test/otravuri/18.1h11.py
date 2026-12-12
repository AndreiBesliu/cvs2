# Lista de otrăvuri a feliei 18.1↑h-11 (blocul de tăieri în IR, ADR 0324), 12.12.2026, alese de autor: desfacerea blocului
# (ordinea axelor, pasul, numărătoarea, verificarea), împachetarea (tablourile purtate, blocul păstrat) și desfacerea de la
# intrarea fiecărui consumator (postul pe un fișier și pe scule, ieșirea din foaie, tăișul, simularea, coliziunea, timpii pe
# mișcare, animația, traseul pe pânză, alegerea pe traseu). Fiecare trebuie prinsă de `ir.blocuri.test.ts`. Plus un martor, care
# nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BL = 'src/ir/blocuri.ts'
IM = 'src/jobs/impachetare.ts'

o('B00', BL, "export type BlocTaieri = Extract<Miscare, { tip: 'taieri' }>;",
  "export type BlocTaieri = Extract<Miscare, { tip: 'taieri' }>;\nconst NEFOLOSIT = 1;", 'blocuri', 'martorul (trebuie să scape)')
o('B01', BL, "    rez[k] = { tip: 'taiere', la: { X: puncte[3 * k]!, Y: puncte[3 * k + 1]!, Z: puncte[3 * k + 2]! }, avans: avansuri[k]! };",
  "    rez[k] = { tip: 'taiere', la: { X: puncte[3 * k + 1]!, Y: puncte[3 * k]!, Z: puncte[3 * k + 2]! }, avans: avansuri[k]! };",
  'blocuri', 'X și Y schimbate între ele la desfacere')
o('B02', BL, "    rez[k] = { tip: 'taiere', la: { X: puncte[3 * k]!, Y: puncte[3 * k + 1]!, Z: puncte[3 * k + 2]! }, avans: avansuri[k]! };",
  "    rez[k] = { tip: 'taiere', la: { X: puncte[2 * k]!, Y: puncte[2 * k + 1]!, Z: puncte[2 * k + 2]! }, avans: avansuri[k]! };",
  'blocuri', 'pasul 2 în loc de 3 prin puncte')
o('B03', BL, "    rez[k] = { tip: 'taiere', la: { X: puncte[3 * k]!, Y: puncte[3 * k + 1]!, Z: puncte[3 * k + 2]! }, avans: avansuri[k]! };",
  "    rez[k] = { tip: 'taiere', la: { X: puncte[3 * k]!, Y: puncte[3 * k + 1]!, Z: puncte[3 * k + 2]! || 0 }, avans: avansuri[k]! };",
  'blocuri', '−0 pierdut pe Z (devine 0)')
o('B04', BL, "  for (const m of miscari) n += m.tip === 'taieri' ? taieriBloc(m) : 1;", "  for (const m of miscari) n += 1;",
  'blocuri', 'numărul mișcărilor: un bloc numărat o dată')
o('B05', BL, "  if (b.puncte.length !== 3 * b.avansuri.length) throw", "  if (false) throw", 'blocuri',
  'blocul stricat desfăcut pe tăcute')
o('B06', IM, "      case 'taieri': blocuri.push({ puncte: m.puncte, avansuri: m.avansuri }); break;",
  "      case 'taieri': blocuri.push({ puncte: m.puncte.slice(), avansuri: m.avansuri.slice() }); break;", 'blocuri',
  'împachetarea copiază tablourile blocului (nu le mai transferă pe ale lui)')
o('B07', IM, "        miscari.push({ tip: 'taieri', puncte: bloc.puncte, avansuri: bloc.avansuri });",
  "        miscari.push({ tip: 'taieri', puncte: bloc.puncte, avansuri: bloc.avansuri.subarray(1) });", 'blocuri',
  'despachetarea pierde un avans')
o('B08', 'src/post/post.ts', "    return { ok: true, ...scrie(desfa(program), montaj, contract, optiuni) };",
  "    return { ok: true, ...scrie(program, montaj, contract, optiuni) };", 'blocuri', 'postul nu mai desface programul')
o('B09', 'src/post/post.ts', "  const program = desfa(program0);\n  if (!contract.scula.acceptate.includes('fisiere-separate'))",
  "  const program = program0;\n  if (!contract.scula.acceptate.includes('fisiere-separate'))", 'blocuri',
  'pe scule, programul nedesfăcut (o parte doar cu blocuri ar fi sărită)')
o('B10', 'src/cam/iesire.ts', "  const program = desfa(program0);", "  const program = program0;", 'blocuri',
  'ieșirea din foaie sare blocurile')
o('B11', 'src/cam/regimFreza.ts', "  const p = desfa(p0);", "  const p = p0;", 'blocuri', 'tăișul sare blocurile')
o('B12', 'src/sim/program.ts', "  const p = desfa(p0);", "  const p = p0;", 'blocuri', 'simularea sare blocurile')
o('B13', 'src/sim/coliziune.ts', "  const p = desfa(c.program), masina = c.masina, m = masina.marja;",
  "  const p = c.program, masina = c.masina, m = masina.marja;", 'blocuri', 'coliziunea: indicii mișcărilor nedesfăcuți')
o('B14', 'src/jobs/rezumat.ts', "  const n = numarMiscari(program.miscari);", "  const n = program.miscari.length;", 'blocuri',
  'timpii pe mișcare: câte unul pe bloc')
o('B15', 'src/sim/animatie.ts', "  const program = desfa(program0);", "  const program = program0;", 'blocuri',
  'animația nu mai desface programul')
o('B16', 'src/app/traseuDesen.ts', "  const miscari = desfaMiscari(miscari0);", "  const miscari = miscari0;", 'blocuri',
  'traseul pe pânză sare blocurile')
o('B17', 'src/app/traseuAlegere.ts', "  const miscari = desfaMiscari(miscari0);", "  const miscari = miscari0;", 'blocuri',
  'alegerea pe traseu sare blocurile')
o('B18', IM, "    for (const t of [b.puncte.buffer, b.avansuri.buffer]) if (t instanceof ArrayBuffer) rez.add(t);",
  "    for (const t of [b.puncte.buffer]) if (t instanceof ArrayBuffer) rez.add(t);", 'blocuri',
  'avansurile blocului nu se transferă')


# ---- Seturile ----
SETURI = {
    'blocuri': ['test/unit/ir.blocuri.test.ts'],
}
