# Lista de otrăvuri a feliei 17.D↑d-1 (feliile pe Z ale laserului, pure; ADR 0390 §5, precizarea din 06.12), alese de autor:
# adâncimea (podeaua, semnul), numărul feliilor (pragul la jumătate), pragul inclus, inelul de afară, șaua, interpolarea pe
# latură, unirea vârfurilor coliniare și a celor duble, conturul fără arie, matricea și oglindirea. Prinse de
# `feliiZ.test.ts` (setul „u”), cu valorile pe hârtie și proprietatea pe grile la întâmplare. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FZ = 'src/io/feliiZ.ts'

o('D00', FZ, 'export type FeliaZ =', 'const NEFOLOSIT_D = 1;\nexport type FeliaZ =', 'u', 'martorul (trebuie să scape)')
o('D01', FZ, '      const v = Math.min(podea, Math.max(0, -g.z[j * nx + i]!));', '      const v = Math.max(0, -g.z[j * nx + i]!);', 'u',
  'podeaua nu mai taie adâncimea')
o('D02', FZ, '      const v = Math.min(podea, Math.max(0, -g.z[j * nx + i]!));', '      const v = Math.min(podea, Math.max(0, g.z[j * nx + i]!));', 'u',
  'adâncimea cu semnul greșit (deasupra feței)')
o('D03', FZ, '  const K = dmax >= pas / 2 ? Math.floor(dmax / pas + 0.5) : 0;', '  const K = Math.floor(dmax / pas);', 'u',
  'numărul feliilor rotunjit în jos, nu la jumătate')
o('D04', FZ, '    const prag = (k - 0.5) * pas;', '    const prag = k * pas;', 'u', 'pragul la capătul pasului, nu la jumătate')
o('D05', FZ, '  const inn = (i: number, j: number): boolean => d[j * W + i]! >= prag;', '  const inn = (i: number, j: number): boolean => d[j * W + i]! > prag;', 'u',
  'pragul exclus (un platou chiar la prag nu mai intră în felie)')
o('D06', FZ, '  // Adâncimile, cu inelul de afară: (nx + 2) × (ny + 2), indicele (i + 1, j + 1).\n  const W = nx + 2, H = ny + 2;', '  // Adâncimile, cu inelul de afară: (nx + 2) × (ny + 2), indicele (i + 1, j + 1).\n  const W = nx + 1, H = ny + 1;', 'u', 'fără inelul de afară: contururi deschise sau greșite')
o('D07', FZ, '          leaga(laturi[e]!, laturi[centru ? (e + 1) % 4 : (e + 3) % 4]!);', '          leaga(laturi[e]!, laturi[centru ? (e + 3) % 4 : (e + 1) % 4]!);', 'u',
  'șaua întoarsă (unite peste medie, despărțite sub ea)')
# 3.Bs (23.12): mutată pe codul de azi (fbf646370: `izolinii` ia și centrele fără valoare, −∞, cu vârful la mijloc; restul, interpolat)
o('D08', FZ, '    const t = a === -Infinity || b === -Infinity ? 0.5 : (prag - a) / (b - a);', '    const t = 0.5;', 'u',
  'vârful la mijlocul laturii, nu la interpolarea pragului')
o('D09', FZ, '    return vert ? { x: (i - 0.5) * s, y: (j - 0.5 + t) * s } : { x: (i - 0.5 + t) * s, y: (j - 0.5) * s };',
  '    return vert ? { x: (i - 0.5) * s, y: (j - 0.5 + t) * s } : { x: (i + 0.5 - t) * s, y: (j - 0.5) * s };', 'u',
  'interpolarea pe orizontală măsurată de la celălalt capăt')
o('D10', FZ, "        if ((ux === 0 && uy === 0) || (Math.abs(ux * wy - uy * wx) <= tol && ux * wx + uy * wy > 0)) { schimbat = true; continue; }",
  "        if (ux === 0 && uy === 0) { schimbat = true; continue; }", 'u', 'vârfurile coliniare nu se mai unesc')
o('D11', FZ, '    if (p.length < 3) continue;', '', 'u', 'un contur fără arie (un centru chiar la prag) iese, gol')
o('D12', FZ, '    if (contururi.length === 0) break;\n', '', 'u', 'o felie fără contururi iese')
o('D13', FZ, '    const lume = p.map((q) => ({ x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f }));',
  '    const lume = p.map((q) => ({ x: m.a * q.x + m.b * q.y + m.e, y: m.c * q.x + m.d * q.y + m.f }));', 'u', 'matricea transpusă')
o('D14', FZ, '    if (oglinda) lume.reverse();\n', '', 'u', 'după oglindire, conturul de afară orar')
o('D15', FZ, "  if (!(pas > 0) || !Number.isFinite(pas)) throw new RangeError(`pasul feliilor trebuie să fie pozitiv și finit (${pas})`);",
  "  if (!(pas > 0)) throw new RangeError(`pasul feliilor trebuie să fie pozitiv și finit (${pas})`);", 'u', 'pasul infinit trece')

SETURI = {
    'u': ['test/unit/feliiZ.test.ts'],
}
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): D06.
