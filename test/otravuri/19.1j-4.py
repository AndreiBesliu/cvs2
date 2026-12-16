# Lista de otrăvuri a feliei 19.1↑j-4 (măsura de dinainte, ținută cât se socotește cea nouă; ADR 0325 §7), 15.12.2026, alese de
# autor: valorile ținute, rândul „se calculează”, starea „ocupat”, ținerea ultimei măsuri și estomparea. Prinse, în aplicația
# construită, de `relief.masura.spec.ts` (proba cu mesajele workerelor întârziate anume). Plus un martor. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/app/MasuraReliefPanou.tsx'
S = 'src/app/stil.css'

o('Q00', P, "  // înălțimea, deci ce stă sub el (lista straturilor, cu ochii lor) nu se mută sub cursor.",
  "  // înălțimea, deci ce stă sub el (lista straturilor, cu ochii lor) nu se mută  sub cursor.", 'e2e',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('Q01', P, "  const vechi = !proaspata && r === undefined ? ultima.current ?? undefined : undefined;",
  "  const vechi: MasuraRelief | undefined = undefined;", 'e2e', 'măsura de dinainte nu se ține (blocul se strânge, ochiul sare)')
o('Q02', P, "{r === undefined && !vechi && <p", "{r === undefined && <p", 'e2e',
  '„se calculează” și peste valorile ținute (blocul crește, ochiul sare)')
o('Q03', P, "<dl aria-busy={vechi ? true : undefined}", "<dl aria-busy={undefined}", 'e2e', 'valorile ținute, nespuse „ocupate”')
o('Q04', P, "  if (proaspata) ultima.current = proaspata;", "  if (proaspata && !ultima.current) ultima.current = proaspata;", 'e2e',
  'se ține prima măsură, nu ultima')
o('Q05', P, "data-vechi={vechi ? '' : undefined}", "data-vechi=\"\"", 'e2e', 'blocul estompat și după ce sosește măsura nouă')
o('Q06', S, ".prop-relief-masura dl[data-vechi] {\n  opacity: 0.55;", ".prop-relief-masura dl[data-vechi] {\n  opacity: 1;", 'e2e',
  'valorile ținute, neestompate')


# ---- Seturile ----
SETURI = {
    'e2e': [],
}
E2E = ['test/e2e/relief.masura.spec.ts']
