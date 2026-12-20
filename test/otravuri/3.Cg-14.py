# Lista de otrăvuri a feliei 3.Cg-14 (după recenzia lui 3.Cg-12 și 3.Cg-13, ADR 0414: suportul indirect al bucății
# aplecate), 20.12.2026, alese de autor: în motor, partea dată din nou suporturilor de mai jos (doar cele directe, doar un
# nivel, în sus în loc de jos, fără cele directe), bucata care a dat partea în jurnal, jurnalul judecății din nou.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
DED = '      while (stiva.length) for (const x of suporturi.get(stiva.pop()!) ?? []) if (!sub.has(x)) { sub.add(x); stiva.push(x); }\n'
DAP = '      daVecinelor(g, masaGrup(membri, lui).V, ies, dedesubt(g));\n'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      return sub;\n    };\n', '      return new Set([...sub]);\n    };\n', 'sprijinite', 'martorul (aceeași mulțime, copiată)')
# --- suporturile de mai jos ale bucății aplecate
o('M01', LG, DAP, '      daVecinelor(g, masaGrup(membri, lui).V, ies, suporturi.get(g));\n', 'sprijinite', 'doar suporturile directe (cum era până la 3.Cg-14)')
o('M02', LG, DED, '      for (const x of suporturi.get(stiva.pop()!) ?? []) sub.add(x);\n', 'sprijinite', 'doar un nivel sub bucată')
o('M03', LG, DED, DED.replace('suporturi.get(stiva.pop()!)', 'peste.get(stiva.pop()!)'), 'sprijinite', 'în sus, nu în jos: suporturile primesc din nou partea')
o('M04', LG, '      return sub;\n    };\n', '      return new Set([...sub].filter(x => !suporturi.get(g)?.has(x)));\n    };\n', 'sprijinite', 'fără suporturile directe (cum era până la 3.Cg-13)')
o('M05', LG, DED, DED.replace('if (!sub.has(x)) { sub.add(x); stiva.push(x); }', 'if (!sub.has(x) && suporturi.has(x)) { sub.add(x); stiva.push(x); }'), 'sprijinite', 'fără grupurile de pe masă (capătul de jos al stivei)')
# --- jurnalul probelor
o('J01', LG, 'p: [l.p[0], l.p[1], sp.C![2]], de: g }', 'p: [l.p[0], l.p[1], sp.C![2]], de: l.g }', 'sprijinite', 'jurnalul: bucata care a dat partea e vecina însăși')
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
