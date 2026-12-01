# Lista de otrăvuri a feliei 3.Cu-1 (piesele Easy 3Draw la imprimantă, partea pură: treptele cu primul strat, consola între
# treptele vecine, benzile date feliatorului, piesa din trepte, așezarea pe pat; ADR 0342), 30.11.2026, alese de autor. Probele:
# `imprimanta.feliere.plase.test.ts` (pe hârtie), `model3d.vectori.bazin.test.ts` (cererea workerului) și verdictul celor 43
# de tipuri ale atelierului (`model3d.sectiuni.atelier.test.ts`, setul „atelier”). Plus un martor. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/model3d/sectiuni.ts'
C = 'src/model3d/consola.ts'
V = 'src/model3d/vectori.ts'
K = 'src/jobs/calculModel.ts'
T = 'src/cam/feliere/trepte.ts'
I = 'src/cam/feliere/index.ts'
P = 'src/cam/feliere/plase.ts'

o('M00', P, 'export const TOLERANTA_STRATURI = 1.5;', 'export const TOLERANTA_STRATURI = 1.5 ;', 'unit', 'martorul: un spațiu (trebuie să scape)')
o('P01', S, 'k === 0 ? zmin : zmin + h1 + (k - 1) * o.strat', 'k === 0 ? zmin : zmin + k * o.strat', 'unit', 'al doilea strat pornește de la strat, nu de la strat1')
o('P02', S, 'H <= h1 ? 1 : 1 + Math.ceil((H - h1) / o.strat - 1e-9)', 'Math.max(1, Math.ceil(H / o.strat - 1e-9))', 'unit',
  'numărul straturilor fără primul strat')
o('C01', C, '    if (u.arie - jos.arie <= EPS_ARIE) continue;\n    const larg', '    continue;\n    const larg', 'unit', 'nicio treaptă nu e consolă')
o('C02', C, 'const larg = o.largeste(jos.contururi, o.toleranta);', 'const larg = o.largeste(jos.contururi, 0);', 'unit', 'toleranța ignorată')
o('C03', C, 'z = sus.z0 + Math.min(o.strat, sus.z1 - sus.z0) / 2;', 'z = sus.z0;', 'unit', 'consola la baza stratului, nu pe mijloc')
o('C04', C, "const r = trepte(T, { strat: o.strat, ...(o.strat1 === undefined ? {} : { strat1: o.strat1 }) });",
  "const r = trepte(T, { strat: o.strat });", 'unit', 'treptePrint fără primul strat')
o('C05', C, '  return { ...r, consola: c.consola };', '  return r;', 'atelier', 'treptePrint fără consolă')
o('V01', V, "const r = trepte(T, { strat: o.strat, ...(o.strat1 === undefined ? {} : { strat1: o.strat1 }) });",
  "const r = trepte(T, { strat: o.strat });", 'unit', 'vectorii fără primul strat')
o('K01', K, "...(c.strat1 === undefined ? {} : { strat1: c.strat1 })", "...{}", 'unit', 'workerul pierde primul strat')
o('B01', T, 'const n = numarStraturi(b[i]!.z1 - z0, s);', 'const n = numarStraturi(b[i]!.z1, s);', 'unit', 'benzile cu z-ul plasei, nu de la masă')
o('B02', T, '      if (i === b.length - 1) break;\n', '', 'unit', 'fâșia de deasupra refuzată')
o('B03', T, 'regiuni.push(b[i]!.contururi); inceput.push(k); k = n + 1;', 'regiuni.push(b[i]!.contururi); inceput.push(k); k = n;', 'unit',
  'banda următoare pornește pe ultimul strat al celei de dedesubt')
o('B04', I, 'const b = p.benzi ? benziDate(p.benzi, s) :', 'const b = false ? benziDate(p.benzi!, s) :', 'unit', 'feliatorul ignoră benzile date')
o('L01', P, 'export const TOLERANTA_STRATURI = 1.5;', 'export const TOLERANTA_STRATURI = 2.5;', 'unit', 'toleranța de 2,5 straturi')
o('L02', P, "return { ok: false, motiv: 'consola', z: c.consola.z - prima.z0 };", "return { ok: false, motiv: 'consola', z: c.consola.z };", 'unit',
  'z-ul consolei de la plasă, nu de la masă')
o('L03', P, 'contururi: prima.contururi, inaltime: t[t.length - 1]!.z1 - prima.z0,', 'contururi: prima.contururi, inaltime: t[t.length - 1]!.z1,', 'unit',
  'înălțimea de la plasă, nu de la masă')
o('L04', P, "(s.brim === 'nu' ? 0 : 2 * s.latimeBrim) + 5", "(s.brim === 'nu' ? 0 : s.latimeBrim) + 5", 'unit', 'spațiul cu un singur brim')
o('L05', P, 'if (x > 0 && x + w > lat) {', 'if (false) {', 'unit', 'toate piesele pe un rând')
o('L06', P, 'const ox = (pat[0] - latime) / 2, oy = (pat[1] - adancime) / 2;', 'const ox = MARGINE_PAT, oy = MARGINE_PAT;', 'unit', 'grupul în colț, necentrat')
o('L07', P, 'const incape = latime <= lat + 1e-9 &&', 'const incape = true &&', 'unit', 'lățimea neverificată')
o('L08', P, 'x += w + spatiu;', 'x += w;', 'unit', 'piesele lipite, fără spațiu')

SETURI = {
    'unit': ['test/unit/imprimanta.feliere.plase.test.ts', 'test/unit/model3d.vectori.bazin.test.ts', 'test/unit/model3d.sectiuni.vectori.test.ts'],
    'atelier': ['test/unit/model3d.sectiuni.atelier.test.ts'],
}
for x in O:
    assert x['vechi'] != x['nou'], x['id']
