# Lista de otrăvuri a feliei 3.By-5 (a patra recenzie a lui 3.By; ADR 0158), 26.12.2026: creditul doar din triunghiuri cu arie,
# factorii `Transform`-ului ținuți pe nod, cuvintele fără `apply`, al doilea IHDR, antetul întrețesut. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
#
# Echivalentă (M07 a recenziei): verificarea lungimii unui cuvânt mutată după construirea șirului. Dă același refuz; diferă doar
# memoria unui cuvânt de sute de MB, pe care o probă n-o poate judeca fără un fișier de sute de MB. La fel, plafonul factorilor
# ținuți (`FACTORI_MAXIMI`) și ținerea lor: schimbă doar timpul, nu ieșirea.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/model3d/vrml.ts'
R = 'src/jobs/calculRelief.ts'
P = 'src/relief/png16.ts'

o('D01', V, "Math.max(0, suprataxa - CREDIT_TRIUNGHI * cuArie)", "Math.max(0, suprataxa - CREDIT_TRIUNGHI * n)", 'v', 'degeneratele dau credit')
o('D02', V, "        if (areArie(T, b)) cuArie++;\n", "", 'v', 'niciun triunghi nu dă credit')
o('D03', V, "return !(uy * wz - uz * wy === 0 && uz * wx - ux * wz === 0 && ux * wy - uy * wx === 0);", "return true;", 'v', 'aria nu se judecă')
o('D04', V, "          if (!f) { f = factori(x); if (tinute.size < FACTORI_MAXIMI) tinute.set(x, f); }", "          if (!f) { f = factori(x).slice().reverse(); if (tinute.size < FACTORI_MAXIMI) tinute.set(x, f); }", 'v', 'factorii ținuți în altă ordine')
o('D05', V, "for (let k = 0; k < 5; k++) r = ori(r, f[k]!);", "for (let k = 0; k < 4; k++) r = ori(r, f[k]!);", 'v', 'scaleOrientation inversă pierdută')
o('D06', V, "-(so?.[3] ?? 0)", "(so?.[3] ?? 0)", 'v', 'orientarea scării neinversată')
o('D07', V, """    let r = '';
    for (let k = de; k < la; k++) r += String.fromCharCode(o[k]!);
    return r;""", "    return String.fromCharCode.apply(null, o.subarray(de, la) as unknown as number[]);", 'v', 'apply pe stivă')
o('D08', P, "      if (++capete > 1) return { eroare: 'stricat' };\n", "", 'p', 'al doilea IHDR primit')
o('D09', R, "    if (cap[28] !== 0) return { ok: false, cod: 'imagine-citire', detaliu: 'png: intretesut' };\n", "", 'p', 'antetul întrețesut citește fișierul întreg')
o('D10', R, "detaliu: 'png: intretesut' };", "detaliu: 'png: stricat' };", 'p', 'alt motiv la întrețesut')

SETURI = {
    'v': ['test/unit/model3d.vrml.vizite.test.ts', 'test/unit/model3d.vrml.test.ts'],
    'p': ['test/unit/png16.plafon.test.ts'],
}
