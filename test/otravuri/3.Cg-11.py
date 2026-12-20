# Lista de otrăvuri a feliei 3.Cg-11 (ramura fără rădăcină a limitei de 15°, ADR 0413 decizia 2), 20.12.2026, alese de
# autor: ce dă `panaLaInclinare` când înclinarea nu ajunge niciodată la 15° (o axă aproape verticală). Fiecare schimbă doar
# ramura aceea; cea cu rădăcină rămâne neatinsă.
# Proba lor e scena stâlpului sprijinit de N1 din `trenulet.verificare.limita.test.ts` (3.Cg-11): placa atinge stâlpul P
# după 41,8° pe motor (37,8° pe hârtie) și ar atinge Q abia după 104,2° (101,9° pe hârtie). Un plafon sub 41,8° scapă P,
# unul peste 104,2° găsește Q: amândouă schimbă un verdict.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
R = '        return primul;\n'
FARA = '        return R > 1e-12 && Math.abs(K - c) <= R ? primul : {};\n'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, R, FARA.format('Math.PI / 2'), 'sfert', 'martorul: fără rădăcină, tot un sfert de tură, scris altfel')
o('M01', LG, R, FARA.format('0'), 'sfert', 'fără rădăcină, plafonul 0: nu mai caută vecine (doar ramura aceea)')
o('M02', LG, R, FARA.format('Math.PI / 6'), 'sfert', 'fără rădăcină, plafonul 30°: scapă stâlpul P')
o('M03', LG, R, FARA.format('Math.PI'), 'sfert', 'fără rădăcină, plafonul o jumătate de tură: găsește stâlpul Q')
o('M04', LG, R, FARA.format('2 * Math.PI'), 'sfert', 'fără rădăcină, plafonul o tură întreagă: găsește stâlpul Q')

SETURI = {
    'sfert': ['test/unit/trenulet.verificare.limita.test.ts', 'test/unit/trenulet.verificare.aplecare2.test.ts',
              'test/unit/trenulet.verificare.ridicate.test.ts', 'test/unit/trenulet.verificare.aplecare.test.ts',
              'test/unit/trenulet.verificare.vecine.test.ts', 'test/unit/trenulet.verificare.cade.test.ts',
              'test/unit/trenulet.verificare.greutate.test.ts', 'test/unit/trenulet.verificare.rastoarna.test.ts'],
}
# Fără probă din browser: atelierul nu se schimbă, iar verdictul vine din același `verificaModel`, probat direct.
E2E = []
E2E_BUILD = False
