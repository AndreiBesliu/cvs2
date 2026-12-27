# Lista de otrăvuri a feliei 10.9↑g-13 (ρ√2 doar de partea deșeului buclei vecine; măsura adaptivă, fără toleranță; prima
# sculă după T; ADR 0032 §5 a, recenziile duble ale lui g-12 și ale lui g-7…g-11), 27.12.2026, alese de autor. Se rulează
# cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
D = 'test/oracles/degajari.ts'
M = 'test/oracles/degajariMasura.ts'
A = 'test/unit/ajutor-degajari-masura.ts'
P = "    return deseu(q) || deseu(e) ? p + u.intrari.raza * Math.SQRT2 : p;"

# Aplicația: regula părții.
o('T01', J, P, "    return p + u.intrari.raza * Math.SQRT2;", 'g13', 'regula părții uitată (ρ√2 mereu, ca pe g-12)')
o('T02', J, "    const deseu = (x: Punct): boolean => inRegiune(x, [bucla]) !== partea;", "    const deseu = (x: Punct): boolean => inRegiune(x, [bucla]) === partea;", 'app', 'partea întoarsă (ρ√2 de partea păstrată)')
o('T03', J, "(u.latura !== 'interior' && u.latura !== 'exterior') ? null : inRegiune(vecin, [bucla]);", "(u.latura !== 'interior' && u.latura !== 'exterior') ? null : false;", 'app', 'partea elementului ghicită (mereu afară), greșit la o piesă pe exterior')
o('T04', J, P, "    return deseu(q) && deseu(e) ? p + u.intrari.raza * Math.SQRT2 : p;", 'app', 'doar dacă amândouă capetele drumului sunt în deșeu (echivalentă exact: cu capetele de părți diferite, drumul taie bucla, deci distanța e 0 și degajarea e omisă oricum; scăpată, notată)')
# Oracolul condițiilor.
o('T05', D, "    const rho = rhoB > 0 && (inDeseu(x.c.Q) || inDeseu(x.c.E)) ? rhoB : 0;", "    const rho = rhoB;", 'g13', 'oracolul: regula părții uitată')
o('T06', D, "      || (parteaElementului(ctB, b.latura, m) === 'deseu' && dPunctLista(m, conturCuratat(ctB)) > b.D / 2 - BANDA_CONDITII);", "      || parteaElementului(ctB, b.latura, m) === 'deseu';", 'g13', 'oracolul: banda dintre contur și buclă luată drept deșeu (practic echivalentă: un drum cu un capăt în bandă e la cel mult raza frezei vecinei de buclă, sub pragul fără ρ, deci „nu” oricum; scăpată, notată)')
# Măsura și scanarea.
o('T07', M, "  if (rea) throw new Error(`măsura: linia ${rea.linia}: ${rea.mesaj}`);", "", 'masura', 'G18 / G19 eșantionat ca G17')
o('T08', M, "  const t = /T(\\d+)/i.exec(fara);", "  const t = /T(\\d+)\\s/i.exec(fara);", 'masura', '`T3M06` lipit necitit')
o('T09', M, "  const c = /\\(scula T(\\d+)\\b/.exec(text);", "  const c = /\\(scula T9(\\d+)\\b/.exec(text);", 'masura', 'prima sculă necitită din comentariul postului')
o('T10', M, "  const celula = Math.max(raza, 1);", "  const celula = Math.max(raza / 4, 0.5);", 'masura', 'grila caută doar în celula vecină (perechi departe pierdute)')
o('T11', M, "    if (Math.min(e.m.a[2], e.m.b[2]) >= 0) continue;", "    if (Math.min(e.m.a[2], e.m.b[2]) >= -0.5) continue;", 'masura', 'tăieturile puțin adânci și pantele sărite')
o('T14', A, "    if (pastrata(k.dA, k.dC, k.rho, m, k.teta)) hi = m; else lo = m;", "    if (pastrata(k.dA, k.dC, k.rho, m, k.teta)) lo = m; else hi = m;", 'scan', 'înjumătățirea întoarsă')
# Aplicația, prinsă de scanare: un prag prea mic. (Puterea scanării nu se poate otrăvi singură: slăbită, ea trece tot pe
# aplicația corectă; o arată T15 și, la recenzie, ρ · 1,35 / 1,4 / × 0,97, prinse de scanare sau de pragul de pe hârtie.)
o('T15', J, P, "    return deseu(q) || deseu(e) ? p + u.intrari.raza * 1.3 : p;", 'scan', 'ρ · 1,3 în locul lui ρ√2')

SETURI = {
    'g13': ['test/unit/cam.degajari.g13.test.ts'],
    'app': ['test/unit/cam.degajari.g13.test.ts', 'test/unit/cam.degajari.masura.test.ts', 'test/unit/cam.degajari.masura.scan.1.test.ts', 'test/unit/cam.degajari.masura.scan.2.test.ts', 'test/unit/cam.degajari.masura.scan.3.test.ts', 'test/unit/cam.degajari.masura.scan.4.test.ts', 'test/unit/cam.degajari.masura.scan.5.test.ts', 'test/unit/cam.degajari.masura.scan.6.test.ts'],
    'masura': ['test/unit/cam.degajari.masura.test.ts'],
    'scan': ['test/unit/cam.degajari.masura.scan.1.test.ts', 'test/unit/cam.degajari.masura.scan.2.test.ts', 'test/unit/cam.degajari.masura.scan.3.test.ts', 'test/unit/cam.degajari.masura.scan.4.test.ts', 'test/unit/cam.degajari.masura.scan.5.test.ts', 'test/unit/cam.degajari.masura.scan.6.test.ts'],
}
