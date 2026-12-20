# Lista de otrăvuri a feliei 28.2↑-22: cursorul din bara de stare (și din bara de jos a Insulelor) scrie coordonatele în
# formatul limbii: în română cu virgula zecimală, în engleză cu punctul (ca numele elementelor, felia 3.Av).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CV = 'src/ui/CipuriVedere.tsx'
SETURI = {}
E2E = ['test/e2e/carcasa.spec.ts', 'test/e2e/clasic.stare.spec.ts']

o('C01', CV, "  return l === 'ro' ? s.replace('.', ',') : s;", "  return s;", 'e2e',
  'în română, cursorul scrie tot cu punct (ca înainte de felie)')
o('C02', CV, "  return l === 'ro' ? s.replace('.', ',') : s;", "  return s.replace('.', ',');", 'e2e',
  'în engleză, cursorul scrie și el cu virgulă')
# C03, întâi `useLimba() && 'ro'`, forța româna: n-o citea o singură dată (recenzia lui 28.2↑-22). Acum: limba luată din
# `lang`, scris într-un efect după randare, deci cipul rămâne cu limba de dinainte. `limba()` citit la randare nu se poate
# prinde aici: `App` se re-randează la limba nouă și randează cipul din nou (recenzia lui 28.2↑-24; ADR 0254, 28.2↑-26).
o('C03', CV, "  const l = useLimba();",
  "  const l = useSyncExternalStore(() => () => undefined, () => (document.documentElement.lang === 'en' ? 'en' : 'ro') as Limba);",
  'e2e', 'limba luată din `lang`, scris după randare: după trecerea pe engleză, cursorul rămâne cu virgulă până se mișcă mausul')
