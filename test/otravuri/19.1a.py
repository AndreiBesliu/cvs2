# Lista de otrăvuri a feliei 19.1↑a (distanța exactă la contur și cele patru profiluri; ADR 0325 §1), 29.11.2026, alese de
# autor: arcele (centrul, sensul, baleiajul mic și mare, capetele), cubicele, regiunea par-impar, arborele de candidați,
# profilurile, limita și tangenta proprie (`src/relief/forme.ts`), prinse de `relief.forme.test.ts`. Plus un martor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/relief/forme.ts'

o('F00', F, "/** Celulele din regiune (1), par-impar, rând cu rând. */", "/** Celulele din regiune (1), par-impar, rând cu rând.  */", 'forme',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('F01', F, "  if (!l.mare) return ux * vy - uy * vx >= 0 && vx * wy - vy * wx >= 0;", "  if (!l.mare) return ux * vy - uy * vx >= 0 || vx * wy - vy * wx >= 0;", 'forme',
  'baleiajul unui arc mic citit ca „sau”: direcțiile din afara arcului dau distanța radială')
o('F02', F, "  return !(wx * vy - wy * vx > 0 && vx * uy - vy * ux > 0);", "  return wx * vy - wy * vx > 0 && vx * uy - vy * ux > 0;", 'forme',
  'arcul mare citit ca arcul mic dintre capete (complementul)')
o('F03', F, "        const [p, q] = beta > 0 ? [a, b] : [b, a];", "        const [p, q] = [a, b];", 'forme',
  'arcul orar nu mai e întors în trigonometric: baleiajul e celălalt')
o('F04', F, "        const cx = (a.x + b.x) / 2 - f * dy, cy = (a.y + b.y) / 2 + f * dx;", "        const cx = (a.x + b.x) / 2 + f * dy, cy = (a.y + b.y) / 2 - f * dx;", 'forme',
  'centrul arcului de cealaltă parte a coardei')
o('F05', F, "    return Math.sqrt(Math.min(ax * ax + ay * ay, bx * bx + by * by));", "    return Math.abs(rho - l.r);", 'forme',
  'în afara baleiajului, distanța radială la cerc în loc de capătul arcului (prea mică)')
o('F06', F, "      if ((xs.length - k) % 2 === 1) m[j * nx + i] = 1;", "      if ((xs.length - k) % 2 === 0) m[j * nx + i] = 1;", 'forme',
  'paritatea întoarsă: regiunea devine afara')
o('F07', F, "      const latura = q.y > p.y ? 1 : -1;", "      const latura = q.y > p.y ? -1 : 1;", 'forme',
  'bucățile arcelor pe partea greșită a centrului: tăieturile rândurilor greșite')
o('F08', F, "    const prag = min + 2 * h + 1e-9 * (1 + min + h);", "    const prag = min + 1e-9 * (1 + min + h);", 'forme',
  'arborele păstrează doar laturile cele mai apropiate de centrul blocului: cea mai apropiată de o celulă poate lipsi')
o('F09', F, "      const k = Math.max(1, Math.ceil(Math.sqrt((0.75 * M) / TOLERANTA_CUBICE)));", "      const k = Math.max(1, Math.ceil(Math.sqrt(M)));", 'forme',
  'cubicele aplatizate prea rar: abaterea trece de 0,001 mm')
o('F10', F, "    case 'rotunjit': { const r = p.raza, q = r - (d < r ? d : r); return (p.inaltime / r) * Math.sqrt(r * r - q * q); }",
  "    case 'rotunjit': { const r = p.raza, q = r - d; return (p.inaltime / r) * Math.sqrt(r * r - q * q); }", 'forme',
  'rotunjitul fără platou: peste raza racordării, rădăcina unui număr negativ')
o('F11', F, "  for (let k = 0; k < n; k++) { const v = d[k]!; if (v === v) { celule++; if (v > D) D = v; } }",
  "  for (let k = 0; k < n; k++) { const v = d[k]!; if (v === v) { celule++; if (v > D) D = 2 * v; } }", 'forme',
  'D, cea mai mare distanță, greșit: cupola nu mai ajunge la înălțimea ei în centru')
o('F12', F, "    valori[k] = z < lim ? z : lim;", "    valori[k] = z;", 'forme',
  'limita ignorată')
o('F13', F, "  const [s, c] = sinCosMic(((90 - alfa) * PI) / 180);\n  return c / s;", "  const [s, c] = sinCosMic(((90 - alfa) * PI) / 180);\n  return s / c;", 'forme',
  'peste 45°, tangenta complementului în loc de inversa ei')
o('F14', F, "    s = 1 / ((2 * k + 2) * (2 * k + 3)) * -x2 * s + 1;", "    s = 1 / ((2 * k + 1) * (2 * k + 3)) * -x2 * s + 1;", 'forme',
  'un coeficient greșit în seria sinusului')
o('F15', F, "    if (rho === 0) return l.r;", "    if (rho === 0) return 0;", 'forme',
  'centrul arcului la distanța 0 de el (centrul cercului e chiar centrul unei celule)')


# ---- Seturile ----
SETURI = {
    'forme': ['test/unit/relief.forme.test.ts'],
}
E2E = []
