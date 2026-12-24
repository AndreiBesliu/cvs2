# Lista de otrăvuri a feliei 21.C↑c-3 (ADR 0394 §4): vederile pe z′. Relieful (workerul: desenul, analiza, dalele modelului
# vederii 3D; cheile desenului și ale dalelor; cererile), modelul 3D (previzualizarea de pe planșă, cu golul transparent;
# cheia desenului; cererea; câmpul ferestrei în vederea 3D). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FF = 'src/model/fereastraFelie.ts'
RM = 'src/relief/model.ts'
CR = 'src/jobs/calculRelief.ts'
MR = 'src/app/modelRelief.ts'
RD = 'src/app/reliefDesen.ts'
RC = 'src/app/reliefDesenCalcul.ts'
CM = 'src/jobs/calculModel.ts'
MD = 'src/app/modelDesen.ts'
MC = 'src/app/modelDesenCalcul.ts'
MV = 'src/app/modelVedere3d.ts'
V = 'src/app/Vedere3D.tsx'

o('C00', FF, 'export type FereastraFelie', 'const NEFOLOSIT_C = 1;\nexport type FereastraFelie', 'r', 'martorul (trebuie să scape)')
o('C01', RM, '  if (felie) aplicaFelie(c, felie);\n', '', 'r', 'dalele modelului reliefului, fără fereastra feliei')
o('C02', CR, 'c.k, t, c.felie));', 'c.k, t));', 'r', 'cererea `model` nu duce felia la dală')
o('C03', CR, '  if (!(compus instanceof Float32Array)) return compus;\n  if (c.felie) aplicaFelie(compus, c.felie);\n  const k = factorReducere',
  '  if (!(compus instanceof Float32Array)) return compus;\n  const k = factorReducere', 'a', 'desenul reliefului, pe compusul întreg')
# 3.Bs (23.12): mutată pe codul de azi (786f26c93, 19.1↑j: acoperirea straturilor se socotește o dată, în `acoperireStraturi`)
o('C04', CR, '  const n = c.nx * c.ny, compus = compune(n, straturi);\n  if (c.felie) aplicaFelie(compus, c.felie);\n',
  '  const n = c.nx * c.ny, compus = compune(n, straturi);\n', 'a', 'numerele analizei, pe compusul întreg')
o('C05', MR, '    chei.push(JSON.stringify(felie ? [parti, [felie.jos, felie.sus]] : parti));', '    chei.push(JSON.stringify(parti));', 'r',
  'cheile dalelor fără felie (o altă felie nu reface nimic)')
o('C06', MR, "    tip: 'model', nx: f.nx, ny: f.ny, k, dale, ...(f.felie ? { felie: { jos: f.felie.jos, sus: f.felie.sus } } : {}),",
  "    tip: 'model', nx: f.nx, ny: f.ny, k, dale,", 'r', 'încărcarea nu trimite felia workerului')
o('C07', MR, 'chei = cheiModel(straturi, tx * ty, f.felie);', 'chei = cheiModel(straturi, tx * ty);', 'r',
  'încărcarea socotește cheile fără felie (dalele întregului rămân)')
o('C08', RD, '  return JSON.stringify(f.felie ? [...grila, [f.felie.jos, f.felie.sus]] : grila);', '  return JSON.stringify(grila);', 'd',
  'cheia desenului reliefului fără felie (planșa arată desenul întregului)')
o('C09', RC, '  return f.felie ? { felie: { jos: f.felie.jos, sus: f.felie.sus } } : {};', '  return {};', 'd',
  'cererile desenului și ale analizei fără felie')
o('C10', CM, '    const v = fe ? Float32Array.from(f.v, (x) => (x === x ? zFelie(x, fe) : NaN)) : f.v;', '    const v = f.v;', 'm',
  'previzualizarea modelului, pe câmpul întreg')
o('C11', CM, '(x) => (x === x ? zFelie(x, fe) : NaN)', '(x) => zFelie(x, fe)', 'm', 'golul previzualizării unei felii, la 0 (opac)')
o('C12', MC, "  const felie = f.felie ? { felie: { jos: f.felie.jos, sus: f.felie.sus } } : {};", '  const felie = {};', 'v',
  'cererea previzualizării fără felie')
o('C13', MD, '  return JSON.stringify(f.felie ? [f.retea, f.asezare, f.celula, [f.felie.jos, f.felie.sus]] : [f.retea, f.asezare, f.celula]);',
  '  return JSON.stringify([f.retea, f.asezare, f.celula]);', 'v', 'cheia desenului modelului fără felie')
o('C14', MV, '  return felie ? { nx: c.nx, ny: c.ny, v: fereastraFelie(c.v, felie) } : c;', '  return c;', 'v', 'câmpul vederii 3D fără fereastră')
o('H01', V, '    const x = texturaCampModel(campFelie(c.camp, f.felie), s, g?.maxim || 4096);',
  '    const x = texturaCampModel(c.camp, s, g?.maxim || 4096);', 'e2e', 'vederea 3D a unei felii arată modelul întreg')

SETURI = {
    'r': ['test/unit/relief.model.test.ts'],
    'a': ['test/unit/relief.analiza.test.ts'],
    'd': ['test/unit/relief.desen.test.ts'],
    'm': ['test/unit/model3d.nucleu.test.ts'],
    'v': ['test/unit/model3d.vedere.test.ts'],
}
E2E = ['test/e2e/felii.spec.ts']
