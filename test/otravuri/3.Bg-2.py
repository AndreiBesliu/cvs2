# Lista de otrăvuri a feliei 3.Bg-2 (reparațiile din prima recenzie adevărată, 02.12.2026; ADR 0148), alese de autor:
# paza căilor pe calea reală (o legătură simbolică din commit nu scoate agentul din depozit), scoaterea legăturilor
# înaintea agentului (afară de `.git`, recursiv, ținta neatinsă), legătura scriptului cu Agent SDK (le cheamă pe
# amândouă), dosarul `.agent` făcut din nou de workflow (a doua recenzie) și ADR-urile cu o virgulă la capăt. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă,
# după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'scripts/agent/recenzie-calcul.ts'
S = 'scripts/agent/sdk/recenzie.ts'
W = '.github/workflows/agent.yml'

o('B01', C, "a.split(/[\\s,]+/).filter((x) => x !== '')", "a.split(/[\\s,]+/)", 'unit', '„0342, ” se refuză din nou')
o('B02', C, "return caleInauntru(rad, tinta)\n", "return true\n", 'unit', 'o legătură simbolică spre /proc trece de pază')
o('B03', C, "return caleInauntru(rad, tinta)\n", "return caleInauntru(radacina, tinta)\n", 'unit',
  'o rădăcină care e ea însăși o legătură (alt disc) oprește orice citire')
o('B04', C, "return refuz(`Calea ${v} nu există în depozit.`);", "return null;", 'unit',
  'o cale care nu se poate judeca pe disc trece (sau aruncă)')
o('B05', C, "    return realpathSync.native(c);\n", "    return resolve(c);\n", 'unit',
  'calea „reală” nu urmează legăturile (și inventează căi care nu există)')
o('B06', C, "      if (rel === '' && e.name === '.git') continue;\n", "", 'unit', 'se umblă și prin .git')
o('B07', C, " else if (e.isDirectory()) umbla(join(dosar, e.name), r);", "", 'unit', 'doar legăturile din rădăcină se scot')
o('B08', C, "        unlinkSync(join(dosar, e.name));\n", "", 'unit', 'legăturile se numără, dar rămân pe disc')
o('B09', C, "if (e.isSymbolicLink())", "if (e.isFile() && e.isSymbolicLink())", 'unit', 'nicio legătură nu se mai recunoaște')
o('B10', S, "const legaturi = scoateLegaturile(radacina);", "const legaturi: string[] = [];", 'unit',
  'scriptul nu mai scoate legăturile înaintea agentului')
o('B11', S, "input.tool_input, caleReala)", "input.tool_input, (c) => c)", 'unit', 'scriptul judecă doar textul căii')
o('B12', W, "          rm -rf .agent\n", "", 'unit',
  'un `.agent` adus de commit (o legătură) primește diferența: agentul pornește, plătit, fără ea')

SETURI = {'unit': ['test/unit/agent.recenzie.test.ts']}
E2E = []
