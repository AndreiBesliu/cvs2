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
o('D02', LA, '    if (treceMarginea(a, b, alt) || inRegiune(', '    if (inRegiune(', 'u',
  'fără trecerile marginii, doar mijlocul corzilor')
o('D03', LA, '    if (treceMarginea(a, b, alt) || inRegiune({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, [alt])) return true;',
  '    if (treceMarginea(a, b, alt)) return true;', 'u', 'fără mijlocul corzilor (fanta de pe margine și calea toată înăuntru, nevăzute)')
o('D04', LA, '    n += traversariSegment(o, RIDICARE_RAZA, ra, rb, r) - traversariSegment(capat, RIDICARE_RAZA, ra, rb, r);',
  '    n += traversariSegment(o, RIDICARE_RAZA, ra, rb, r);', 'u', 'trecerile de dincolo de capătul coardei, numărate')
o('D05', LA, '  const rot = (u: Punct): Punct => ({ x: (u.x - p.x) * cos + (u.y - p.y) * sin, y: (u.y - p.y) * cos - (u.x - p.x) * sin });',
  '  const rot = (u: Punct): Punct => ({ x: (u.x - p.x) * cos + (u.y - p.y) * sin, y: (u.y - p.y) * cos + (u.x - p.x) * sin });', 'u',
  'rotirea greșită (alt sens)')
o('D06', LA, "    const r: Segment = s.tip === 'C' ? { tip: 'C', c1: rot(s.c1), c2: rot(s.c2) } : s;", '    const r: Segment = s;', 'u',
  'punctele de control ale cubicelor conturului, nerotite')
o('D07', LA, '  return n > 0;\n}', '  return n % 2 === 1;\n}', 'u', 'doar o trecere impară (traversarea, nevăzută)')
o('D08', LA, '      const m = Math.min(CORZI_MAXIM, Math.max(1, Math.ceil(Math.abs(k.baleiaj) / pas)));', '      const m = 1;', 'u',
  'arcul căii, doar coarda lui')
o('D09', LA, '      const m = Math.min(CORZI_MAXIM, Math.max(1, Math.ceil(Math.sqrt(M / (8 * ABATERE_COARDA)))));', '      const m = 1;', 'u',
  'cubica căii, doar coarda ei')
o('D10', LA, '        const w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t;',
  '        const w0 = u * u * u, w2 = 3 * u * u * t, w1 = 3 * u * t * t, w3 = t * t * t;', 'u', 'cubica căii, cu punctele de control inversate')
o('D11', LA, '  if (ultim) puncte.push(ultim.p);', '', 'u', 'fără ultimul vârf al căii')
o('D12', LA, '      ramas -= 1 + (candidat ? alt.varfuri.length * (deschisa ? 2 * puncte.length : 1) : 0);',
  '      ramas -= 1 + (candidat ? alt.varfuri.length : 0);', 'u', 'munca corzilor, în afara bugetului')
# Recenzia 47599617696: fanta pornită de pe margine (mijlocul corzii) și munca de două ori.
o('D13', LA, '    if (treceMarginea(a, b, alt) || inRegiune({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, [alt])) return true;',
  '    if (treceMarginea(a, b, alt) || inRegiune(a, [alt])) return true;', 'u',
  'primul capăt al corzii în locul mijlocului (ca înainte: fanta de pe latura de sus sau din dreapta, după ramă)')
o('D14', LA, '    if (treceMarginea(a, b, alt) || inRegiune({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, [alt])) return true;',
  '    if (treceMarginea(a, b, alt) || inRegiune(b, [alt])) return true;', 'u', 'al doilea capăt al corzii în locul mijlocului')
o('D15', LA, '  if (puncte.length === 1) return inRegiune(puncte[0]!, [alt]);\n', '', 'u', 'calea dintr-un singur punct nu e văzută')
o('D16', LA, '(deschisa ? 2 * puncte.length : 1)', '(deschisa ? puncte.length : 1)', 'u',
  'munca mijloacelor, în afara bugetului (doar trecerile)')

SETURI = {
    'u': ['test/unit/laser.test.ts'],
}
