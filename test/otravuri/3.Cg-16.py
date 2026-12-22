# Lista de otrăvuri a feliei 3.Cg-16 (ADR 0415: ce cade se scoate, iar restul se judecă din nou, cu aceeași masă, până nu mai
# cade nimic), 21.12.2026, alese de autor: în motor, rundele (scoase, fără bucla celor rămase fără sprijin, fără aceeași
# masă), felul și cauza unei piese trase (felul, semnele cauzei, cauza doar de la judecata din nou, cele de care se ținea, cele
# pe care stătea, nicio sarcină drept cauză, filtrul celor căzute), ce stătea; în atelier, rândul „odată cu”.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
STAPE = '        for (const j of membriGrup(g)) out[j]!.staPe.forEach(x => legate.add(x));\n'
FILTRU = '        o.odataCu = [...legate].filter(j => radacina(j) !== g && (scos.has(j) || noi.has(j))).sort((a, b) => a - b);\n'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('T00', LG, '    if (!runda && cazute.size && piese.some((_, i) => statea(i))) {\n', '    if (!runda && cazute.size > 0 && piese.some((_, i) => statea(i))) {\n',
  'trasa', 'martorul (aceeași condiție, scrisă altfel)')
# --- rundele
o('T01', LG, '    if (!runda && cazute.size && piese.some((_, i) => statea(i))) {\n', '    if (false && cazute.size && piese.some((_, i) => statea(i))) {\n',
  'trasa', 'fără runde: nimic nu cade după altele (cum era la 3.Cg-15)')
# din 3.Cg-18 (rundele o dată pe rundă): cele rămase fără sprijin se scot odată cu cele care cad, deci acestea sunt judecate
# cu ele încă în scenă. Scapă, practic echivalentă: o piesă care plutește nu apasă și nu e judecată, deci cu ea în scenă cad
# cel mult aceleași piese, cu aceleași semne, iar cele pe care le ține ea cad la runda următoare
o('T02', LG, '        const runda = plutesc.length ? plutesc : ramase.filter((i, k) => statea(i) && (R[k]!.cade || R[k]!.rastoarna));\n',
  '        const runda = [...plutesc, ...ramase.filter((i, k) => statea(i) && (R[k]!.cade || R[k]!.rastoarna))];\n',
  'trasa', 'fără bucla celor rămase fără sprijin: ele dau încă contacte')
o('T03', LG, 'R = verificaModel(ramase.map(i => piese[i]!), memo, memoPe, memoSprijin, memoMasa, undefined, masa, aplecari).piese;',
  'R = verificaModel(ramase.map(i => piese[i]!), memo, memoPe, memoSprijin, memoMasa, undefined, undefined, aplecari).piese;',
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
# T08 (o piesă trasă și la judecata din nou cade doar odată cu cele de acolo) a fost scoasă la 3.Cg-18: judecata din nou nu
# mai are runde, deci acolo nicio piesă nu iese trasă, iar ramura otrăvită nu mai rulează niciodată (ar scăpa mereu)
o('T09', LG, STAPE, '', 'trasa', 'nu cade odată cu piesele pe care stătea')
o('T10', LG, STAPE, STAPE + '        out.forEach((p, j) => { if (radacina(j) !== g && p.staPe.some(x => radacina(x) === g)) legate.add(j); });\n',
  'trasa', 'și piesele care stăteau pe ea îi sunt cauză (o sarcină nu ține o piesă)')
o('T11', LG, FILTRU, FILTRU.replace(' && (scos.has(j) || noi.has(j))', ''), 'trasa', 'și piesele care stau îi sunt cauză')
o('T12', LG, FILTRU, FILTRU.replace('(scos.has(j) || noi.has(j))', 'scos.has(j)'), 'trasa', 'nu cade odată cu cele căzute abia la judecata din nou')
# --- cele de care se ținea
o('T13', LG, '      tine(g, [singur, ies]);\n', '', 'trasa', 'pe piese: vecinele de care s-a sprijinit nu sunt ținute minte')
o('T14', LG, '      tine(g, [singur, ies], peJ);\n', '      tine(g, [singur, ies]);\n', 'trasa', 'pe masă: piesele cu care stă nu sunt ținute minte')
o('T15', LG, '      for (const ies of judecati) for (const j of ies.vec?.keys() ?? []) a.add(j);\n', '', 'trasa', 'vecinele de care s-a aplecat nu sunt ținute minte')
# --- atelierul (rândul „odată cu”)
o('A01', AT, '      const trasa = st.trasa ? " data-trasa" : "", odata = st.trasa && !st.greutate && !st.sprijinita && !st.vecinaCade && st.odataCu.length > 0;\n',
  '      const trasa = st.trasa ? " data-trasa" : "", odata = false;\n', 'e2e', 'rândul nu spune cu care cade')
o('A02', AT, '      const trasa = st.trasa ? " data-trasa" : "", odata = st.trasa && !st.greutate && !st.sprijinita && !st.vecinaCade && st.odataCu.length > 0;\n',
  '      const trasa = "", odata = st.trasa && !st.greutate && !st.sprijinita && !st.vecinaCade && st.odataCu.length > 0;\n',
  'e2e', 'rândul nu e marcat „trasă”')

SETURI = {
    'trasa': ['test/unit/trenulet.verificare.trasa.test.ts', 'test/unit/trenulet.verificare.trasa.proprietate.test.ts'],
}
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts']
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
