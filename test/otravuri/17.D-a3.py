# Lista de otrăvuri a feliei 17.D↑a-3 (fanta din margine, recenzia 47585778322; ADR 0390 §4, precizarea din 17.D↑a-3),
# 06.12.2026, alese de autor: candidații căii deschise (cutia ei), trecerea marginii pe corzi (rotirea, diferența dintre capete,
# paritatea), mijlocul corzii (calea toată înăuntru și fanta pornită de pe margine, recenzia 47599617696), calea dintr-un singur
# punct, corzile arcelor și ale cubicelor (numărul, formula, capătul căii) și munca lor în buget. Prinse de `laser.test.ts`.
# Plus un martor. Încă 3, pe oracolul Python (`export2d_laser.py`), date de mână (docs/otravuri.md). Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LA = 'src/io/laser.ts'

o('D00', LA, 'const CORZI_MAXIM = 4096;', 'const CORZI_MAXIM = 4096;\nconst NEFOLOSIT_D = 1;', 'u', 'martorul (trebuie să scape)')
o('D01', LA, '        && (deschisa ? seSuprapun(cutii[i]!, b) : p!.x >= b.minX && p!.x <= b.maxX && p!.y >= b.minY && p!.y <= b.maxY);',
  '        && (p!.x >= b.minX && p!.x <= b.maxX && p!.y >= b.minY && p!.y <= b.maxY);', 'u',
  'candidații căii, după primul vârf (ca înainte)')
o('D08', LA, '      const m = Math.min(CORZI_MAXIM, Math.max(1, Math.ceil(Math.abs(k.baleiaj) / pas)));', '      const m = 1;', 'u',
  'arcul căii, doar coarda lui')
o('D09', LA, '      const m = Math.min(CORZI_MAXIM, Math.max(1, Math.ceil(Math.sqrt(M / (8 * ABATERE_COARDA)))));', '      const m = 1;', 'u',
  'cubica căii, doar coarda ei')
o('D10', LA, '        const w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t;',
  '        const w0 = u * u * u, w2 = 3 * u * u * t, w1 = 3 * u * t * t, w3 = t * t * t;', 'u', 'cubica căii, cu punctele de control inversate')
o('D11', LA, '  if (ultim) puncte.push(ultim.p);', '', 'u', 'fără ultimul vârf al căii')
# D02–D07 și D12–D16 țineau de trecerea pe raza ridicată și de punctele de probă ale coardei (17.D↑a-3, 17.D↑a-4), scoase
# odată cu judecata rescrisă în 17.D↑b-3 (recenzia 47614420078): otrăvurile ei sunt în `17.D-b3.py`.

SETURI = {
    'u': ['test/unit/laser.test.ts'],
}
