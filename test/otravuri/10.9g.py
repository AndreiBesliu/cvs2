# Lista de otrăvuri a feliei 10.9↑g (auditul din 21.12, „Îmbunătățiri”, primul punct: filtrul pe cutii la verificarea
# intrărilor, ADR 0030 §3 c), 24.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
G = 'src/geom/apropiere.ts'
V = "            || departeDeBucla(semicerc, cs, iu, jb, D + MARJA_SCHELET, true)));"

o('H01', J, V, "            || true));", 'in', 'filtrul lasă afară orice pereche reală: intrarea taie legătura altei bucle cu urechi')
o('H02', J, V, "            || departeDeBucla(semicerc, cs, iu, jb, MARJA_SCHELET, true)));", 'in', 'pragul fără diametrul frezei')
o('H03', J, "          const cs = cutieContur(semicerc);", "          const cs = cutieContur(c);", 'in', 'cutia buclei în locul cutiei semicercului')
o('H04', J, V, "            || apropiereContururi(semicerc, bucleToate[iu]?.[jb] ?? semicerc, D + MARJA_SCHELET).distanta >= D + MARJA_SCHELET));", 'pe', 'fără filtru: perechile cresc iar cu pătratul pieselor')
o('H05', G, "  contorApropieri.n++;\n", "", 'pe', 'contorul nu mai numără')
# Felia 10.9↑g-2 (recenzia de rezervă): marja filtrului strict.
o('H06', G, "  return distantaCutii(a, b) >= prag + MARJA_CUTII;", "  return distantaCutii(a, b) >= prag;", 'pe', 'filtrul fără marjă: cutiile la prag sar o pereche aflată cu câțiva ulp sub el')

# Felia 10.9↑g-3 (recenzia lui 10.9↑g-2): fiecare ramură atinsă de o probă a feliei.
o('H07', J, V, "            || departeDeBucla(semicerc, cs, iu, jb, D + MARJA_SCHELET)));", 'pe', 'intrările fără filtrul strict: documentul la ulp își primește intrarea')
o('H08', J, "          const cs = cutieContur(semicerc);", "          const cs = cutieContur(c);", 'pe', 'cutia buclei în locul cutiei semicercului, pe proba feliei (grila la 44 mm)')
o('H09', J, "    const cb = cutiiBucle[iu]?.[jb];", "    const cb = cutiiBucle[iu]?.[0];", 'pe', 'cutia primei bucle pentru toate buclele tăieturii (haltera)')

SETURI = {
    'in': ['test/unit/cam.intrari.perechi.test.ts', 'test/unit/cam.intrari.test.ts', 'test/unit/cam.intrari-rampa.test.ts', 'test/unit/intrari.oracol.test.ts'],
    'pe': ['test/unit/cam.intrari.perechi.test.ts'],
}
E2E = []

