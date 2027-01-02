# Lista de otrăvuri a feliei 10.9↑g-12 (pragul degajării față de o vecină cu intrări: ρ√2 și cu aceeași freză; ADR 0032 §5 a,
# decizia owner-ului din 26.12.2026), 26.12.2026, alese de autor; mutată la g-13 (regula părții, scanarea adaptivă; lista
# programelor schimbate a plecat: corpusul 2.6 e din nou întreg ca pe g-11). Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
D = 'test/oracles/degajari.ts'
P = "    return deseu(q) || deseu(e) ? p + u.intrari.raza * Math.SQRT2 : p;"

# Aplicația.
o('S01', J, P, "    return diametruDe(ib) !== diametruDe(iu) && (deseu(q) || deseu(e)) ? p + u.intrari.raza * Math.SQRT2 : p;", 'app', 'excepția freze egale înapoi (g-11)')
o('S02', J, P, "    return deseu(q) || deseu(e) ? p + u.intrari.raza * (diametruDe(ib) === diametruDe(iu) ? 1 : Math.SQRT2) : p;", 'app', 'cu freze egale, ρ în loc de ρ√2')
o('S03', J, P, "    return deseu(q) || deseu(e) ? p + u.intrari.raza * (diametruDe(ib) === diametruDe(iu) ? Math.SQRT1_2 : Math.SQRT2) : p;", 'app', 'cu freze egale, ρ / √2')
o('S04', J, "    if (ib === iu || u?.tip !== 'profil' || !u.intrari) return p;", "    if (u?.tip !== 'profil' || !u.intrari) return p;", 'app', 'și intrările tăieturii degajării însăși (practic echivalentă: buclele aceleiași tăieturi vin dintr-un contur despărțit de offset, unite doar printr-un gât mai îngust decât freza, deci o intrare a uneia nu ajunge la degajarea celeilalte; scăpată, notată)')
# Oracolul condițiilor.
o('S05', D, "    const P = P0 + rho * Math.SQRT2;", "    const P = b.D === 2 * x.R ? P0 : P0 + rho * Math.SQRT2;", 'oracol', 'oracolul: excepția freze egale înapoi')

SETURI = {
    'app': ['test/unit/cam.degajari.masura.test.ts', 'test/unit/cam.degajari.g10.test.ts', 'test/unit/cam.degajari.masura.scan.1.test.ts', 'test/unit/cam.degajari.masura.scan.2.test.ts', 'test/unit/cam.degajari.masura.scan.3.test.ts', 'test/unit/cam.degajari.masura.scan.4.test.ts', 'test/unit/cam.degajari.masura.scan.5.test.ts', 'test/unit/cam.degajari.masura.scan.6.test.ts'],
    'oracol': ['test/unit/cam.degajari.g10.test.ts'],
}
