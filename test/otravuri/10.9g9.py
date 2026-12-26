# Lista de otrăvuri a feliei 10.9↑g-9 (degajările față de locașul incrustației cu pereți drepți, față de relieful finisat sau
# degroșat și față de găurirea cu toleranța ei; oracolul cu marginile pe hârtie ale locașului; ADR 0032 §5 a, precizarea din
# 26.12.2026, completarea g-9), 26.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
R = 'test/oracles/regiune.ts'
D = 'test/oracles/degajari.ts'

# Aplicația.
o('P01', J, "    if (u.tip === 'buzunar' && o?.incrustatie?.fel === 'drept') {", "    if (false && u.tip === 'buzunar' && o?.incrustatie?.fel === 'drept') {", 'app', 'incrustația dreaptă măsurată la desen, ca orice buzunar')
o('P02', J, "        const cs = f.ok ? contururiRegiuni(f.figura.locas) : [c];", "        const cs = [c];", 'app', 'locașul înlocuit cu desenul (fără închidere și fără umăr)')
o('P03', J, "        const cs = f.ok ? contururiRegiuni(f.figura.locas) : [c];", "        const cs = f.ok ? contururiRegiuni(f.figura.jos?.locas ?? f.figura.locas) : [c];", 'app', 'deschiderea în locul nivelului de sus (umărul uitat)')
o('P04', J, "        : u.tip === 'gaurire' ? TOLERANTA_GAURA / 2 + EPS_LOC : 0;", "        : u.tip === 'gaurire' ? 0 : 0;", 'app', 'găurirea fără toleranța frezei')
o('P05', J, "        && vecineRelief.every((n) => departeDe(drum, cutie, iu, n));", "        && true;", 'app', 'relieful nu e vecină')
o('P06', J, "      return { contururi: [c], cutie: cutieContur(c), peste: trece ? R : 0 };", "      return { contururi: [c], cutie: cutieContur(c), peste: trece ? R - 1 : 0 };", 'app', 'marginea „trece” a reliefului, cu 1 mm iertat (felia g-10: grila lărgită cu R, plus R)')
o('P07', J, "      return { contururi: [c], cutie: cutieContur(c), peste: trece ? R : 0 };", "      return { contururi: [c], cutie: cutieContur(c), peste: trece ? R : -3 };", 'app', 'relieful cu „perete”, cu 3 mm iertați')
# Oracolul.
o('P08', R, "  return { jos: s, sus: rho + s };", "  return { jos: 0, sus: rho + s };", 'oracol', 'oracolul: umărul nu iese sigur peste desen')
o('P09', R, "  return { jos: s, sus: rho + s };", "  return { jos: s, sus: s };", 'oracol', 'oracolul: închiderea cu ρ uitată la marginea de sus')
o('P10', R, "const PESTE_GAURIRE = 0.02 / 2 + 0.01;", "const PESTE_GAURIRE = 0;", 'oracol', 'oracolul: găurirea fără toleranță')
o('P11', D, "    return d < Pj - banda ? { v: 'nu' as const, m }", "    return d < Pj - banda - 1 ? { v: 'nu' as const, m }", 'oracol', 'oracolul: marginea de jos a locașului cu 1 mm iertat')
o('P12', R, "    const dr = o.tip === 'buzunar' ? marginiDreapta(o) : null;", "    const dr = null;", 'oracol', 'oracolul: incrustația dreaptă ca orice buzunar')

SETURI = {
    'app': ['test/unit/cam.degajari.g9.test.ts'],
    'oracol': ['test/unit/cam.degajari.g9.test.ts', 'test/unit/cam.degajari.neprofil.test.ts'],
}
E2E = []
