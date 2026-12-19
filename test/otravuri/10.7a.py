# Lista de otrăvuri a feliei 10.7↑a (booleanul pe oricâte forme; ADR 0186), 16.12.2026, alese de autor: unirea (atingerea,
# formele din găuri, găurile vechi și noi, componentele de o singură formă), scăderea (golurile unite, găurile neatinse,
# formele care n-o ating pe prima), intersecția, motivele și ce se șterge, plafonul, interfața. La prima rulare au scăpat U01,
# U05, S04 și M02, prinse de probele noi (cercul din gaură ales ultimul, pătratul atârnat în gaura nouă, cercul din gaura
# piesei, plafonul); I01 (intersecția uita găurile de până atunci) era pe cod mort: intersecția a două contururi simple n-are
# găuri, deci codul a plecat, cu otrava.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


B = 'src/model/boolean.ts'
E = 'src/app/Editare.tsx'

o('U01', B, "      (!inGaura && seAting(k.exterior, c) ? atinse : neatinse).push(k);", "      (seAting(k.exterior, c) ? atinse : neatinse).push(k);", 'bool', 'o formă din gaura ramei se lipește de ramă')
o('U02', B, "        ...k.gauri.flatMap((h) => golMinus(h, noua.exterior)),", "        ...k.gauri,", 'bool', 'găurile vechi nu pierd ce acoperă noua parte')
o('U03', B, "        ...u.regiuni[0]!.gauri,\n      ];", "      ];", 'bool', 'găurile noi ale unirii (rama) se pierd')
o('U04', B, "      const comp = uneste(contururi).filter((k) => k.forme.length > 1);", "      const comp = uneste(contururi);", 'bool', 'formele neatinse se șterg și se refac')
o('U05', B, "      const gauri = [\n        ...noua.gauri.flatMap((h) => golMinus(h, k.exterior)),", "      const gauri = [\n        ...noua.gauri,", 'bool', 'găurile componentei noi nu pierd ce acoperă cea veche')
o('S01', B, "      if (!seAting(m, h)) { ramase.push(h); continue; }", "      ramase.push(h); continue;", 'bool', 'golurile suprapuse nu se unesc')
o('S02', B, "  for (const h of rest) {\n    const gazda", "  for (const h of rest.slice(1)) {\n    const gazda", 'bool', 'o gaură neatinsă se pierde')
o('S03', B, "      sterse = [ids[0]!, ...ids.slice(1).filter((_, k) => r.atinse[k])];", "      sterse = ids;", 'bool', 'formele care n-o ating pe prima se șterg')
o('S04', B, "  if (!seAting(r.exterior, c) || r.gauri.some((h) => cuprins(c, h))) return { bucati: [r], atins: false };", "  if (!seAting(r.exterior, c)) return { bucati: [r], atins: false };", 'bool', 'o formă din gaura piesei se socotește atinsă')
o('S05', B, "      if (!r.atinse.some(Boolean)) return 'disjuncte';", "", 'bool', 'scăderea fără nicio atingere nu se refuză')
o('I02', B, "  for (const c of contururi.slice(1)) {\n    bucati = bucati.flatMap", "  for (const c of contururi.slice(1, 2)) {\n    bucati = bucati.flatMap", 'bool', 'intersecția doar cu a doua formă')
o('M01', B, "  if (ids.length < 2) return 'doua';", "  if (ids.length !== 2) return 'doua';", 'bool', 'doar două forme, ca înainte')
o('M02', B, "  if (ids.length > FORME_BOOLEAN_MAXIM) return 'multe';", "", 'bool', 'plafonul formelor lipsește')
o('E01', E, "        const douaAlese = selectie.length >= 2 && !p.doarCitire;", "        const douaAlese = selectie.length === 2 && !p.doarCitire;", 'e2e', 'butoanele, active doar cu exact două forme')

SETURI = {
    'bool': ['test/unit/boolean.multe.test.ts', 'test/unit/boolean.test.ts', 'test/unit/boolean.oracol.test.ts'],
}
E2E = ['test/e2e/boolean.spec.ts']
