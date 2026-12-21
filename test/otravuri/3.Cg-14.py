# Lista de otrăvuri a feliei 3.Cg-14 (după recenzia lui 3.Cg-12 și 3.Cg-13, ADR 0414: suportul indirect al bucății
# aplecate), 20.12.2026, alese de autor: în motor, partea dată din nou suporturilor de mai jos (doar cele directe, doar un
# nivel, în sus în loc de jos, fără cele directe), bucata care a dat partea în jurnal, jurnalul judecății din nou.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
# Din 3.Cg-15, mulțimea `dedesubt` a plecat: partea laterală e w·V·(1 − f), cu f din lanțul pârghiilor (`parteIn`). Ancorele
# sunt mutate pe codul nou, cu același înțeles: suporturile de mai jos, primite din nou cu toată partea sau cu prea puțin.
R = '      const rest = 1 - (parteIn(l.de).get(l.la) ?? 0);\n'
DUS = '        for (const [q, f] of parteIn(s)) m.set(q, (m.get(q) ?? 0) + w * f);\n'
SET = '        m.set(s, (m.get(s) ?? 0) + w);\n'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      return m;\n    };\n    // partile propuse', '      return new Map(m);\n    };\n    // partile propuse', 'sprijinite', 'martorul (aceeași hartă, copiată)')
# --- suporturile de mai jos ale bucății aplecate
o('M01', LG, R, '      const rest = imparte.get(l.de)?.has(l.la) ? 0 : 1;\n', 'sprijinite', 'doar suporturile directe nu primesc (cum era până la 3.Cg-14)')
o('M02', LG, DUS, '', 'sprijinite', 'doar un nivel sub bucată')
o('M03', LG, R, '      const rest = 1 - (parteIn(l.la).get(l.de) ?? 0);\n', 'sprijinite', 'în sus, nu în jos: suporturile primesc din nou partea')
o('M04', LG, SET, '', 'sprijinite', 'fără suporturile directe (cum era până la 3.Cg-13)')
o('M05', LG, SET, '        if (imparte.has(s)) m.set(s, (m.get(s) ?? 0) + w);\n', 'sprijinite', 'fără grupurile de pe masă (capătul de jos al stivei)')
# --- jurnalul probelor
o('J01', LG, '{ v: l.v * rest, p: l.p, de: l.de }', '{ v: l.v * rest, p: l.p, de: l.la }', 'sprijinite', 'jurnalul: bucata care a dat partea e vecina însăși')
o('J02', LG, '      jurnal?.({ g, sus: j.sus, lat: lat.map(s => ({ v: s.v, de: s.de! })) });\n', '', 'sprijinite', 'jurnalul nu spune judecata din nou, cu părțile laterale')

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
