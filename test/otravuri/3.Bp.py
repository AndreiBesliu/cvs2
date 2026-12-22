# Lista de otrăvuri a feliei 3.Bp (modelul recenziei, la alegere, pentru proba cu Opus 5.6 cerută de owner pe 22.12: „Fă
# proba”; ADR 0148, completarea din 22.12), alese de autor: lista albă a modelelor și cel implicit, refuzul unui nume din
# afara ei (și cu un spațiu), modelul ales în raport, rândurile jetoanelor (ordinea, prețul necunoscut), verificarea că
# modelul cerut a răspuns, intrarea din workflow și drumul ei prin `env:`. Scriptul cu Agent SDK se probează la rulare:
# modelul cerut trebuie să apară printre cele care au răspuns, altfel raportul o spune.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'scripts/agent/recenzie-calcul.ts'
W = '.github/workflows/agent.yml'

o('P01', C, "export const MODELE_RECENZIE = ['claude-opus-5-6', 'claude-opus-5-5'] as const;",
  "export const MODELE_RECENZIE = ['claude-opus-5-6', 'claude-opus-5-5', 'claude-fable-5-2'] as const;", 'unit',
  'un model mai scump intră în listă fără decizia owner-ului')
o('P02', C, "export const MODEL_RECENZIE: ModelRecenzie = MODELE_RECENZIE[0];",
  "export const MODEL_RECENZIE: ModelRecenzie = MODELE_RECENZIE[1];", 'unit', 'implicitul nu mai e primul din listă (din 3.Bq, Opus 5.6)')
o('P03', C, "  if (model === undefined) throw new Error(`MODEL:", "  if (model === null) throw new Error(`MODEL:", 'unit',
  'un nume din afara listei trece mai departe (fără model)')
o('P04', C, "  const m = env['MODEL'] ?? '';", "  const m = (env['MODEL'] ?? '').trim();", 'unit',
  'un nume cu spațiu la capăt e primit')
o('P05', C, "  const model = m === '' ? MODEL_RECENZIE : MODELE_RECENZIE.find((x) => x === m);",
  "  const model = m === '' ? MODEL_RECENZIE : MODELE_RECENZIE.find((x) => x.toLowerCase() === m.toLowerCase());", 'unit',
  'un nume scris cu majuscule e primit')
o('P06', C, "pași, modelul ${i.model}`,", "pași, modelul ${MODEL_RECENZIE}`,", 'unit',
  'raportul spune modelul implicit, nu pe cel ales')
o('P07', C, "  return Object.keys(f).sort().map((nume) => {", "  return Object.keys(f).map((nume) => {", 'unit',
  'rândurile jetoanelor ies în ordinea cheilor, nu a numelui')
o('P08', C, "const pret = u.costBasis === 'unknown' ?", "const pret = u.costBasis === 'necunoscut' ?", 'unit',
  'un preț necunoscut de SDK nu se mai spune (plafonul nu se ține, pe tăcute)')
o('P09', C, "ieșire ${intreg(u.outputTokens)} (", "ieșire ${intreg(u.inputTokens)} (", 'unit',
  'jetoanele de ieșire sunt de fapt cele de intrare')
o('P10', C, "  if (folosite.length && !folosite.includes(i.model)) {", "  if (folosite.length && folosite.includes(i.model)) {", 'unit',
  'modelul care n-a răspuns trece neobservat (și apare unul care a răspuns)')
o('P11', C, "  if (folosite.length && !folosite.includes(i.model)) {", "  if (!folosite.includes(i.model)) {", 'unit',
  'o recenzie căzută înaintea primei cereri e anunțată greșit ca alt model')
o('P12', C, "const intreg = (x: number): string => Math.round(x).toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g, ' ');",
  "const intreg = (x: number): string => Math.round(x).toString();", 'unit', 'miile nu se mai despart')
o('P13', W, "          MODEL: ${{ inputs.model }}\n", "", 'unit', 'workflow-ul nu dă modelul scriptului (care ia implicitul)')
o('P14', W, "          - claude-opus-5-5\n", "          - claude-fable-5-2\n", 'unit', 'workflow-ul oferă alt model decât lista scriptului')
o('P15', W, "        default: claude-opus-5-6\n", "        default: claude-opus-5-5\n", 'unit', 'implicitul workflow-ului diferă de al scriptului')

# Ancorele P01, P14, P15 mutate pe codul din felia 3.Bq (Opus 5.6 implicit, primul în listă).
SETURI = {'unit': ['test/unit/agent.recenzie.test.ts']}
E2E = []
