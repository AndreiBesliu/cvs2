# Lista de otrăvuri a feliei 17.D↑d-3 (partea feliilor din fișa plăcii 17; ADR 0390 §5), alese de autor: proba plăcii
# (`placa17.felii.test.ts`) trebuie să prindă o greșeală a feliilor pe drumul aplicației (pragul, adâncimea din planul zero,
# interpolarea, ordinea straturilor, culorile) și o greșeală a generatorului (pâlnia, pasul), față de valorile de pe hârtie
# scrise în probă și de fișierele de aur. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FZ = 'src/io/feliiZ.ts'
RE = 'src/cam/reliefElement.ts'
V = 'src/io/vectori.ts'
L = 'src/io/laser.ts'
G = 'test/placi/placa-17/felii.ts'

o('P00', G, 'export const PAS_FELII = 0.25;', 'const NEFOLOSIT_P = 1;\nexport const PAS_FELII = 0.25;', 'u', 'martorul (trebuie să scape)')
o('P01', FZ, '    const prag = (k - 0.5) * pas;', '    const prag = k * pas;', 'u', 'pragul la capătul pasului')
o('P02', FZ, '    const t = a === -Infinity || b === -Infinity ? 0.5 : (prag - a) / (b - a);', '    const t = 0.5;', 'u', 'vârful la mijlocul laturii')
o('P03', RE, '  const dz = planZero !== undefined ? -planZero : -(Number.isFinite(max) ? max : 0);\n  const m = r.matrice, s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));',
  '  const dz = planZero !== undefined ? -planZero : 0;\n  const m = r.matrice, s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));', 'u', 'fără planul zero, vârful reliefului nu mai e la față')
o('P04', V, "    if (s === 'GRAVARE') rez.push(...felii);", "    if (s === 'TAIERE') rez.push(...felii);", 'u', 'feliile după tăiere')
o('P05', L, '  return PALETA_FELII.filter((c) => !ale.has(c.toLowerCase()));', "  return ['#ff0000', ...PALETA_FELII];", 'u',
  'prima felie, roșie (culoarea tăierii)')
o('P06', G, '  return PALNIE.adancime * Math.min(1, r / PALNIE.raza);', '  return PALNIE.adancime * Math.min(1, r / 14);', 'u',
  'generatorul: pâlnia cu altă rază decât cea din fișă')
o('P07', G, 'export const PAS_FELII = 0.25;', 'export const PAS_FELII = 0.3;', 'u', 'generatorul: alt pas decât cel din fișă')

SETURI = {
    'u': ['test/unit/placa17.felii.test.ts'],
}
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): P03.
