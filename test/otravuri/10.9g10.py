# Lista de otrăvuri a feliei 10.9↑g-10 (relieful și modelul pe grila CAM-ului, cu „trece” lărgită cu R cu colțuri drepte;
# degroșarea; intrările unui profil vecin; incrustația dreaptă din mai multe contururi; marginile oracolului; ADR 0032 §5 a,
# completarea a doua din 26.12.2026), 26.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md),
# dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
R = 'test/oracles/regiune.ts'
D = 'test/oracles/degajari.ts'

# Aplicația.
o('Q01', J, "      const e = trece ? R / Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 0;", "      const e = 0;", 'app', '„trece” fără grila lărgită (colțul rotunjit de `peste`)')
o('Q02', J, "      return { contururi: [c], cutie: cutieContur(c), peste: trece ? R : 0 };", "      return { contururi: [c], cutie: cutieContur(c), peste: 0 };", 'app', '„trece” fără raza frezei peste cutia centrelor')
o('Q03', J, "      const g = fo.tip === 'model' ? grilaModel(fo.marime, fo.celula) : { nx: fo.nx, ny: fo.ny };", "      const g = fo.tip === 'model' ? { nx: fo.marime[0] / fo.celula, ny: fo.marime[1] / fo.celula } : { nx: fo.nx, ny: fo.ny };", 'app', 'modelul cu mărimea din document, nu cu grila')
o('Q04', J, "    const fin = f.operatie.tip === 'degrosare' ? f.operatie.degrosare : f.operatie.finisare;\n    const R =", "    const fin = f.operatie.finisare;\n    const R =", 'app', 'marginea degroșării ignorată (mutația Ma)')
o('Q05', J, "    return f.reliefuri.map((r) => {\n      const fo = r.forma;", "    return f.reliefuri.filter((r) => r.forma.tip !== 'model').map((r) => {\n      const fo = r.forma;", 'app', 'modelele scoase dintre vecine (mutația Mb)')
o('Q06', J, "        const f = figuraGrupului(u, o);\n        const v =", "        const f = figuraDreapta([c], o);\n        const v =", 'app', 'locașul din conturul tăieturii, nu al grupului (mutația Md)')
o('Q07', J, "    return deseu(q) || deseu(e) ? p + u.intrari.raza * Math.SQRT2 : p;", "    return p;", 'app', 'intrările vecinei profil uitate (regresia lui g-7)')
o('Q11', J, "    return deseu(q) || deseu(e) ? p + u.intrari.raza * Math.SQRT2 : p;", "    return diametruDe(ib) !== diametruDe(iu) && (deseu(q) || deseu(e)) ? p + u.intrari.raza * Math.SQRT2 : p;", 'app', 'cu freze egale, fără ρ√2 (excepția lui g-11; întoarsă la g-12)')
o('Q08', J, "  const cuDegajari = taieturi.some((u) => u.tip === 'profil' && u.colturi !== null && u.colturi !== undefined);", "  const cuDegajari = taieturi.some((u) => u.tip === 'buzunar');", 'app', 'vecinele socotite doar cu buzunare pe foaie')
# Oracolul.
o('Q09', D, "    const rho = rhoB > 0 && (inDeseu(x.c.Q) || inDeseu(x.c.E)) ? rhoB : 0;", "    const rho = 0;", 'oracol', 'oracolul: intrările buclei vecine uitate')
o('Q12', D, "    const P = P0 + rho * Math.SQRT2;", "    const P = b.D !== 2 * x.R ? P0 + rho * Math.SQRT2 : P0;", 'oracol', 'oracolul: cu freze egale, fără ρ√2 (excepția lui g-11; întoarsă la g-12)')
o('Q10', R, "  return { jos: s, sus: rho + s };", "  return { jos: Math.max(0, s - 1.5), sus: rho + s };", 'oracol', 'oracolul: marginea de jos a tăieturii în locul celei a locașului')

SETURI = {
    'app': ['test/unit/cam.degajari.g10.test.ts', 'test/unit/cam.degajari.g9.test.ts'],
    'oracol': ['test/unit/cam.degajari.g10.test.ts', 'test/unit/cam.degajari.g9.test.ts'],
}
E2E = []
