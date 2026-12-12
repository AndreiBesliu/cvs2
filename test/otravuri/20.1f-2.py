# Lista de otrăvuri a feliei 20.1↑f-2 (zonele finisării și degroșării, în lucrare; ADR 0350 §6), 12.12.2026, alese de autor.
# Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ZR = 'src/cam/zonaRelief.ts'
RF = 'src/cam/reliefFinisare.ts'

o('Y00', ZR, "const EPS = 1e-12;", "const EPS =  1e-12;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('Y01', ZR, "  return m === 'inauntru' ? -R : m === 'centru' ? 0 : R;", "  return m === 'inauntru' ? 0 : m === 'centru' ? 0 : R;", 'unit',
  '„înăuntru” lasă discul frezei să iasă')
o('Y02', ZR, "  return m === 'inauntru' ? -R : m === 'centru' ? 0 : R;", "  return m === 'inauntru' ? -R : m === 'centru' ? 0 : 2 * R;", 'unit',
  '„trece” cu două raze')
o('Y03', ZR, "    lo = Math.min(lo, (-B - s) / d2); hi = Math.max(hi, (-B + s) / d2);", "    lo = Math.min(lo, -B / d2); hi = Math.max(hi, -B / d2);", 'unit',
  'discurile capsulei, reduse la un punct')
o('Y04', ZR, "    if (t1 >= t0) { lo = Math.min(lo, t0); hi = Math.max(hi, t1); }", "", 'unit', 'capsula fără dreptunghiul dintre capete')
o('Y05', ZR, "    if (ult && a <= ult[1]) ult[1] = Math.max(ult[1], b);", "    if (ult && a <= ult[1]) ult[1] = b;", 'unit',
  'reuniunea pierde capătul unui interval cuprins')
o('Y06', ZR, "      if ((y2 > ay) !== (y1 > ay) && ax < x2 + ((ay - y2) / (y1 - y2)) * (x1 - x2)) inA = !inA;", "", 'unit',
  'începutul liniei luat mereu afară')
o('Y07', ZR, "      if ((s1 > 0) === (s2 > 0)) continue;", "      if ((s1 >= 0) === (s2 >= 0)) continue;", 'unit',
  'vârful de pe linie numărat de două ori (sau deloc)')
o('Y08', ZR, "  if (Math.abs(e) < EPS) return ins;", "  if (Math.abs(e) < EPS) return [[0, 1]];", 'unit', 'la „centru”, tot segmentul permis')
o('Y09', ZR, "  if (e > 0) return uneste([...ins, ...cu]);", "  if (e > 0) return ins;", 'unit', 'lărgirea (trece, conturul) ignorată')
o('Y10', ZR, "      if (c0 > de) out.push([de, c0]);", "", 'unit', 'strângerea scoate și bucata dinaintea capsulei')
o('Y11', ZR, "      de = Math.max(de, c1);", "", 'unit', 'strângerea nu scoate capsulele')
o('Y12', ZR, "    if (k < iv.length && iv[k]![0] <= t + 1e-12) unde[q] = k;", "    if (k < iv.length) unde[q] = k;", 'unit',
  'un punct dintre intervale luat înăuntru')
o('Y13', ZR, "    while (j + 1 < N && unde[j + 1] === unde[q]) j++;", "    while (j + 1 < N && unde[j + 1] !== -1) j++;", 'unit',
  'două puncte din intervale diferite rămân legate (peste gaură)')
o('Y14', ZR, "      if (!P(i, j - 1)) pune(i, j, i + 1, j);", "      if (j > 0 && !P(i, j - 1)) pune(i, j, i + 1, j);", 'unit',
  'silueta fără latura de jos a grilei')
o('Y15', ZR, "        if ((bi - ai) * (cj - bj) - (bj - aj) * (ci - bi) === 0) continue;", "        if ((bi - ai) * (cj - bj) - (bj - aj) * (ci - bi) !== 0) continue;",
  'unit', 'silueta păstrează doar vârfurile coliniare')
o('Y16', RF, "  if (!o.zona) return miscariTreceri(plan, toate, cota);", "  if (o.zona || !o.zona) return miscariTreceri(plan, toate, cota);", 'unit',
  'zona ignorată')
o('Y17', RF, "    return !o.zona || segmentPermis(o.zona, o.freza.raza, a.x, a.y, b.x, b.y);", "    return true;", 'unit',
  'legătura la adâncime trece peste gaura zonei')
o('Y18', RF, "  if (inZona.length === 0) {", "  if (inZona.length < 0) {", 'unit', 'zona goală fără avertisment')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/zonaRelief.test.ts'],
}
