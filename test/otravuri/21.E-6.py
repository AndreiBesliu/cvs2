# Lista de otrăvuri a feliei 21.E↑-6 (după recenzia lui 21.E↑-5; ADR 0380 §2, granițele), 02.01.2027, alese de autor: suprapunerea
# arcului (de jos, recenzia: banda arcului cu 1 · zero trecea de toate probele; și de sus), iertarea din corpusul razelor de arc
# (M12 al recenziei: centrat, u tăiat la 0 dincolo de marginea profilului, prinsă doar de prag), distanța de dincolo de capăt
# socotită din capătul laturii (laturile lungi lângă origine), în `src/relief/vectori.ts`, și piciorul pe latură în oracol
# (`test/oracles/reliefVectori.ts`). Prinse de `relief.vectori.granite.test.ts`. Plus un martor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/relief/vectori.ts'
OR = 'test/oracles/reliefVectori.ts'

o('J00', V, "            // Regula vecinei doar dincolo de rotunjire: o celulă chiar pe normala unui capăt (sb = 0, calculat ± rotunjire) e a benzii.",
  "            // Regula vecinei doar dincolo de rotunjire:  o celulă chiar pe normala unui capăt (sb = 0, calculat ± rotunjire) e a benzii.", 'granite',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')

# ---- Suprapunerea arcului ----
o('J01', V, "              const z = zonaArc(l, vx, vy, ovl);", "              const z = zonaArc(l, vx, vy, zero);", 'granite',
  'banda arcului cu suprapunerea de 1 · zero (M9 al recenziei): arcul cu capătul drept la 2,5 rotunjiri lasă coloana goală')
o('J02', V, "              const z = zonaArc(l, vx, vy, ovl);", "              const z = zonaArc(l, vx, vy, 1.5 * ovl);", 'granite',
  'banda arcului cu suprapunerea de 6 · zero: arcul cu capătul drept la 5,5 rotunjiri umple coloana')

# ---- Iertarea din corpusul razelor de arc ----
o('J03', V, "    const u = o.asezare === 'mijloc' ? W / 2 - sd :", "    const u = o.asezare === 'mijloc' ? Math.max(0, W / 2 - sd) :", 'granite',
  'centrat, dincolo de marginea profilului, u = 0 (M12 al recenziei: mii de celule pline, h = 0, unde oracolul e gol)')

# ---- Distanța de dincolo de capăt, din capătul laturii ----
o('J04', V, "sb = ex * ix + ey * iy, cr", "sb = px * ix + py * iy - LUNG[li]!, cr", 'granite',
  'dincolo de capăt, socotit din începutul îndepărtat (la 30 000 mm, celule pe normala capătului goale)')
o('J05', V, "sa = px * ix + py * iy, sb", "sa = ex * ix + ey * iy + LUNG[li]!, sb", 'granite',
  'dincolo de început, socotit din capătul îndepărtat (calea întoarsă: celule pe normala începutului goale)')
o('J06', OR, "    const [x, y] = sb > 0 ? [b.bx, b.by] : sa < 0 ? [b.ax, b.ay] : -sb < sa ? [b.bx + sb * tx, b.by + sb * ty] : [b.ax + sa * tx, b.ay + sa * ty];",
  "    const [x, y] = sb > 0 ? [b.bx, b.by] : sa < 0 ? [b.ax, b.ay] : [b.ax + sa * tx, b.ay + sa * ty];", 'granite',
  'oracolul: piciorul pe latură mereu din început (la o latură lungă, greșește cu mai mult decât rotunjirea)')
o('J07', OR, "    return { x, y, t: [tx, ty], d: Math.hypot(px - x, py - y), capat: sb > 0 ? 1 : sa < 0 ? -1 : 0 };",
  "    return { x, y, t: [tx, ty], d: Math.hypot(px - x, py - y), capat: sb > 0 ? 1 : 0 };", 'granite',
  'oracolul: înaintea începutului nu mai e „înaintea începutului” (vecina de dinainte nu mai hotărăște partea)')


# ---- Seturile ----
SETURI = {
    'granite': ['test/unit/relief.vectori.granite.test.ts'],
}
