# Lista de otrăvuri a feliei 3.Cg-19 (din recenzia lui 3.Cg-18, 50949579659: proba de timp a dominoului, cu o rezervă de ~2×,
# putea cădea la întâmplare pe un calculator încărcat), 22.12.2026, alese de autor: proba nu mai cronometrează, numără
# trecerile prin plasele pieselor (triunghiurile citite, printr-un Proxy). Otrăvurile din motor pe care până acum le prindea
# doar timpul (din `3.Cg-18.py`: R01, R03, R07), aici prinse de numărătoare; în probă, numărătoarea.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
PR = 'test/unit/trenulet.verificare.trasa.munca.test.ts'
APEL = 'R = verificaModel(ramase.map(i => piese[i]!), memo, memoPe, memoSprijin, memoMasa, undefined, masa, aplecari).piese;'

# martorul: aceeași judecată a probei, scrisă altfel, deci trebuie să scape
o('S00', PR, '  assert.ok(tCade <= 3 * tSta, ', '  assert.ok(!(tCade > 3 * tSta), ', 'munca', 'martorul (aceeași margine, scrisă altfel)')
# --- motorul: ce prindea doar proba de timp
o('S01', LG, APEL, APEL.replace('masa, aplecari)', 'masa)'), 'munca',
  'judecata din nou își face iar rundele ei (cum era la 3.Cg-16): de ~53 de ori trecerile dominoului care stă')
o('S02', LG, '    const aplecari = runda ?? new Map<string, boolean | number[]>();\n',
  '    const aplecari = new Map<string, boolean | number[]>();\n', 'munca',
  'fiecare judecată își are lista ei de ciocniri ale aplecărilor: de ~8 ori')
o('S03', LG, '        if (typeof da === "boolean") return da;\n', '        if (typeof da === "boolean") return true;\n', 'munca',
  'o ciocnire ținută minte e citită mereu „da”: de ~8 ori')
# --- proba: numărătoarea
o('S04', PR, "if (typeof k === 'string' && /^\\d+$/.test(k)) treceri++; ", '', 'munca',
  'Proxy-ul nu numără triunghiurile citite (0 față de 0 trecea)')

SETURI = {
    'munca': ['test/unit/trenulet.verificare.trasa.munca.test.ts'],
}
for x in O:
    assert x['vechi'] != x['nou'], x['id']
