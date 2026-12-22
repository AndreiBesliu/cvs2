# Lista de otrăvuri a feliei 3.Cg-13 (după recenzia lui 3.Cg-12, ADR 0414: suportul atins de bucata aplecată și bucata
# sprijinită de o vecină care nu ține), 20.12.2026, alese de autor: în motor, partea dată din nou suporturilor (de pe piese,
# fără oprire, oprită pentru toate), cine a dat partea, bucata sprijinită care nu cade (fără felul ei, fără eticheta ei, cu
# alt fel, și când vecina ține); în atelier, atributul, rândul cu cauza, legarea stării, textul de ajutor în ambele limbi,
# traducerea unui rând.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. Rezultatul (20.12): 16 / 16, plus
# martorul, scăpat.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'
FEL = '      for (const i of membriGrup(b)) { out[i]![fel] = true; out[i]!.vecinaCade = true; }'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
# din 3.Cg-15, M00–M04 pe regula nouă (partea cu 1 − f, cine a dat-o), cu același înțeles: suportul primește din nou toată
# partea, sau bucata de pe piese nu dă nimic nimănui
o('M00', LG, 'if (l.g !== null && w[k]! > 0) propuse.push(', 'if (l.g !== null && w[k]! > 0 && l.g === l.g) propuse.push(', 'sprijinite', 'martorul (aceeași condiție, scrisă altfel)')
# --- suportul atins de bucata aplecată
o('M01', LG, '      const rest = 1 - (parteIn(l.de).get(l.la) ?? 0);\n', '      const rest = imparte.get(l.de)?.has(l.la) ? 1 : 1 - (parteIn(l.de).get(l.la) ?? 0);\n', 'sprijinite', 'bucata de pe piese dă din nou o parte suporturilor ei')
o('M02', LG, '      const rest = 1 - (parteIn(l.de).get(l.la) ?? 0);\n', '      const rest = 1;\n', 'sprijinite', 'fără oprirea pentru suporturi: suportul primește partea a doua oară')
o('M03', LG, '      if (rest <= 1e-9) continue;\n', '      if (rest <= 1e-9 || susPe.includes(l.de)) continue;\n', 'sprijinite', 'bucata de pe piese nu mai dă nimic nimănui (oprită pentru toate grupurile)')
o('M04', LG, '      if (d) d.add(l.de); else dela.set(l.la, new Set([l.de]));', '      if (d) d.add(l.la); else dela.set(l.la, new Set([l.la]));', 'sprijinite', 'cine a dat partea: vecina însăși, nu bucata sprijinită')
# --- bucata sprijinită de o vecină care nu ține
o('M05', LG, FEL, '      for (const i of membriGrup(b)) { void fel; void i; }', 'sprijinite', 'bucata sprijinită rămâne „stă” (cum era până la 3.Cg-13)')
o('M06', LG, FEL, '      for (const i of membriGrup(b)) { out[i]![fel] = true; }', 'sprijinite', 'cade, dar fără eticheta ei')
o('M07', LG, FEL, '      for (const i of membriGrup(b)) { out[i]!.vecinaCade = true; void fel; }', 'sprijinite', 'eticheta, fără felul ei (nici „ar cădea”, nici „se răstoarnă”)')
o('M08', LG, FEL, '      for (const i of membriGrup(b)) { out[i]!.rastoarna = true; out[i]!.vecinaCade = true; void fel; }', 'sprijinite', 'de pe piese „se răstoarnă”, nu „ar cădea”')
o('M09', LG, '    for (const n of nuTin) for (const b of dela.get(n) ?? []) {', '    for (const n of laterale.keys()) for (const b of dela.get(n) ?? []) {', 'sprijinite', 'cade și când vecina ține')
o('M10', LG, '{ nuTin.add(g); for (const i of membri)', '{ for (const i of membri)', 'sprijinite', 'vecinele care nu țin, neținute minte')
# --- atelierul
o('A01', AT, ' : st.vecinaCade ? " data-vecina" : "") + trasa;', ' : "") + trasa;', 'e2e', 'fără atributul bucății care cade odată cu vecina')
o('A02', AT, ': st.vecinaCade ? (st.prinsa.length ? tr("Se răstoarnă, cu piesele de care e prinsă: piesa vecină', ': false ? (st.prinsa.length ? tr("Se răstoarnă, cu piesele de care e prinsă: piesa vecină', 'e2e', '„se răstoarnă” cu textul de până acum, fără cauză')
o('A03', AT, ', sprijinita: v.piese[i]!.sprijinita, vecinaCade: v.piese[i]!.vecinaCade, trasa', ', sprijinita: v.piese[i]!.sprijinita, trasa', 'e2e', 'starea din atelier fără eticheta nouă')
o('H01', AT, '; dacă vecina nu ține, cade și piesa sprijinită. Iar o piesă', '. Iar o piesă', 'e2e', 'textul de ajutor, fără propoziția nouă')
o('N01', T, '; if the neighbour cannot hold it, the leaning piece falls as well. And a piece', '. And a piece', 'e2e', 'textul de ajutor în engleză, fără propoziția nouă')
o('N02', T, '"Tips over, with the pieces it is attached to: the neighbouring piece they lean on cannot hold the weight they put on it."', '""', 'engleza', 'rândul „se răstoarnă odată cu vecina”, netradus')

SETURI = {
    'sprijinite': ['test/unit/trenulet.verificare.sprijinite.test.ts', 'test/unit/trenulet.verificare.greutate.test.ts',
                   'test/unit/trenulet.verificare.vecine.test.ts', 'test/unit/trenulet.verificare.aplecare.test.ts'],
    'engleza': ['test/unit/trenulet.engleza.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și textul de ajutor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'greutatea dată vecinelor|placa pe cărămidă e prinsă|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
