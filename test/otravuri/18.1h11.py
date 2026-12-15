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
# Felia 18.1↑k (15.12.2026): din 18.1↑h-13 și h-14, consumatorii nu mai desfac programul la intrare, ci citesc blocul pe loc
# (`miscariPeRand`, iar postul îl scrie direct). O otravă de aici a fost mutată pe locul nou doar unde stricăciunea ei („sare
# blocurile”) nu e deja o otravă a acelor felii; altfel a fost scoasă, cu otrava care o ține.
# B08 mutată: postul scrie blocul pe loc (18.1↑h-14); otrava îl face să sară peste bloc, ca `scrie` de dinainte, care nu-l știa.
o('B08', 'src/post/post.ts', "    if (mv.tip === 'taieri') {\n      const { puncte, avansuri } = mv;",
  "    if (mv.tip === 'taieri') {\n      continue;\n      const { puncte, avansuri } = mv;", 'blocuri', 'postul nu mai scrie blocurile')
# B09 scoasă: pe scule, programul nu se mai desface; o parte doar cu blocuri sărită e Q11 din 18.1h14.py (`taie` fără blocuri).
# B10 scoasă: „ieșirea din foaie sare blocurile” e P20 din 18.1h13.py, pe bucla de acum.
# B11 scoasă: „tăișul sare blocurile” e P22 din 18.1h13.py.
# B12 mutată: simularea citește blocul pe loc (18.1↑h-13); bucla fără `miscariPeRand` trece de bloc (nu e rapidă, tăiere, arc).
o('B12', 'src/sim/program.ts', "  for (const m of miscariPeRand(p.miscari)) {\n    q++;", "  for (const m of p.miscari) {\n    q++;", 'blocuri',
  'simularea sare blocurile')
# B13 scoasă: coliziunea nu mai are indici de mișcare (spune locul după etichete), iar cele două bucle care ar sări blocurile
# sunt P14 (cutia) și P15 (judecata) din 18.1h13.py.
o('B14', 'src/jobs/rezumat.ts', "  const n = numarMiscari(program.miscari);", "  const n = program.miscari.length;", 'blocuri',
  'timpii pe mișcare: câte unul pe bloc')
# B15 mutată: animația citește blocul pe loc (18.1↑h-13); fără `miscariPeRand`, blocul ajunge la `taieri` și oprește animația.
o('B15', 'src/sim/animatie.ts', "  for (const m of miscariPeRand(program.miscari)) {", "  for (const m of program.miscari) {", 'blocuri',
  'animația nu mai desface programul')
# B16 scoasă: „traseul pe pânză sare blocurile” e P18 din 18.1h13.py.
# B17 scoasă: „alegerea pe traseu sare blocurile” e P19 din 18.1h13.py.
o('B18', IM, "    for (const t of [b.puncte.buffer, b.avansuri.buffer]) if (t instanceof ArrayBuffer) rez.add(t);",
  "    for (const t of [b.puncte.buffer]) if (t instanceof ArrayBuffer) rez.add(t);", 'blocuri',
  'avansurile blocului nu se transferă')


# ---- Seturile ----
SETURI = {
    'blocuri': ['test/unit/ir.blocuri.test.ts'],
}
