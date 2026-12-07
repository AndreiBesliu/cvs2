# Lista de otrăvuri a feliei 3.Cy (manivela cutiei de angrenaje în construcțiile gata ale atelierului Easy 3Draw; ADR
# 0284, partea E, ce n-a intrat la 3.Ci), 07.12.2026, alese de autor: motorul (`constructieGata('angrenaje')`: implicitul,
# avertismentul, axul de intrare mai lung, bucșele, grinda, știftul-mâner, mânerul în sus, brațul ales după masă, cota;
# fără manivelă, cutia de dinainte) și atelierul (câmpul „Manivela”, ce iese pe hârtie) și engleza.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      const cuManivela = d.manivela !== "nu";', '      const cuManivela =  d.manivela !== "nu";', 'manivela', 'martorul (un spațiu în plus)')
# --- motorul: implicitul, „nu”, avertismentul
o('M01', LG, '      const cuManivela = d.manivela !== "nu";', '      const cuManivela = d.manivela === "da";', 'manivela', 'implicit, fără manivelă')
o('M02', LG, '      const cuManivela = d.manivela !== "nu";', '      const cuManivela = d.manivela !== "fara";', 'manivela', '„nu” lasă manivela (cutia de dinainte nu mai iese)')
o('M03', LG, '      if (d.manivela !== undefined && d.manivela !== "da" && d.manivela !== "nu") avert.push(tr("Manivela se alege „da” sau „nu”: i-am pus-o."));\n', '', 'manivela', 'o valoare necunoscută nu mai e spusă')
# --- motorul: axul de intrare, bucșele, roțile
o('M04', LG, '{ tip: "ax", lung: lat + 2 + (iese[t]! > s ? 1 : 0) }', '{ tip: "ax", lung: lat + 2 }', 'manivela', 'axul de intrare, cu un știft prea scurt')
o('M05', LG, '(cuManivela && t === 0 ? 2 * s : s)', '(cuManivela && t === 0 ? s : s)', 'manivela', 'axul de intrare iese doar cu 8 în față')
o('M06', LG, 'alunec: (capat ? s : iese[t]!) - (s / 2 - 0.2) - j0 });', 'alunec: (capat ? s : s) - (s / 2 - 0.2) - j0 });', 'manivela', 'bucșa de la perete, mutată spre grindă')
o('M07', LG, 'alunec: iese[t + k]! + adanc + 0.3 + t * (gros + 0.5) })));', 'alunec: s + adanc + 0.3 + t * (gros + 0.5) })));', 'manivela', 'roata axului de intrare, mutată cu 8 mm spre afară')
# --- motorul: grinda, bucșa din afară, mânerul
o('M08', LG, 'alunec: 2 * s - (2 * j0 + ext + g) });', 'alunec: 2 * s - (j0 + ext + g) });', 'manivela', 'grinda lipită de bucșa din afară')
o('M09', LG, 'alunec: 2 * s - (3 * j0 + 2 * ext + g) });', 'alunec: 2 * s - (3 * j0 + 2 * ext) });', 'manivela', 'bucșa din afară, în grindă')
o('M10', LG, '[k, 0, k ? "r" : "x"]', '[k, 0, "r"]', 'manivela', 'grinda nu mai învârte axul (prima gaură rotundă)')
o('M11', LG, '{ de: gr, a: 2 * (n - 1) + 1, b: 1 });', '{ de: gr, a: 2 * (n - 1), b: 1 });', 'manivela', 'știftul intră dinspre perete')
o('M12', LG, '{ de: gr, a: 2 * (n - 1) + 1, b: 1 });', '{ de: gr, a: 2 * (n - 1) + 1, b: 0 });', 'manivela', 'mânerul întors: partea lungă în grindă')
o('M13', LG, '        pg.unghi = ((pg.unghi + u * 180 / Math.PI) % 360 + 360) % 360;\n', '', 'manivela', 'mânerul nu mai e întors în sus')
o('M14', LG, '(pg.unghi + u * 180 / Math.PI)', '(pg.unghi - u * 180 / Math.PI)', 'manivela', 'grinda rotită în sens greșit')
# --- motorul: brațul, după masă, și cota lui
o('M15', LG, 'const n = zAx - 2 * s - P.grinda_lat / 2 >= 1 ? 3 : 2', 'const n = 2', 'manivela', 'brațul, mereu de 8')
o('M16', LG, 'const n = zAx - 2 * s - P.grinda_lat / 2 >= 1 ? 3 : 2', 'const n = zAx - 2 * s - P.grinda_lat / 2 >= -1 ? 3 : 2', 'manivela', 'brațul de 16 și la cutiile joase: rotit, atinge masa')
o('M17', LG, 'zAx = P.placa + H * cate + h;', 'zAx = P.placa + H * (cate + 1) + h;', 'manivela', 'axul socotit o cărămidă mai sus')
o('M18', LG, '        cote.manivela = s * (n - 1);', '        cote.manivela = s * n;', 'manivela', 'cota brațului, greșită')
# --- atelierul
o('A01', AT, 'angrenaje: { raport: "1:3", manivela: "da" },', 'angrenaje: { raport: "1:3", manivela: "nu" },', 'e2e', 'în panou, implicit fără manivelă')
o('A02', AT, '      ["manivela", "Manivela", [["da", "Cu manivelă"], ["nu", "Fără"]]]],', '      ],', 'e2e', 'câmpul manivelei lipsește')
o('A03', AT, '        + (c.manivela ? " " + tr`Manivela, pe axul de intrare, are brațul de ${c.manivela} mm.` : "")', '        + ""', 'e2e', 'ce iese pe hârtie nu spune manivela')
o('A04', AT, 'are brațul de ${c.manivela} mm.', 'are brațul de ${c.raport} mm.', 'e2e', 'brațul, scris greșit')
# --- engleza
o('N01', T, ' "Cu manivelă": "With a crank",', ' "Cu manivelă": "",', 'engleza', 'alegerea, fără traducere')
o('N02', T, '"The crank, on the input axle, has an arm of {0} mm."', '"The crank has an arm of {0} mm."', 'e2e', 'fraza manivelei, alta în engleză')

SETURI = {
    'manivela': ['test/unit/trenulet.sabloane.manivela.test.ts', 'test/unit/trenulet.sabloane.test.ts'],
    'engleza': ['test/unit/trenulet.engleza.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloane.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'cutia de angrenaje, brațul|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
