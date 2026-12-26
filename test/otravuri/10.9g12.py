# Lista de otrăvuri a feliei 10.9↑g-12 (pragul degajării față de o vecină cu intrări: ρ√2 și cu aceeași freză; ADR 0032 §5 a,
# decizia owner-ului din 26.12.2026), 26.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md),
# dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
D = 'test/oracles/degajari.ts'
A = 'test/unit/ajutor-degajari.ts'
P = "    return p + rho * Math.SQRT2;"

# Aplicația.
o('S01', J, P, "    return diametruDe(ib) === diametruDe(iu) ? p : p + rho * Math.SQRT2;", 'app', 'excepția freze egale înapoi (g-11)')
o('S02', J, P, "    return p + (diametruDe(ib) === diametruDe(iu) ? rho : rho * Math.SQRT2);", 'app', 'cu freze egale, ρ în loc de ρ√2')
o('S03', J, P, "    return p + (diametruDe(ib) === diametruDe(iu) ? rho * Math.SQRT1_2 : rho * Math.SQRT2);", 'app', 'cu freze egale, ρ / √2')
o('S04', J, "    const rho = ib !== iu && u?.tip === 'profil' && u.intrari ? u.intrari.raza : 0;", "    const rho = u?.tip === 'profil' && u.intrari ? u.intrari.raza : 0;", 'corpus', 'și intrările tăieturii degajării însăși (practic echivalentă: buclele aceleiași tăieturi vin dintr-un contur despărțit de offset, unite doar printr-un gât mai îngust decât freza, deci o intrare a uneia nu ajunge la degajarea celeilalte; scăpată, notată)')
# Oracolul condițiilor.
o('S05', D, "    const P = P0 + rho * Math.SQRT2;", "    const P = b.D === 2 * x.R ? P0 : P0 + rho * Math.SQRT2;", 'oracol', 'oracolul: excepția freze egale înapoi')
# Lista celor schimbate (proba „restul, octet cu octet”).
o('S06', A, "export const PROGRAME_SCHIMBATE_G12: readonly number[] = [3, 53, 103, 106, 107];", "export const PROGRAME_SCHIMBATE_G12: readonly number[] = [3, 4, 53, 103, 106, 107];", 'corpus', 'încă un program scos din „octet cu octet”')
o('S07', A, "export const AVERTISMENTE_SCHIMBATE_G12: readonly number[] = [72];", "export const AVERTISMENTE_SCHIMBATE_G12: readonly number[] = [];", 'corpus', 'C73 uitat din listă')

SETURI = {
    'app': ['test/unit/cam.degajari.masura.egale.test.ts', 'test/unit/cam.degajari.g10.test.ts'],
    'oracol': ['test/unit/cam.degajari.g10.test.ts'],
    'corpus': ['test/unit/cam.degajari.g12.corpus.test.ts', 'test/unit/degajari.bucla.oracol.test.ts', 'test/unit/poarta-cale.octeti.oracol.test.ts'],
}
