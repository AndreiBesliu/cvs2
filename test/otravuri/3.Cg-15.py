# Lista de otrăvuri a feliei 3.Cg-15 (după recenzia lotului 3.Cg-12…3.Cg-14, ADR 0414, decizia 4: partea laterală e
# w·V·(1 − f), cu f partea din greutatea bucății care ajunge chiar în vecină pe lanțul de suporturi), 21.12.2026, alese de
# autor: în motor, partea fără factor, partea oprită pentru tot ce e dedesubt (cum era la 3.Cg-14), pragul, produsul pe drum,
# împărțirile ținute minte (pe un suport, pe mai multe, cu părți întregi), cine a dat partea (căderea odată cu vecina),
# judecățile spuse jurnalului.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
R = '      const rest = 1 - (parteIn(l.de).get(l.la) ?? 0);\n'
UNU = '        if (!judecat.has(locuri[0]!.g)) parti.set(locuri[0]!.g, 1);\n'
MAI = '        if (!judecat.has(l.g)) parti.set(l.g, (parti.get(l.g) ?? 0) + w[k]!);\n'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      if (rest <= 1e-9) continue;\n', '      if (!(rest > 1e-9)) continue;\n', 'sprijinite', 'martorul (aceeași condiție, scrisă altfel)')
# --- partea laterală
o('M01', LG, '{ v: l.v * rest, p: l.p, de: l.de }', '{ v: l.v, p: l.p, de: l.de }', 'sprijinite', 'partea întreagă, oprită doar cu f = 1')
o('M02', LG, R, '      const rest = parteIn(l.de).has(l.la) ? 0 : 1;\n', 'sprijinite', 'nimic pentru tot ce e dedesubt (cum era la 3.Cg-14)')
o('M03', LG, '      if (rest <= 1e-9) continue;\n', '      if (rest <= 0.3) continue;\n', 'sprijinite', 'un prag mare: o parte mică se pierde')
# --- f din lanțul pârghiilor
o('M04', LG, 'm.set(q, (m.get(q) ?? 0) + w * f);', 'm.set(q, (m.get(q) ?? 0) + f);', 'sprijinite', 'pe drum, fără produsul părților')
o('M05', LG, UNU, '', 'sprijinite', 'pe un singur suport, împărțirea neținută minte')
o('M06', LG, MAI, '', 'sprijinite', 'pe mai multe suporturi, împărțirea neținută minte')
o('M07', LG, MAI, '        if (!judecat.has(l.g)) parti.set(l.g, 1);\n', 'sprijinite', 'pe mai multe suporturi, fiecare cu toată greutatea')
# --- cine a dat partea
o('M08', LG, '      if (d) d.add(l.de); else dela.set(l.la, new Set([l.de]));\n', '', 'sprijinite', 'bucata nu mai cade odată cu vecina care nu ține')
# --- judecățile spuse jurnalului
o('J01', LG, '      if (lui.length) jurnal?.({ g, sus: [...lui], lat: [] });\n      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.cade = true;',
  '      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.cade = true;', 'sprijinite', 'jurnalul nu spune judecata cu sarcinile a unui grup de pe piese')
o('J02', LG, '      if (lui.length) jurnal?.({ g, sus: [...lui], lat: [] });\n      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.rastoarna = true;',
  '      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.rastoarna = true;', 'sprijinite', 'jurnalul nu spune judecata cu sarcinile a unui grup de pe masă')

SETURI = {
    'sprijinite': ['test/unit/trenulet.verificare.apasa.test.ts', 'test/unit/trenulet.verificare.sprijinite.test.ts',
                   'test/unit/trenulet.verificare.greutate.test.ts', 'test/unit/trenulet.verificare.vecine.test.ts',
                   'test/unit/trenulet.verificare.aplecare.test.ts'],
}
# Fără probă din browser: atelierul nu se schimbă, iar verdictul vine din același `verificaModel`, probat direct.
E2E = []
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
