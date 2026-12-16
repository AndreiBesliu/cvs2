# Lista de otrăvuri a feliei 21.C↑l-3 (reparațiile recenziei lui 21.C↑l-2, ADR 0394; linia 3D): contururile cu mai multe
# profile se numără o dată (`faraDubluri`, în `src/cam/insuleUrechi.ts`, și la construcția lui `contururiPiesei`, în
# `src/cam/job.ts`), iar un profil exterior pus chiar pe gol nu e inelul. Seturile: „u” (`felii.urechi.test.ts`), „i”
# (`insuleUrechi.test.ts`, pe hârtie). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
M = 'src/cam/insuleUrechi.ts'

o('P00', M, 'export function faraDubluri<', 'const NEFOLOSIT_P = 1;\nexport function faraDubluri<', 'i',
  'martorul (trebuie să scape)')
o('P01', M, '    if (ale.has(k)) return false;', '    if (ale.has(k) && false) return false;', 'i',
  'contururile cu două profile numărate de două ori în regula inelului: regiunea se întoarce')
o('P02', J, '    const contururiPiesei = faraDubluri(taieturi.flatMap(', '    const contururiPiesei = (taieturi.flatMap(', 'u',
  'contururile piesei cu dubluri: la urechile de afară, un inel cu două profile se numără de două ori, iar avertismentul urechilor '
  'spune lemn care nu rămâne (programul iese același; recenzia lui 21.C↑l-3, constatarea 2)')
o('P03', M, '  const tin = ext.filter((x) => cheie(x.c) !== cheieGol && inauntru(gol, x.c));',
  '  const tin = ext.filter((x) => inauntru(gol, x.c));', 'i',
  'un profil exterior pus chiar pe gol luat drept inelul')

SETURI = {
    'u': ['test/unit/felii.urechi.test.ts'],
    'i': ['test/unit/insuleUrechi.test.ts'],
}
