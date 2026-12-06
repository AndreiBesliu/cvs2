# Lista de otrăvuri a feliei 17.D↑a-2 (reparațiile din recenzia 47577853477; ADR 0390, „Reparațiile din recenzia
# 47577853477”), 05.12.2026, alese de autor: stratul după adâncime (prin foaie, egalitatea, gaura incrustației, buzunarul prin
# foaie, grosimea foii), ordinea tăierii (adâncimea căilor deschise, egalitățile, rezerva peste buget). Prinse de `laser.test.ts`.
# Plus un martor. Încă 3, pe oracolul Python (`export2d_laser.py`), date de mână (docs/otravuri.md). Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LA = 'src/io/laser.ts'

o('A00', LA, 'export const BUGET_LASER = 20_000_000;', 'export const BUGET_LASER = 20_000_000;\nconst NEFOLOSIT_A = 1;', 'u', 'martorul (trebuie să scape)')
o('A01', LA, '  const prin = o.adancime >= grosime - EPS_FOAIE;', '  const prin = true;', 'u', 'adâncimea ignorată: orice profil taie')
o('A02', LA, '  const prin = o.adancime >= grosime - EPS_FOAIE;', '  const prin = o.adancime > grosime;', 'u',
  'cât foaia nu e prin foaie')
# A03, A04 și A09, mutate pe 06.12 pe felurile din 17.D↑b (`felLaser`; grosimea, și în `rezumatLaser`).
o('A03', LA, "    case 'buzunar': return prin || esteGaura(o) ? 'buzunar-prin' : 'buzunar';", "    case 'buzunar': return prin ? 'buzunar-prin' : 'buzunar';", 'u',
  'gaura incrustației puțin scrisă, gravată')
o('A04', LA, "    case 'buzunar': return prin || esteGaura(o) ? 'buzunar-prin' : 'buzunar';", "    case 'buzunar': return 'buzunar';", 'u',
  'buzunarul prin foaie gravat')
o('A05', LA, '    for (const [j, alt] of p ? contururi.entries() : []) {', '    for (const [j, alt] of p && c.inchis ? contururi.entries() : []) {', 'u',
  'calea deschisă fără adâncime (ca înainte)')
o('A06', LA, '      if (ramas < 0) return indici.sort((x, y) => arie(x) - arie(y) || x - y);', '      if (ramas < 0) return indici;', 'u',
  'peste buget, ordinea documentului')
o('A07', LA, '      if (ramas < 0) return indici.sort((x, y) => arie(x) - arie(y) || x - y);',
  '      if (ramas < 0) return indici.sort((x, y) => arie(y) - arie(x) || x - y);', 'u', 'peste buget, cele mari întâi')
o('A08', LA, '  return indici.sort((x, y) => adancimi[y]! - adancimi[x]! || x - y);', '  return indici.sort((x, y) => adancimi[y]! - adancimi[x]! || y - x);', 'u',
  'la aceeași adâncime, ordinea întoarsă')
o('A09', LA, '  const grosime = doc.foi[indexFoaie]?.stoc.grosime ?? 0;\n  const strat = (o: Operatie | undefined): StratLaser | null => stratLaser(o, grosime, schimbari);',
  '  const grosime = 18;\n  const strat = (o: Operatie | undefined): StratLaser | null => stratLaser(o, grosime, schimbari);', 'u', 'grosimea foii nu e a foii')
# A10, mutată pe 06.12 pe judecata din 17.D↑a-3 (`taieIn` pentru căile deschise).
o('A10', LA, '      if (candidat && (deschisa ? taieIn(puncte, alt) : inRegiune(p!, [alt]))) a++;', '      if (candidat) a++;', 'u',
  'cutia ia locul includerii exacte')

SETURI = {
    'u': ['test/unit/laser.test.ts'],
}
