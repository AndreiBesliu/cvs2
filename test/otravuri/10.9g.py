# Lista de otrăvuri a feliei 10.9↑g (auditul din 21.12, „Îmbunătățiri”, primul punct: filtrul pe cutii la verificarea
# intrărilor, ADR 0030 §3 c), 24.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
G = 'src/geom/apropiere.ts'
V = "            || departeDeBucla(semicerc, cs, iu, jb, (D + (taieturi[iu]?.scula.diametru ?? D)) / 2 + MARJA_SCHELET, true)));"

o('H01', J, V, "            || true));", 'pe', 'filtrul lasă afară orice pereche reală: intrarea taie legătura altei bucle cu urechi')
o('H02', J, V, "            || departeDeBucla(semicerc, cs, iu, jb, MARJA_SCHELET, true)));", 'pe', 'pragul fără diametrul frezei')
o('H03', J, "          const cs = cutieContur(semicerc);", "          const cs = cutieContur(c);", 'pe', 'cutia buclei în locul cutiei semicercului')
o('H04', J, V, "            || apropiereContururi(semicerc, bucleToate[iu]?.[jb] ?? semicerc, (D + (taieturi[iu]?.scula.diametru ?? D)) / 2 + MARJA_SCHELET).distanta >= (D + (taieturi[iu]?.scula.diametru ?? D)) / 2 + MARJA_SCHELET));", 'pe', 'fără filtru: perechile cresc iar cu pătratul pieselor')
o('H05', G, "  contorApropieri.n++;\n", "", 'pe', 'contorul nu mai numără')
# Felia 10.9↑g-2 (recenzia de rezervă): marja filtrului strict.
o('H06', G, "  return distantaCutii(a, b) >= prag + MARJA_CUTII;", "  return distantaCutii(a, b) >= prag;", 'pe', 'filtrul fără marjă: cutiile la prag sar o pereche aflată cu câțiva ulp sub el')

# Felia 10.9↑g-3 (recenzia lui 10.9↑g-2): fiecare ramură atinsă de o probă a feliei.
o('H07', J, V, "            || departeDeBucla(semicerc, cs, iu, jb, (D + (taieturi[iu]?.scula.diametru ?? D)) / 2 + MARJA_SCHELET)));", 'pe', 'intrările fără filtrul strict: documentul la ulp își primește intrarea')
# H08 era chiar H03 (aceeași ancoră, același înlocuitor): scoasă în felia 10.9↑g-4, iar H03 rulează acum pe setul „pe”.
o('H09', J, "    const cb = cutiiBucle[iu]?.[jb];", "    const cb = cutiiBucle[iu]?.[0];", 'pe', 'cutia primei bucle pentru toate buclele tăieturii (haltera)')

# Felia 10.9↑g-4 (recenzia lui 10.9↑g-3): H01–H03 trec pe setul „pe” (setul „in” ține ~300 s, la limita uneltei).
o('H10', J, "    const cb = cutiiBucle[iu]?.[jb];", "    const cb = cutiiBucle[iu]?.[(cutiiBucle[iu]?.length ?? 1) - 1];", 'pe', 'cutia ultimei bucle pentru toate buclele tăieturii (a doua insulă a halterei)')
o('H11', J, "          return bucleCuUrechi.every((bs, iu) => bs.every((_, jb) => (iu === it && jb === j)", "          return bucleCuUrechi.every((bs, iu) => bs.every((_, jb) => (iu === it)", 'pe', 'intrarea sare toate buclele tăieturii proprii (haltera cu peretele de 0,8 mm)')
# Felia 10.9↑g-5 (recenzia lui 10.9↑g-4): sora sărită doar la una dintre bucle.
o('H12', J, "          return bucleCuUrechi.every((bs, iu) => bs.every((_, jb) => (iu === it && jb === j)", "          return bucleCuUrechi.every((bs, iu) => bs.every((_, jb) => (iu === it && jb >= j)", 'pe', 'sora sărită doar la prima buclă (haltera simetrică)')
o('H13', J, "          return bucleCuUrechi.every((bs, iu) => bs.every((_, jb) => (iu === it && jb === j)", "          return bucleCuUrechi.every((bs, iu) => bs.every((_, jb) => (iu === it && jb <= j)", 'pe', 'sora sărită doar la a doua buclă (haltera simetrică)')

SETURI = {
    'in': ['test/unit/cam.intrari.perechi.test.ts', 'test/unit/cam.intrari.test.ts', 'test/unit/cam.intrari-rampa.test.ts', 'test/unit/intrari.oracol.test.ts'],
    'pe': ['test/unit/cam.intrari.perechi.test.ts'],
}
E2E = []

