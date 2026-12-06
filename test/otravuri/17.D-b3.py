# Lista de otrăvuri a feliei 17.D↑b-3 (judecata căii deschise rescrisă, aceeași în ambele sensuri; recenzia 47614420078;
# ADR 0390 §4), 06.12.2026, alese de autor: atingerile coardei cu laturile (vârfurile pe dreaptă, trecerea), cu arcele
# (cercul, unghiul cu toleranța) și cu cubicele (bucățile monotone, rădăcina, cubica dreaptă), ordinea parametrilor, mijlocul
# fiecărei bucăți și depărtarea lui de margine, cutia coardei, calea dintr-un punct și munca în buget. Prinse de
# `laser.test.ts` (cu proba pe proprietăți). Plus un martor. Încă 1, pe oracolul Python (`export2d_laser.py`), dată de mână
# (docs/otravuri.md). Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LA = 'src/io/laser.ts'

o('E00', LA, 'const EPS_T = 1e-12;', 'const EPS_T = 1e-12;\nconst NEFOLOSIT_E = 1;', 'u', 'martorul (trebuie să scape)')
o('E01', LA, '''    if (peDreapta(a)) adauga(proiectie(a));
    if (peDreapta(b)) adauga(proiectie(b));
''', '', 'u', 'vârfurile de pe dreapta coardei, nevăzute (capetele bucăților coliniare)')
o('E02', LA, '        adauga(proiectie({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }));', '', 'u',
  'trecerea unei laturi, nevăzută')
o('E03', LA, '      if (Math.abs(lateral(k.centru)) > k.raza + PE_MARGINE) continue;', '      continue;', 'u',
  'arcele conturului, nevăzute')
o('E04', LA, '        if (rel <= Math.abs(k.baleiaj) + 1e-9 || rel >= doiPi - 1e-9) adauga(u);',
  '        if (rel <= Math.abs(k.baleiaj)) adauga(u);', 'u', 'unghiul pe arc, fără toleranță la capete')
o('E05', LA, '        adauga(proiectie(punct((s0 + s1) / 2)));', '', 'u', 'trecerea unei cubice, nevăzută')
o('E06', LA, '      const capete = [0, ...intoarceri(...h), 1];', '      const capete = [0, 1];', 'u',
  'cubica, fără bucățile monotone')
o('E07', LA, '    const t = [0, 1, ...at.t].sort((x, y) => x - y);', '    const t = [0, 1, ...at.t];', 'u',
  'parametrii nesortați')
o('E08', LA, '      const u = (t[i - 1]! + t[i]!) / 2;', '      const u = t[i - 1]!;', 'u',
  'capătul bucății în locul mijlocului (depinde de sens)')
o('E09', LA, '  const inauntru = (m: Punct): boolean => distantaLaContur(m, alt) > PE_MARGINE && inRegiune(m, [alt]);',
  '  const inauntru = (m: Punct): boolean => inRegiune(m, [alt]);', 'u', 'bucățile de pe margine, judecate ca înăuntru')
o('E10', LA, '''    if (Math.max(a.x, b.x) < cutie.minX || Math.min(a.x, b.x) > cutie.maxX
      || Math.max(a.y, b.y) < cutie.minY || Math.min(a.y, b.y) > cutie.maxY) continue;''',
  '''    if (Math.max(a.x, b.x) < cutie.minX || Math.min(a.x, b.x) > cutie.maxX
      || Math.max(a.y, b.y) < cutie.minY || Math.min(a.y, b.y) > cutie.maxY || k > 1) continue;''', 'u',
  'doar prima coardă e judecată')
o('E11', LA, '    buget.ramas -= at.munca;\n', '', 'u', 'munca atingerilor, în afara bugetului')
o('E12', LA, '      buget.ramas -= 2 * n;\n      if (buget.ramas < 0) return null;\n      const u',
  '      buget.ramas -= n;\n      if (buget.ramas < 0) return null;\n      const u', 'u', 'munca unei bucăți, pe jumătate')
o('E13', LA, '    if (--buget.ramas < 0) return null;', '    if (buget.ramas < 0) return null;', 'u',
  'coarda, în afara bugetului')
o('E14', LA, '    return buget.ramas < 0 ? null : inauntru(puncte[0]!);', '    return buget.ramas < 0 ? null : false;', 'u',
  'calea dintr-un singur punct nu e văzută')
o('E15', LA, '        for (const u of intoarceri(...px)) adauga(proiectie(punct(u)));\n        continue;',
  '        continue;', 'u', 'cubica dreaptă, fără capetele ei de-a lungul coardei')

SETURI = {
    'u': ['test/unit/laser.test.ts'],
}
