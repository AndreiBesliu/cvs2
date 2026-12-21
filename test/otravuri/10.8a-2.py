# Lista de otrăvuri a feliei 10.8↑a-2 (reparațiile recenziei lui 10.8↑a-1, 50658796504; ADR 0187), 20.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/model/chenar.ts'
A = 'src/model/anvelopa.ts'

o('P01', F, "if (2 * vabs * Math.tan(alfa / 2) > o.toleranta) return { ok: false, motiv: 'varf' };", "if (2 * vabs * Math.tan(alfa / 2) > 1e9) return { ok: false, motiv: 'varf' };", 'ch', 'vârful sub unghiul colțurilor nu se mai refuză')
o('P02', F, "if (2 * vabs * Math.tan(alfa / 2) > o.toleranta) return { ok: false, motiv: 'varf' };", "if (alfa > 1e-12) return { ok: false, motiv: 'varf' };", 'ch', 'orice ruptură, oricât de mică, se refuză')
o('P03', F, "        if (g.s.tip === 'L') continue;\n        const N = g.s.tip === 'A' ? 1 : 256;", "        if (g.s.tip === 'L' || g.s.tip === 'A') continue;\n        const N = 256;", 'ch', 'pliul pe arce nu se mai caută')
o('P04', A, "  if (!(Math.hypot(d.x, d.y) > 1e-9 * scara)) d = derivataPe(g, t === 0 ? 1e-6 : 1 - 1e-6);", "  if (!(Math.hypot(d.x, d.y) > 1e-9 * scara)) d = { x: 1, y: 0 };", 'ch', 'tangenta nulă a capătului devine (1, 0) la colțuri')
o('P05', A, "    const t2 = t < 0.5 ? t + 1e-6 : t - 1e-6;\n", "    return { p, t: { x: 1, y: 0 }, kappa: 0 };\n    const t2 = t < 0.5 ? t + 1e-6 : t - 1e-6;\n", 'ch', 'tangenta nulă devine (1, 0) în harta îndoită')
o('P06', A, "  return l > 1e-15 ? (d.x * dd.y - d.y * dd.x) / (l * l * l) : 0;", "  return l > 1e-15 ? (d.y * dd.x - d.x * dd.y) / (l * l * l) : 0;", 'ch', 'curbura cu semnul întors')
o('P07', F, "const rot = (phi - Math.sign(phi) * (Math.PI / 2)) / 2;", "const rot = (phi + Math.sign(phi) * (Math.PI / 2)) / 2;", 'ch', 'colțul rotit cu (φ ± 90°) / 2 invers')
o('P08', F, "    // La „centru”, ca în afară: decalajul pozitiv depărtează motivul spre exterior, oricum ar fi desenat conturul.\n    return a > 0 ? inverseaza(c) : c;", "    if (parte === 'afara') return a > 0 ? inverseaza(c) : c;\n    return c;", 'ch', 'la centru, sensul desenării hotărăște partea decalajului')

SETURI = {
    'ch': ['test/unit/chenar.test.ts'],
}
E2E = []
