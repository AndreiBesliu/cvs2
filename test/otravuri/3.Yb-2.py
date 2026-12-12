# Lista de otrăvuri a feliei 3.Yb-2 (mărunțișurile recenziei 48051544058 a lui 3.Ya + 3.Yb; ADR 0345), 09.12.2026, alese
# de autor: modelul macaralei pe șenile mutat fără să se schimbe cotele (brațul oglindit spre față, fulia pe penultima
# gaură, stâlpul spre pinionul din spate) și cuvântul direcției, în română și în engleză. M01 și M03 scăpau de tot fișierul de
# probe de dinainte; M02 scăpa de proba macaralei pe șenile, dar o prindeau amprentele construcției „macara”.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      const q = bratMacara(placa, 1, lat - 2, v, [1, lat - 4, 1]);', '      const q =  bratMacara(placa, 1, lat - 2, v, [1, lat - 4, 1]);', 'senile', 'martorul (un spațiu în plus)')
# --- modelul mutat, cu cotele neschimbate
o('M01', LG, 'const q = bratMacara(placa, 1, lat - 2, v, [1, lat - 4, 1]);', 'const q0 = bratMacara(placa, 1, lat - 2, { ...v, unghi: 180 - v.unghi }, [1, lat - 4, 1]), q = { ...q0, raza: -q0.raza };', 'senile', 'brațul oglindit spre față, cu raza de pe hârtie')
o('M02', LG, '{ de: grinda, a: 2 * (brat - 1), b: 0, alunec: 0 });', '{ de: grinda, a: 2 * (brat - 2), b: 0, alunec: 0 });', 'senile', 'fulia, pe penultima gaură a brațului')
o('M03', LG, 'const q = bratMacara(placa, 1, lat - 2, v, [1, lat - 4, 1]);', 'const q = bratMacara(placa, lung - 2, lat - 2, v, [1, lat - 4, 1]);', 'senile', 'stâlpul, spre pinionul din spate')
# --- cuvântul direcției
o('A01', AT, 'mm înălțime și ${fmt(c.raza!)} mm în spatele pivotului.`', 'mm înălțime și ${fmt(c.raza!)} mm în față.`', 'e2e', 'vârful, iar „în față”')
o('N01', T, '{2} mm behind the pivot."', '{2} mm forward."', 'e2e', 'vârful, iar „forward”, în engleză')

SETURI = {
    'senile': ['test/unit/trenulet.sabloane.senile.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloane.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'macaraua pe șenile|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
