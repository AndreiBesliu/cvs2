# Lista de otrăvuri a feliei 3.Ya (scobiturile pinionului de șenilă, ca prinderi; ADR 0345 §1), 08.12.2026, alese de autor:
# motorul (felul nou, perechea lui cu bara, numărarea gurilor, scobiturile pinionului: raza, unghiul, câte, adâncimea) și
# atelierul („Se prinde cu”: numele felului) și engleza.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'
SC = 'const scobituri = Array.from({ length: z }, (_, k) => { const u = 2 * Math.PI * k / z, x = R * Math.cos(u), y = R * Math.sin(u); return prinGaura("scobitura", [x, y, SENILA.disc], [x, y, 0]); }).flat();'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, SC, SC.replace('.flat();', '.flat() ;'), 'prinderi', 'martorul (un spațiu în plus)')
# --- felul nou și perechea lui
o('M01', LG, '"bila", "cupa", "scobitura"] as const;', '"bila", "cupa"] as const;', 'prinderi', 'felul „scobitura” lipsește din listă')
o('M02', LG, '["bila", "cupa"], ["bara", "scobitura"]];', '["bila", "cupa"]];', 'prinderi', 'bara nu se mai prinde în scobitură')
o('M03', LG, 'new Set(["gauraStift", "gauraAx", "gauraBara", "clema", "scobitura"]),', 'new Set(["gauraStift", "gauraAx", "gauraBara", "clema"]),', 'prinderi', 'cele două guri ale unei scobituri, numărate de două ori')
# --- scobiturile pinionului
o('M04', LG, SC, SC.replace('x = R * Math.cos(u), y = R * Math.sin(u)', 'x = (R + 0.4) * Math.cos(u), y = (R + 0.4) * Math.sin(u)'), 'prinderi', 'scobiturile, cu 0,4 mm mai departe de ax')
o('M05', LG, SC, SC.replace('2 * Math.PI * k / z,', '2 * Math.PI * (k + 0.5) / z,'), 'prinderi', 'scobiturile, pe dinți (o jumătate de pas mai încolo)')
o('M06', LG, SC, SC.replace('{ length: z }', '{ length: z - 1 }'), 'prinderi', 'o scobitură lipsește')
o('M07', LG, SC, SC.replace('[x, y, SENILA.disc], [x, y, 0]', '[x, y, SENILA.disc], [x, y, -2]'), 'prinderi', 'scobitura mai adâncă decât discul')
o('M08', LG, SC, SC.replace('[x, y, SENILA.disc], [x, y, 0]', '[x, y, SENILA.disc - 2], [x, y, 0]'), 'prinderi', 'scobitura doar până la jumătatea discului')
# --- atelierul
o('A01', AT, '    scobitura: () => [tr("scobitură"), tr("scobituri"), tr("În scobitură"), tr("În scobituri")],\n', '', 'e2e', 'atelierul nu știe numele felului nou')
o('A02', AT, 'tr("scobitură"), tr("scobituri"), tr("În scobitură"), tr("În scobituri")', 'tr("scobitură"), tr("scobitură"), tr("În scobitură"), tr("În scobitură")', 'e2e', 'pluralul, pierdut')
# --- engleza
o('N01', T, ' "scobituri": "sprocket notches",', ' "scobituri": "",', 'engleza', 'pluralul, fără traducere')

SETURI = {
    'prinderi': ['test/unit/trenulet.prinderi.test.ts', 'test/unit/trenulet.alipire.test.ts'],
    'engleza': ['test/unit/trenulet.engleza.test.ts'],
}
# Proba pinionului (pagina de sine stătătoare) și pasul „Se prinde cu” din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.senila.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'Se prinde cu” la pinion|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
