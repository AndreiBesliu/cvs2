# Lista de otrăvuri a feliei 3.Cg-16 (ADR 0415: ce cade se scoate, iar restul se judecă din nou, cu aceeași masă, până nu mai
# cade nimic), 21.12.2026, alese de autor: în motor, rundele (scoase, fără bucla celor rămase fără sprijin, fără aceeași
# masă), felul și cauza unei piese trase (felul, semnele cauzei, `odataCu` din judecata din nou, cele de care se ținea, cele
# pe care stătea, sarcinile cu cauza lor, filtrul celor căzute), ce stătea; în atelier, rândul „odată cu”.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
SARCINA = '          else if (kDe.has(j) && noi.has(j) && !R[kDe.get(j)!]!.trasa && p.staPe.some(x => radacina(x) === g)) legate.add(j);\n'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('T00', LG, '    if (cazute.size && piese.some((_, i) => statea(i))) {\n', '    if (cazute.size > 0 && piese.some((_, i) => statea(i))) {\n',
  'trasa', 'martorul (aceeași condiție, scrisă altfel)')
# --- rundele
o('T01', LG, '    if (cazute.size && piese.some((_, i) => statea(i))) {\n', '    if (false && cazute.size && piese.some((_, i) => statea(i))) {\n',
  'trasa', 'fără runde: nimic nu cade după altele (cum era la 3.Cg-15)')
o('T02', LG, '        if (!plutesc.length) break;\n', '        break;\n', 'trasa', 'fără bucla celor rămase fără sprijin: ele dau încă contacte')
o('T03', LG, 'R = verificaModel(ramase.map(i => piese[i]!), memo, memoPe, memoSprijin, memoMasa, undefined, masa).piese;',
  'R = verificaModel(ramase.map(i => piese[i]!), memo, memoPe, memoSprijin, memoMasa, undefined, undefined).piese;',
  'trasa', 'judecata din nou cu altă masă (cea mai de jos dintre piesele rămase)')
o('T04', LG, '        const plutesc = ramase.filter((i, k) => statea(i) && R[k]!.pluteste);\n',
  '        const plutesc = ramase.filter((i, k) => false && statea(i) && R[k]!.pluteste);\n',
  'trasa', 'cele rămase fără sprijin nu se scot și nu sunt spuse')
o('T05', LG, '    const statea = (i: number) => !!cutii[i] && !out[i]!.cade && !out[i]!.rastoarna && !out[i]!.pluteste;\n',
  '    const statea = (i: number) => !!cutii[i] && !out[i]!.cade && !out[i]!.rastoarna;\n',
  'trasa', 'o piesă care plutea e socotită că stătea (și ajunge „trasă”)')
# --- felul și cauza
o('T06', LG, '        o[q.rastoarna ? "rastoarna" : "cade"] = true;\n', '        o.cade = true;\n', 'trasa', 'felul mereu „cade”')
o('T07', LG, '        o.greutate = q.greutate; o.sprijinita = q.sprijinita; o.vecinaCade = q.vecinaCade;\n', '',
  'trasa', 'semnele cauzei din judecata din nou se pierd')
o('T08', LG, '        if (q.trasa) { o.odataCu = q.odataCu.map(j => ramase[j]!); continue; }\n',
  '        if (q.trasa) { o.odataCu = q.odataCu; continue; }\n', 'trasa', '`odataCu` din judecata din nou, cu indicii ei (nu ai scenei)')
o('T09', LG, '        if (q.trasa) { o.odataCu = q.odataCu.map(j => ramase[j]!); continue; }\n', '',
  'trasa', 'o piesă trasă în judecata din nou își caută cauza ca prima')
o('T10', LG, '          if (radacina(j) === g) p.staPe.forEach(x => legate.add(x));\n', '',
  'trasa', 'nu cade odată cu piesele pe care stătea')
o('T11', LG, SARCINA, '', 'trasa', 'nu cade odată cu contragreutatea căzută de pe ea')
o('T12', LG, SARCINA, SARCINA.replace(' && !R[kDe.get(j)!]!.trasa', ''), 'trasa', 'și sarcinile rămase fără sprijin din cauza ei îi sunt cauză')
o('T13', LG, '        o.odataCu = [...legate].filter(j => radacina(j) !== g && (scos.has(j) || noi.has(j))).sort((a, b) => a - b);\n',
  '        o.odataCu = [...legate].filter(j => radacina(j) !== g).sort((a, b) => a - b);\n', 'trasa', 'și piesele care stau îi sunt cauză')
# --- cele de care se ținea
o('T14', LG, '      tine(g, ies);\n', '', 'trasa', 'pe piese: vecinele de care s-a sprijinit nu sunt ținute minte')
o('T15', LG, '      tine(g, ies, peJ);\n', '      tine(g, ies);\n', 'trasa', 'pe masă: piesele cu care stă nu sunt ținute minte')
o('T16', LG, '      for (const j of ies.vec?.keys() ?? []) a.add(j);\n', '', 'trasa', 'vecinele de care s-a aplecat nu sunt ținute minte')
# --- atelierul (rândul „odată cu”)
o('A01', AT, '      const trasa = st.trasa ? " data-trasa" : "", odata = st.trasa && !st.greutate && !st.sprijinita && !st.vecinaCade && st.odataCu.length > 0;\n',
  '      const trasa = st.trasa ? " data-trasa" : "", odata = false;\n', 'e2e', 'rândul nu spune cu care cade')
o('A02', AT, '      const trasa = st.trasa ? " data-trasa" : "", odata = st.trasa && !st.greutate && !st.sprijinita && !st.vecinaCade && st.odataCu.length > 0;\n',
  '      const trasa = "", odata = st.trasa && !st.greutate && !st.sprijinita && !st.vecinaCade && st.odataCu.length > 0;\n',
  'e2e', 'rândul nu e marcat „trasă”')

SETURI = {
    'trasa': ['test/unit/trenulet.verificare.trasa.test.ts', 'test/unit/trenulet.verificare.trasa.proprietate.test.ts'],
}
E2E = ['test/e2e/trenulet.verificare.spec.ts']
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
