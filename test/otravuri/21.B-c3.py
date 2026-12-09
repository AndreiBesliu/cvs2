# Lista de otrăvuri a feliei 21.B↑c-3 (recenzia 48098117286 a lui 21.B↑c-2): un T schimbat pe aceeași freză și o instanță nouă a
# aceleiași piese nu socotesc o mască nouă. Proba numără măștile socotite (`data-masti-socotite` pe bandă): câmpul, ascunsul și
# restul ar veni din memorie, deci banda n-ar trece neapărat prin „se socotește”. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/app/Vedere3D.tsx'

o('M00', V, '  const mastiSocotite = useRef(0);', '  const mastiSocotite = useRef(0);\n  const NEFOLOSIT_M = 1;', 'e2e', 'martorul (trebuie să scape)')
o('M01', V, 'sm.k, sm.w, sm.h, r.s, freze]), vechi = masti.current.get(r.slot);', 'sm.k, sm.w, sm.h, r.s, freze, vazute]), vechi = masti.current.get(r.slot);',
  'e2e', 'T-ul în cheia măștii: alt T reface masca (recenzia)')
o('M02', V, 'sm.k, sm.w, sm.h, r.s, freze]), vechi = masti.current.get(r.slot);', 'sm.k, sm.w, sm.h, r.s, freze, ori]), vechi = masti.current.get(r.slot);',
  'e2e', 'instanțele în cheia măștii: „+1” reface masca')
o('M03', V, '        if (vechi && vechi.cheie === cheie) {', '        if (vechi && vechi.cheie === cheie && false) {', 'e2e',
  'masca ținută nu se mai folosește: fiecare schimbare o reface')
o('M04', V, '        mastiSocotite.current++;\n', '', 'e2e', 'numărătoarea nu crește (proba ar trece fără să vadă nimic)')

SETURI = {}
E2E = ['test/e2e/model3d.inaccesibil.spec.ts']
