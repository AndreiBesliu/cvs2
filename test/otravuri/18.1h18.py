# Lista de otrăvuri a feliei 18.1↑h-18 (timpul de lângă traseu nu mai golește tablourile programului, recenzia lui
# 18.1↑h-11…h-16), 14.12.2026, alese de autor: ce transferă cererea `timp` de pe firul principal (blocurile întregi, doar primul
# bloc, numerele lăsate pe loc). Fiecare trebuie prinsă de `timp.firPrincipal.test.ts` (timpul, apoi desenul, clicul, animația
# și al doilea timp pe același program) sau de `cam.bazin.test.ts` (cererea `timp` transferă tablourile împachetării); cea a
# setului „e2e”, de `relief.traseu.spec.ts` (traseul și animația unui relief, în Edge). Plus un martor, care trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


IM = 'src/jobs/impachetare.ts'
BC = 'src/jobs/bazinCam.ts'
FARA = "  return [p.feluri.buffer, p.masti.buffer, p.numere.buffer];"

o('T00', IM, FARA, FARA + ' // martor', 'timp', 'martorul (trebuie să scape)')
o('T01', IM, FARA, "  return transferabileProgram(p);", 'timp',
  'cererea de pe firul principal transferă și blocurile programului (ca înainte de felie)')
o('T02', IM, FARA, "  return [p.feluri.buffer, p.masti.buffer, p.numere.buffer, ...(p.blocuri?.[0] ? [p.blocuri[0].puncte.buffer as ArrayBuffer] : [])];",
  'timp', 'doar punctele primului bloc pleacă transferate')
o('T03', IM, FARA, "  return [p.feluri.buffer, p.masti.buffer];", 'timp', 'numerele împachetării nu mai pleacă transferate (copiate)')
o('T04', BC, "transferabileImpachetare(program), o) as Promise<RezumatJob>;",
  "[...transferabileImpachetare(program), ...(program.blocuri ?? []).flatMap((b) => [b.avansuri.buffer as ArrayBuffer])], o) as Promise<RezumatJob>;",
  'timp', 'avansurile blocurilor pleacă transferate, la cererea `timp`')
o('T05', IM, FARA, "  return transferabileProgram(p);", 'e2e', 'ca T01, în Edge: traseul și animația unui relief')

SETURI = {
    'timp': ['test/unit/timp.firPrincipal.test.ts', 'test/unit/cam.bazin.test.ts'],
}
E2E = ['test/e2e/relief.traseu.spec.ts']
