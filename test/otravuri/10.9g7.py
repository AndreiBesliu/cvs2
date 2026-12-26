# Lista de otrăvuri a feliei 10.9↑g-7 (oracolele intrărilor și degajărilor cu diametrul fiecărei tăieturi, proba
# peretelui străpuns de degajări, sensul în care pragul scade; ADR 0030 §3 c, ADR 0032 §5 a, precizările din 24.12.2026),
# 24.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
I = 'test/oracles/intrari.ts'
R = 'test/oracles/regiune.ts'
D = 'test/oracles/degajari.ts'
Q = "  const pragIntre = (iu: number, ib: number): number => "
P = Q + "(diametruDe(iu) + diametruDe(ib)) / 2 + MARJA_SCHELET;"

# Sensul în care pragul scade (a doua recenzie a lui g-6): mutațiile prudente care scăpau.
o('H01', J, P, Q + "diametruDe(iu) + diametruDe(ib) / 2 + MARJA_SCHELET;", 'pe', 'D + D_buclei / 2 + 1 (paranteza pierdută)')
o('H02', J, P, Q + "Math.max(diametruDe(iu) + MARJA_SCHELET, (diametruDe(iu) + diametruDe(ib)) / 2 + MARJA_SCHELET);", 'pe', 'cel puțin D + 1: pragul nu mai scade')
# Oracolul intrărilor: diametrul pe buclă, din document.
o('H03', I, "        const Dk = diam?.[k] ?? D;", "        const Dk = D;", 'oracol', 'lumea() ignoră diametrul buclei (traseul și D-ul tăieturii judecate)')
o('H04', I, "        const drum = latura === 'pe-linie' ? t.contur!.primitive : t.contur!.drumIdeal(Dk / 2, latura);", "        const drum = latura === 'pe-linie' ? t.contur!.primitive : t.contur!.drumIdeal(D / 2, latura);", 'oracol', 'lumea() cu D-ul buclei, dar traseul cu raza tăieturii judecate')
o('H05', R, "    dd.push(t.scula?.diametru ?? NaN);", "    dd.push(NaN);", 'oracol', 'regiunea nu ține diametrele (oracolele revin la un singur D)')
# Oracolul degajărilor: raza fiecărei tăieturi.
o('H06', D, "    const P0 = (2 * x.R + b.D) / 2 + MARJA_SCHELET;", "    const P0 = 2 * x.R + MARJA_SCHELET;", 'pe', 'judecaFoaia, condiția a față de bucle, cu pragul vechi')
o('H07', D, "        const exact = latura === 'pe-linie' ? t.contur.primitive : t.contur.drumIdeal(Rk, latura);", "        const exact = latura === 'pe-linie' ? t.contur.primitive : t.contur.drumIdeal(R, latura);", 'pe', 'buclele foii cu raza dată porții, nu a frezei lor')
o('H08', D, "        const gasite = colturiDeDegajat(t.contur, latura, sens, Rk, col.tip);", "        const gasite = colturiDeDegajat(t.contur, latura, sens, R, col.tip);", 'pe', 'colțurile fiecărei tăieturi cu raza dată porții')

SETURI = {
    'pe': ['test/unit/cam.intrari.freze.test.ts', 'test/unit/cam.degajari.freze.test.ts'],
    'oracol': ['test/unit/cam.intrari.freze.test.ts', 'test/unit/intrari.freze.oracol.test.ts', 'test/unit/cam.degajari.freze.test.ts'],
}
E2E = []
