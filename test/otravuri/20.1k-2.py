# Lista de otrăvuri a feliei 20.1↑k-2 (relieful făcut din model, exact: câmpul `conservativ`, documentul v47; ADR 0350,
# „Implementarea (20.1↑k-2)”; linia 3D), 15.12.2026, alese de autor. Plus un martor. Se rulează cu `scripts/otravuri.py`,
# dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


D = 'src/relief/dala.ts'
S = 'src/relief/strat.ts'
W = 'src/jobs/calculRelief.ts'
E = 'src/cam/reliefElement.ts'
M = 'src/model/straturiRelief.ts'
G = 'src/model/migrari.ts'
C = 'src/model/schemaDocument.ts'
R = 'src/app/reliefDinModel.ts'
P = 'src/app/StraturiRelief.tsx'

o('M00', M, "export type CitireRelief =", "export type  CitireRelief =", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('M01', D, "(sus ? Math.ceil : Math.round)((v - m) / p)", "Math.round((v - m) / p)", 'unit', 'cuantizarea în sus ignorată')
o('M02', S, "cuantizeaza(valoriDala(valori, nx, ny, ti, tj), sus)", "cuantizeaza(valoriDala(valori, nx, ny, ti, tj))", 'unit', 'stratul din grilă nu trimite `sus`')
o('M03', W, "return dinValori(c.valori, g, undefined, undefined, true);", "return dinValori(c.valori, g);", 'unit', 'conversia cuantizează la cel mai apropiat cod')
o('M04', M, "if (vizibile.length === 1 && cons[0]!.mod === 'aduna') return { fel: 'conservativ' };", "if (cons[0]!.mod === 'aduna') return { fel: 'conservativ' };", 'unit', 'amestecul citit ca modelul')
o('M05', M, "if (vizibile.length === 1 && cons[0]!.mod === 'aduna') return { fel: 'conservativ' };", "if (vizibile.length === 1) return { fel: 'conservativ' };", 'unit', 'orice mod citit ca modelul')
o('M06', M, "cons = vizibile.filter((st) => st.conservativ === true);", "cons = forma.straturi.filter((st) => st.conservativ === true);", 'unit', 'un strat conservativ ascuns schimbă citirea')
o('M07', M, "const cod = fara.length > 0 ? 'amestec' : cons.length > 1 ? 'multe' : 'mod';", "const cod = cons.length > 1 ? 'multe' : fara.length > 0 ? 'amestec' : 'mod';", 'unit', 'motivul amestecului luat drept două straturi')
o('M08', E, "  if (citire.fel === 'refuz') return { ok: false, motiv: `${r.idLume}: ${motivCitire(citire)}` };\n", "", 'unit', 'lucrarea nu refuză amestecul (cade pe citirea interpolată)')
o('M09', E, "r: { nx: r.forma.nx, ny: r.forma.ny, celula: r.forma.celula * s, z, conservativ: true, m:", "r: { nx: r.forma.nx, ny: r.forma.ny, celula: r.forma.celula * s, z, m:", 'unit', 'stratul conservativ citit interpolat')
o('M10', E, "if (compus[k] !== compus[k]) { compus[k] = 0; gol[k] = 1; }", "if (compus[k] !== compus[k]) { compus[k] = 0; }", 'unit', 'golul stratului conservativ pierdut')
o('M16', E, "if (compus[k] !== compus[k]) { compus[k] = 0; gol[k] = 1; }", "if (compus[k] !== compus[k]) { gol[k] = 1; }", 'unit', 'celulele fără valoare rămân NaN în compus (nu planul zero)')
o('M17', 'src/model3d/inRelief.ts', "r[k] = x === x ? susFloat32(x * s) : NaN;", "r[k] = x === x ? x * s : NaN;", 'unit', 'conversia rotunjește la cel mai apropiat Float32')
o('M11', M, "const { reteta: _r, conservativ: _c, ...rest } = s;", "const { reteta: _r, ...rest } = s;", 'unit', 'o operație nu scoate câmpul')
o('M12', G, "          if (ob(st) && Object.hasOwn(st, 'conservativ')) {", "          if (false) {", 'unit', 'un v46 cu `conservativ` migrat pe tăcute')
o('M13', C, "  conservativ: v.optional(v.literal(true)),", "  conservativ: v.optional(v.boolean()),", 'unit', '`conservativ: false` primit de ușă')
o('M14', R, "vizibil: true, conservativ: true }]", "vizibil: true }]", 'e2e', 'conversia nu pune câmpul')
o('M15', P, "      {citire.fel === 'refuz' && (", "      {false && (", 'e2e', 'panoul nu spune refuzul')

SETURI = {
    'unit': [
        'test/unit/relief.conservativ.test.ts', 'test/unit/model3d.inRelief.program.test.ts', 'test/unit/relief.zero.test.ts',
        'test/unit/document.v47.oracol.test.ts', 'test/unit/documente.aur.test.ts', 'test/unit/model3d.inRelief.test.ts',
        'test/unit/relief.dinGrila.test.ts',
    ],
}
E2E = ['test/e2e/model3d.relief.spec.ts']
