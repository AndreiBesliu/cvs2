# Lista de otrăvuri a feliei 3.Cg-18 (din recenzia lui 3.Cg-16 și 3.Cg-17, ADR 0415: căderile în lanț se judecă o singură
# dată pe rundă, iar ciocnirile aplecărilor se țin minte de la o rundă la alta), 22.12.2026, alese de autor: în motor, cine
# își face rundele (doar judecata de sus), lista ciocnirilor aplecărilor (aceeași pe toată verificarea, cheia ei cu
# asezarea întreagă și cu felul cererii, punctele ținute), alegerea unei runde (cele care plutesc, apoi cele care cad); în
# proba muncii (până la 3.Cg-19, de timp; din 3.Cg-20, fișierul `…trasa.munca.test.ts`), măsura muncii.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
PR = 'test/unit/trenulet.verificare.trasa.munca.test.ts'
APEL = 'R = verificaModel(ramase.map(i => piese[i]!), memo, memoPe, memoSprijin, memoMasa, undefined, masa, aplecari).piese;'
LISTA = '    const aplecari = runda ?? new Map<string, boolean | number[]>();\n'
CHEIE = '`${cuPuncte ? "p" : "c"}|${B.cheie}|${A.cheie}|${[...rel.m, ...rel.t].join(",")}`'
RUNDA = '        const runda = plutesc.length ? plutesc : ramase.filter((i, k) => statea(i) && (R[k]!.cade || R[k]!.rastoarna));\n'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('R00', LG, '        if (!runda.length) break;\n', '        if (runda.length === 0) break;\n', 'munca', 'martorul (aceeași condiție, scrisă altfel)')
# --- cine își face rundele
o('R01', LG, APEL, APEL.replace('masa, aplecari)', 'masa)'), 'munca',
  'judecata din nou își face iar rundele ei (cum era la 3.Cg-16: ~2^k judecăți pe k niveluri)')
o('R02', LG, '    if (!runda && cazute.size && piese.some((_, i) => statea(i))) {\n', '    if (cazute.size && piese.some((_, i) => statea(i))) {\n',
  'munca', 'și judecata unei runde își face rundele ei (aceeași listă a aplecărilor)')
# --- lista ciocnirilor aplecărilor (felul cererii din cheie, „p” sau „c”, nu e otrăvit: fără el, o ciocnire ținută ca da / nu
# și lista punctelor se suprascriu una pe alta, dar fiecare citire își verifică felul, deci răspunsurile rămân aceleași)
o('R03', LG, LISTA, '    const aplecari = new Map<string, boolean | number[]>();\n', 'munca',
  'fiecare judecată își are lista ei: o aplecare se socotește din nou la fiecare rundă')
o('R04', LG, CHEIE, CHEIE.replace('[...rel.m, ...rel.t]', '[...rel.m, ...rel.t].map(x => Math.round(x * 10) / 10)'), 'verificare',
  'cheia cu asezarea rotunjită la zecime: altă aplecare ia răspunsul uneia apropiate')
o('R05', LG, CHEIE, CHEIE.replace('${B.cheie}|', ''), 'verificare',
  'cheia fără vecină: o aplecare ia răspunsul ciocnirii cu altă vecină')
o('R06', LG, '        if (k) aplecari.set(k, pt);\n', '        if (k) aplecari.set(k, pt.slice(0, 3));\n', 'verificare',
  'din punctele unei ciocniri se ține minte doar primul')
# o ciocnire ținută minte citită greșit nu schimbă verdictele (căutarea unghiului de contact se îndreaptă singură: o
# înjumătățire pe unghiuri noi și punctele cerute la capăt), dar adaugă pași: o prinde proba de timp (din 3.Cg-19, a
# trecerilor prin plase, `3.Cg-19.py` S03); citită pe dos, scapă
# (practic echivalentă pentru verdicte, în ADR 0415)
o('R07', LG, '        if (typeof da === "boolean") return da;\n', '        if (typeof da === "boolean") return true;\n', 'munca',
  'o ciocnire ținută minte e citită mereu „da”')
# --- alegerea unei runde
o('R08', LG, RUNDA, RUNDA.replace('plutesc.length ? plutesc : ', ''), 'verificare',
  'cele care plutesc nu se scot (rămân în scenă și dau contacte)')
o('R09', LG, '        for (const i of runda) { vazut.set(i, R[ramase.indexOf(i)]!); scos.add(i); }\n',
  '        for (const i of runda) { vazut.set(i, R[0]!); scos.add(i); }\n', 'verificare', 'verdictul unei piese din rundă e al altei piese')
# --- proba muncii: măsura ei
o('P01', PR, '    override get(k: string) { citiri++; return super.get(k); }\n', '    override get(k: string) { return super.get(k); }\n', 'munca',
  'proba nu numără citirile (raportul 0 / 0 nu e un număr)')

SETURI = {
    'munca': ['test/unit/trenulet.verificare.trasa.munca.test.ts'],
    'verificare': ['test/unit/trenulet.verificare.trasa.test.ts', 'test/unit/trenulet.verificare.trasa.proprietate.test.ts',
                   'test/unit/trenulet.verificare.vecine.test.ts', 'test/unit/trenulet.verificare.aplecare.test.ts',
                   'test/unit/trenulet.verificare.aplecare2.test.ts', 'test/unit/trenulet.verificare.ridicate.test.ts',
                   'test/unit/trenulet.verificare.limita.test.ts', 'test/unit/trenulet.verificare.sprijinite.test.ts'],
}
for x in O:
    assert x['vechi'] != x['nou'], x['id']
