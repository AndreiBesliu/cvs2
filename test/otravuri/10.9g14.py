# Lista de otrăvuri a feliilor 10.9↑g-14 și g-15 (regula părții buclei vecine fixată și unde deșeul nu e afară: gaura în gaura vecinei,
# buzunarul închis al unei piese în C, pragul de partea păstrată față de hârtie; limita ε; partea o dată pe buclă și
# filtrul pe cutii cu pragul cel mai mare; ADR 0032 §5 a, recenziile duble ale lui g-13), 27.12.2026: U01–U06 sunt cele ale
# recenzenților (trecute de probele lui g-13), restul alese de autor. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
REZ = "    const rez = !bucla?.inchis || !vecin || (u.latura !== 'interior' && u.latura !== 'exterior') ? null : inRegiune(vecin, [bucla]);"
VEC = "    const vecin = conturDe(u).varfuri[0]?.p;"
DES = "    const deseu = (x: Punct): boolean => inRegiune(x, [bucla]) !== partea;"
RET = "    return deseu(q) || deseu(e) ? p + u.intrari.raza * Math.SQRT2 : p;"

# Ale recenzenților.
o('U01', J, REZ, REZ.replace(': inRegiune(vecin, [bucla]);', ': true;'), 'g14', 'partea elementului ghicită (mereu înăuntru): greșit la o gaură vecină')
o('U02', J, VEC, "    const vecin = bucla?.varfuri[0]?.p;", 'g14', 'referința, un punct de pe buclă')
o('U03', J, VEC, "    const vecin = ((c) => ({ x: (c.minX + c.maxX) / 2, y: (c.minY + c.maxY) / 2 }))(cutieContur(conturDe(u)));", 'g14', 'referința, mijlocul cutiei conturului (greșit la o gaură și la C)')
o('U04', J, REZ, REZ.replace(': inRegiune(vecin, [bucla]);', ": u.latura === 'exterior';"), 'g14', 'partea după latură: greșit la buzunarul închis al unei piese în C')
o('U05', J, DES, "    const deseu = (x: Punct): boolean => u.latura !== 'interior' && inRegiune(x, [bucla]) !== partea;", 'g14', 'deșeul unei găuri vecine ignorat')
o('U06', J, RET, "    return deseu(q) || deseu(e) ? p + u.intrari.raza * Math.SQRT2 : p - 0.5;", 'g14', 'pragul de partea păstrată coborât cu 0,5')
# Ale autorului.
o('U07', J, "    if (!cb || !bucleToate[ib]?.[jb] || distantaCutii(cx, cb) >= pragCuIntrariMaxim(iu, ib)) return true;", "    if (!cb || !bucleToate[ib]?.[jb] || distantaCutii(cx, cb) >= pragIntre(iu, ib)) return true;", 'app', 'filtrul pe cutii cu pragul fără ρ√2 (sare bucle de partea deșeului)')
o('U08', J, "    const tinut = parteaBuclei[ib]![jb];", "    const tinut = parteaBuclei[ib]![0];", 'g14', 'partea citită din locul primei bucle a tăieturii (în C, bucla din buzunar e prima socotită; prinsă de proba 10.9↑g-15, cu A afară, lângă bucla de afară)')
o('R1', J, "    const u = taieturi[ib]!, bucla = bucleToate[ib]?.[jb];", "    const u = taieturi[ib]!, bucla = bucleToate[ib]?.[0];", 'g14', 'partea buclei 0 pentru toate buclele (a recenziilor lui g-14)')
o('R7', J, "    const cb = cutiiBucle[ib]?.[jb];", "    const cb = cutiiBucle[iu]?.[jb];", 'app', 'filtrul pe cutii cu cutia tăieturii greșite (a recenziilor lui g-14)')
o('U09', J, "    parteaBuclei[ib]![jb] = rez;", "    parteaBuclei[ib]![jb] = !rez;", 'g14', 'partea ținută întoarsă')
o('U10', J, "    if (partea === null) return p + u.intrari.raza * Math.SQRT2;", "    if (partea === null) return p;", 'app', 'pe o buclă fără parte, fără ρ√2 (echivalentă azi: ramura nu se atinge; intrările sunt refuzate pe linie, iar o tăietură pe o parte nu e buclă; scăpată, notată, ramura rămâne ca pază)')

G14 = ['test/unit/cam.degajari.g14.deseu.test.ts', 'test/unit/cam.degajari.g14.pastrata.test.ts', 'test/unit/cam.degajari.g15.afara.test.ts']
SCAN = [f'test/unit/cam.degajari.masura.scan.{n}.test.ts' for n in range(1, 7)]
SETURI = {
    'g14': G14,
    'app': G14 + ['test/unit/cam.degajari.g13.test.ts', 'test/unit/cam.degajari.masura.test.ts', 'test/unit/cam.degajari.g10.test.ts'] + SCAN,
}
