# Lista de otrăvuri a feliei 3.Cy-2 (brațul manivelei cutiei de angrenaje ține seama și de axul vecin care iese în față;
# recenzia 47943573318 a lui 3.Cy: la 1 : 15, brațul de 16 mm lovea, rotit, capătul axului al doilea), 08.12.2026, alese de
# autor: alegerea brațului (`incape`: masa și axul vecin, cu raza colțului crucii), cel mai apropiat ax vecin, și proba
# din panou (1 : 15, cu brațul de 8).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '        const n = incape(3) ? 3 : 2, ax = axe[0]!;', '        const n = incape(3) ? 3 :  2, ax = axe[0]!;', 'manivela', 'martorul (un spațiu în plus)')
# --- axul vecin în alegerea brațului
o('M01', LG, 'return zAx - r >= 1 && vecin - rAx - r >= 1; };', 'return zAx - r >= 1; };', 'manivela', 'brațul, ales doar după masă (greșeala din 3.Cy: la 1 : 15, de 16)')
o('M02', LG, 'vecin - rAx - r >= 1; };', 'vecin - rAx - r >= -7; };', 'manivela', 'marja față de axul vecin, negativă: la 1 : 15, grinda trece prin el')
o('M03', LG, 'vecin = s * Math.min(...gauri.slice(1).map(k => k - gauri[0]!));', 'vecin = s * Math.max(...gauri.slice(1).map(k => k - gauri[0]!));', 'manivela', 'axul vecin socotit cel mai depărtat, nu cel mai apropiat')
o('M04', LG, 'vecin = s * Math.min(...gauri.slice(1).map(k => k - gauri[0]!));', 'vecin = s * Math.min(...gauri.slice(2).map(k => k - gauri[0]!));', 'manivela', 'primul ax vecin uitat (doar cel de după el)')
o('M05', LG, 'const rAx = Math.hypot(P.ax_d / 2, P.ax_lat / 2), vecin', 'const rAx = -Math.hypot(P.ax_d / 2, P.ax_lat / 2) - 8, vecin', 'manivela', 'raza axului vecin, cu semnul greșit')
o('M06', LG, '        const n = incape(3) ? 3 : 2, ax = axe[0]!;', '        const n = incape(2) ? 3 : 2, ax = axe[0]!;', 'manivela', 'brațul judecat pe grinda de 2 găuri, deci mereu de 16')
o('M07', LG, 'const incape = (k: number) => { const r = s * (k - 1) + P.grinda_lat / 2;', 'const incape = (k: number) => { const r = s * (k - 2) + P.grinda_lat / 2;', 'manivela', 'capătul grinzii socotit cu o gaură mai aproape')
# --- proba din panou
o('A01', 'test/e2e/trenulet.sabloane.spec.ts', "  await page.locator('#at-cg-raport').selectOption('1:15');\n", '', 'e2e', 'proba din panou nu mai alege 1 : 15 (martorul probei: trebuie să cadă pe fraza de 1 : 5)')

SETURI = {
    'manivela': ['test/unit/trenulet.sabloane.manivela.test.ts', 'test/unit/trenulet.sabloane.test.ts'],
}
# Proba din panou (pagina de sine stătătoare).
E2E = ['--project=edge', 'test/e2e/trenulet.sabloane.spec.ts', '-g', r'cutia de angrenaje, brațul']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
