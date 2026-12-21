# Lista de otrăvuri a feliei 3.Cg-5 (greutatea pieselor de deasupra în verificarea din „Modelul”, ADR 0348), 14.12.2026,
# alese de autor: sarcina nedată mai jos, o sarcină care cade dar apasă, semnul greutății, împărțirea (părți egale, toată
# pe fiecare suport, fără scoaterea părților negative, dreapta, același loc, mijlocul contactului), ordinea de sus în jos,
# sarcinile uitate pe masă și la înclinare, volumul sarcinii, înălțimea ei, cercul; în atelier, atributul, rândurile cu
# cauza, legarea stării, textul de ajutor în ambele limbi, traducerea unui rând.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
# din 3.Cg-15, M00 și M01 pe rândurile împărțirii, scrise acum cu partea ținută minte (`parti`)
o('M00', LG, '      const grupuri = new Set(locuri.map(l => l.g)), parti', '      const grupuri = new Set(locuri.map((l) => l.g)), parti', 'greutate', 'martorul (paranteze în plus)')
# --- motorul: sarcinile
o('M01', LG, "        sarcinaPe(locuri[0]!.g, { v: V, p: C });\n        if (!judecat.has(locuri[0]!.g))",
  "        if (!judecat.has(locuri[0]!.g))", 'greutate', 'pe un singur suport, sarcina nu se dă mai jos')
o('M02', LG, """      if (inafaraInvelitoare(puncte, c[0], c[1]) > PE_MASA) { for (const i of membri) out[i]!.cade = true; continue; }
      const cu = lui.length ? centruGrup(membri, lui)! : c;
      if (inafaraInvelitoare(puncte, cu[0], cu[1]) > PE_MASA)""", """      if (inafaraInvelitoare(puncte, c[0], c[1]) > PE_MASA) for (const i of membri) out[i]!.cade = true;
      const cu = lui.length ? centruGrup(membri, lui)! : c;
      if (lui.length && inafaraInvelitoare(puncte, cu[0], cu[1]) > PE_MASA)""", 'greutate', 'o sarcină care cade apasă totuși pe ce o ține')
o('M03', LG, '{ for (const i of membri) { out[i]!.cade = true; out[i]!.greutate = true; } continue; }', '{ for (const i of membri) out[i]!.cade = true; continue; }', 'greutate', '„ar cădea” fără semnul greutății')
o('M04', LG, '      const w = imparteSarcina([C[0], C[1]], locuri.map(l => l.p));', '      const w = locuri.map(() => 1 / locuri.length);', 'greutate', 'părți egale (alternativa c)')
o('M05', LG, 'sarcinaPe(l.g, { v: V * w[k]!, p: [l.p[0], l.p[1], C[2]] });', 'sarcinaPe(l.g, { v: V, p: [l.p[0], l.p[1], C[2]] });', 'greutate', 'toată greutatea pe fiecare loc (alternativa b)')
o('M06', LG, "      if (rau < 0) { act.forEach((k, i) => (w[k] = Math.max(0, sol[i]!))); break; }", "      if (true) { act.forEach((k, i) => (w[k] = Math.max(0, sol[i]!))); break; }", 'greutate', 'părțile negative nu scot locul: doar se taie la 0')
o('M07', LG, '    if (det <= 1e-12 * urma * urma) {', '    if (false) {', 'greutate', 'locurile pe o dreaptă, prin Cramer (matricea singulară)')
o('M08', LG, '    if (urma < 1e-18) return P.map(() => 1 / k);', '    if (urma < 1e-18) return P.map((_, i) => (i ? 0 : 1));', 'greutate', 'același loc de mai multe ori: totul pe primul')
o('M09', LG, "      return Math.abs(A) > 1e-9 ? [X / (3 * A), Y / (3 * A)] :", "      return false ? [X / (3 * A), Y / (3 * A)] :", 'greutate', 'mijlocul contactului, media vârfurilor învelitorii, nu centrul ariei')
o('M10', LG, "      const g = gata[0] ?? susPe.filter(x => !judecat.has(x)).sort((a, b) => (jos.get(b) ?? 0) - (jos.get(a) ?? 0))[0]!;", "      const g = susPe.filter(x => !judecat.has(x))[0]!;", 'greutate', 'în ordinea listei, nu de sus în jos')
o('M11', LG, "      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.rastoarna = true; out[i]!.greutate = true; } continue; }", '', 'greutate', 'pe masă, sarcinile uitate')
o('M12', LG, '      const m = masaGrup(membri, sarcini), V = m.V;', '      const m = masaGrup(membri), V = m.V;', 'greutate', 'la înclinare, fără sarcini')
o('M13', LG, '      for (const s of sarcini) { V += s.v; C = [C[0] + s.v * s.p[0], C[1] + s.v * s.p[1], C[2] + s.v * s.p[2]]; }', '      for (const s of sarcini) { C = [C[0] + s.v * s.p[0], C[1] + s.v * s.p[1], C[2] + s.v * s.p[2]]; }', 'greutate', 'volumul sarcinii lăsat afară din împărțire')
o('M14', LG, "sarcinaPe(l.g, { v: V * w[k]!, p: [l.p[0], l.p[1], C[2]] });", "sarcinaPe(l.g, { v: V * w[k]!, p: [l.p[0], l.p[1], 0] });", 'greutate', 'sarcina împărțită, la înălțimea 0')
# M15 (la un cerc, sarcina dată și unui grup deja judecat) era echivalentă: un grup de sus, odată judecat, nu-și mai citește
# sarcinile; paza (`!judecat.has(…)`) a fost scoasă din motor, cu otrava
# --- atelierul
o('A01', AT, 'data-stare="cade"${deCe}', 'data-stare="cade"${st.sprijinita ? " data-sprijinita" : ""}', 'e2e', 'fără atributul greutății pe „ar cădea”')
o('A02', AT, '${st.greutate\n        ? (st.prinsa.length ? tr("Ar cădea, cu piesele de care e prinsă, sub', '${false\n        ? (st.prinsa.length ? tr("Ar cădea, cu piesele de care e prinsă, sub', 'e2e', '„ar cădea” cu textul de până acum, fără cauză')
o('A03', AT, 'data-stare="rastoarna"${deCe}>${st.greutate', 'data-stare="rastoarna"${deCe}>${false', 'e2e', '„se răstoarnă” cu textul de până acum, fără cauză')
o('A04', AT, ', rastoarna: v.piese[i]!.rastoarna, greutate: v.piese[i]!.greutate, sprijinita', ', rastoarna: v.piese[i]!.rastoarna, sprijinita', 'e2e', 'starea din atelier fără greutate')
o('H01', AT, ' Piesele de deasupra apasă: una care ar sta singură poate cădea sau se poate răsturna sub greutatea lor.', '', 'e2e', 'textul de ajutor, fără propoziția greutății')
o('N01', T, ' The pieces on top press down: one that would stand on its own can fall or tip over under their weight.', '', 'e2e', 'textul de ajutor în engleză, fără propoziția greutății')
o('N02', T, '"Would fall off {0} under the weight of the pieces on top: the centre of gravity, with them, is outside what it rests on."', '""', 'engleza', 'rândul „ar cădea sub greutate”, netradus')

SETURI = {
    'greutate': ['test/unit/trenulet.verificare.greutate.test.ts', 'test/unit/trenulet.verificare.cade.test.ts', 'test/unit/trenulet.verificare.rastoarna.test.ts'],
    'engleza': ['test/unit/trenulet.engleza.test.ts'],
}
# Probele din panou (pagina de sine stătătoare) și textul de ajutor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'greutatea de deasupra|placa pe cărămidă e prinsă|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
