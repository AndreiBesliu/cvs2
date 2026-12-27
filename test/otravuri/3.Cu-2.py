# Lista de otrăvuri a feliei 3.Cu-2 („Din Easy 3Draw” la imprimantă: permisiunea `imprimanta`, serviciul `imprimanta.trimite`,
# piesele din plase, STL-ul celor refuzate, dialogul deschis pe ele; ADR 0342), 30.11.2026, alese de autor. Unitare: serviciul
# și catalogul (`extensii.imprimanta.test.ts`), piesele din plase (`imprimanta.feliere.plase.test.ts`), scriitorul STL
# (`model3d.vectori.bazin.test.ts`). E2E: `imprimanta.easy3draw.spec.ts` (extensia de probă `salut` trimite două piese).
# Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


I = 'src/extensii/imprimanta.ts'
P = 'src/extensii/pachet.ts'
L = 'src/cam/feliere/plase.ts'
W = 'src/model3d/stl.ts'
C = 'src/extensii/cadru.ts'
K = 'shared/cadruExtensie.ts'
A = 'src/app/App.tsx'
N = 'src/app/PanouImprimanta.tsx'
E = 'src/app/PieseEasy3Draw.tsx'
D = 'src/app/DialogDinDesen.tsx'

o('M00', I, "export const LIMITE_IMPRIMANTA = { piese: 50, bucati: 50, nume: 80, octeti: 64 * 1024 * 1024 } as const;",
  "export const LIMITE_IMPRIMANTA = { piese: 50, bucati: 50, nume: 80, octeti: 64 * 1024 * 1024 }  as const;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('S01', I, "  if (!permisiuni.includes('imprimanta')) return refuz('permisiune');\n", '', 'unit', 'fără permisiune, trimiterea primită')
o('S02', I, 'bucati < 1 || bucati > LIMITE_IMPRIMANTA.bucati', 'bucati < 0 || bucati > LIMITE_IMPRIMANTA.bucati', 'unit', 'zero bucăți primite')
o('S03', I, 'if (n.length === 0 || n.length > LIMITE_IMPRIMANTA.nume) return refuz(\'date\');', "if (n.length > LIMITE_IMPRIMANTA.nume) return refuz('date');", 'unit',
  'numele gol primit')
o('S04', I, '    if (octeti > LIMITE_IMPRIMANTA.octeti) return refuz(\'prea-mare\');\n', '', 'unit', 'fără plafonul octeților')
# S05 și E02, mutate în 3.Bu-13: plasele se citesc după ușă (`citeste`), iar fereastra Imprimanta se deschide după citire.
# S05 și E02, mutate în 3.Bu-14: plasele se verifică într-o funcție a lor (`verifica`), iar fereastra o arată carcasa (`arata`).
o('S05', I, "      if (!c.ok) return 'stricate';\n      piese.push({ nume: x.nume, bucati: x.bucati, plasa: c.T });",
  "      if (!c.ok) continue;\n      piese.push({ nume: x.nume, bucati: x.bucati, plasa: c.T });", 'unit', 'o plasă stricată sărită, nu refuzată')
o('S06', I, "  return r === null ? { ok: true, rezultat: 'deschis' } : refuz(r);", "  return { ok: true, rezultat: 'deschis' };", 'unit',
  'refuzul aplicației ascuns')
o('S07', I, 'const n = typeof nume === \'string\' ? nume.trim() : \'\';', "const n = typeof nume === 'string' ? nume : '';", 'unit', 'numele netăiat')
o('P01', P, "['masina', 'forme', 'imprimanta', 'cont', 'descarcari', 'stocare']", "['masina', 'forme', 'cont', 'descarcari', 'stocare']", 'unit',
  'permisiunea fără loc în „Ce poate face”')
o('D01', L, "const eticheta = x.bucati === 1 ? x.nume : `${x.nume} ${j + 1}`;", 'const eticheta = x.nume;', 'unit', 'bucățile fără număr')
o('D02', L, '      piese.push(r.piesa);\n      k++;', '      piese.push(r.piesa);', 'unit', 'numele de obiect repetate (EXCLUDE_OBJECT)')
o('D03', L, '''{ ...cine, motiv: 'eroare', detaliu: r.detaliu });
        return;''', '''{ ...cine, motiv: 'eroare', detaliu: r.detaliu });
        continue;''', 'unit', 'o piesă refuzată de câte ori are bucăți')
o('W01', W, 'let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;', 'let nx = uz * vy - uy * vz, ny = ux * vz - uz * vx, nz = uy * vx - ux * vy;',
  'unit', 'normalele întoarse')
o('W02', W, 'd.setUint32(80, n, true);', 'd.setUint32(80, 9 * n, true);', 'unit', 'numărul numerelor, nu al triunghiurilor')
o('E01', C, """          : serviciu === 'imprimanta'
          ? servesteImprimanta(""", """          : serviciu === 'imprimanta-nu'
          ? servesteImprimanta(""", 'e2e', 'cadrul nu servește imprimanta')
# E02, mutată în 3.Bu-9: dialogul pieselor se deschide prin ușa porții extensiilor.
# E02 mutată în 3.Bu-11 (ușa piesele judecă din nou starea: corpul ei are mai multe rânduri).
o('E02', A, "      setDeImprimat((x) => ({ piese, de, k: (x?.k ?? 0) + 1 }));\n", '', 'e2e', 'piesele primite, dar dialogul nu se deschide')
o('E03', N, "  useEffect(() => { if (e3dK > 0) { setDinDesen(false); setE3dDeschis(true); } }, [e3dK]);", '', 'e2e',
  'fereastra deschisă înaintea pieselor nu deschide dialogul')
o('E04', E, '          const verdict = rez === null ? \'taie\' : r === undefined ? \'bun\' : r.motiv;', "          const verdict = rez === null ? 'taie' : 'bun';",
  'e2e', 'verdictul pierdut')
o('E05', E, "new Blob([scrieStlBinar(p.plasa, `cvs2 ${nume}`)], { type: 'model/stl' })", "new Blob([p.plasa], { type: 'model/stl' })", 'e2e',
  'plasa dublă descărcată în locul STL-ului')
o('E06', D, "  const alese = easy3draw === null ? dinDesen : (e3d?.alese ?? FARA_PIESE);", '  const alese = dinDesen;', 'e2e', 'dialogul feliază desenul, nu piesele trimise')
o('E07', E, "      const r = await modelInBazin({ tip: 'vectori', plasa: p.plasa, asezare: {}, fel: 'trepte', strat: s.strat, strat1: s.strat1 });",
  "      const r = await modelInBazin({ tip: 'vectori', plasa: p.plasa, asezare: {}, fel: 'umbra', strat: s.strat, strat1: s.strat1 });", 'e2e',
  'umbra în locul treptelor (turnul întors trece drept prismă)')

SETURI = {
    'unit': ['test/unit/extensii.imprimanta.test.ts', 'test/unit/imprimanta.feliere.plase.test.ts', 'test/unit/model3d.vectori.bazin.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/imprimanta.easy3draw.spec.ts']
for x in O:
    assert x['vechi'] != x['nou'], x['id']
