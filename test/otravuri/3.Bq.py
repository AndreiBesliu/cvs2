# Lista de otrăvuri a feliei 3.Bq (recenzia implicită cu Opus 5.6; ADR 0148, completarea din 22.12, după răspunsul
# owner-ului „Ambele, pe mașină (Recommended)”), alese de autor: implicitul scriptului și al workflow-ului, ordinea opțiunilor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'scripts/agent/recenzie-calcul.ts'
W = '.github/workflows/agent.yml'

o('Q01', C, "export const MODELE_RECENZIE = ['claude-opus-5-6', 'claude-opus-5-5'] as const;",
  "export const MODELE_RECENZIE = ['claude-opus-5-5', 'claude-opus-5-6'] as const;", 'unit',
  'recenzia implicită rămâne pe Opus 5.5, care a scăpat patru din cele cinci lucruri importante ale probei')
o('Q02', W, "        default: claude-opus-5-6\n", "        default: claude-opus-5-5\n", 'unit',
  'workflow-ul pornit fără model ia Opus 5.5, deși scriptul spune 5.6')
o('Q03', W, "          - claude-opus-5-6\n          - claude-opus-5-5\n", "          - claude-opus-5-5\n          - claude-opus-5-6\n", 'unit',
  'opțiunile workflow-ului nu mai urmează lista scriptului (implicitul primul)')

SETURI = {'unit': ['test/unit/agent.recenzie.test.ts']}
E2E = []
