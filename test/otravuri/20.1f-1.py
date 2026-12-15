# Lista de otrăvuri a feliei 20.1↑f-1 (oracolul zonelor 3D, ADR 0350 §6), 12.12.2026, alese de autor: fiecare strică o
# regulă a oracolului, iar proba lui pe hârtie (`zone3d.oracol.test.ts`) trebuie s-o prindă. Plus un martor. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


Z = 'test/oracles/zone3d.ts'

o('Z00', Z, "export type MargineZonaO = 'inauntru' | 'centru' | 'trece';", "export type MargineZonaO = 'inauntru' | 'centru' | 'trece' ;", 'unit',
  'martorul: un spațiu (trebuie să scape)')
o('Z01', Z, "  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));",
  "  const t = l2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / l2;", 'unit', 'distanța la dreapta, nu la segment')
o('Z02', Z, "  const t = (z.unghi * Math.PI) / 180, ux = Math.cos(t), uy = Math.sin(t), vx = -uy, vy = ux;",
  "  const t = (z.unghi * Math.PI) / 180, ux = Math.cos(t), uy = Math.sin(t), vx = uy, vy = ux;", 'unit', 'dreptunghiul rotit în oglindă')
o('Z03', Z, "      if ((a.y > y) !== (b.y > y) && x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)) in_ = !in_;",
  "      if ((a.y > y) !== (b.y > y) && x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)) in_ = true;", 'unit',
  'nonzero în loc de par-impar (gaura nu sare)')
o('Z04', Z, "  return inPoligoane(pol, x, y) ? -d : d;", "  return d;", 'unit', 'distanța fără semn')
o('Z05', Z, "  if (z.fel === 'contur') return distCelule(z, x, y) - z.d;", "  if (z.fel === 'contur') return distCelule(z, x, y);", 'unit',
  'conturul nelărgit cu d')
o('Z06', Z, "    d = Math.min(d, Math.hypot(Math.max(a, 0), Math.max(b, 0)));", "    d = Math.min(d, Math.max(a, b, 0));", 'unit',
  'distanța la pătrat după normă infinit')
o('Z07', Z, "    const rx = x - q.x, ry = y - q.y, a = Math.abs(rx * ux + ry * uy) - h, b = Math.abs(-rx * uy + ry * ux) - h;",
  "    const rx = x - q.x, ry = y - q.y, a = Math.abs(rx) - h, b = Math.abs(ry) - h;", 'unit', 'celulele nerotite')
o('Z08', Z, "  return distantaZonaO(z, x, y) <= (m === 'inauntru' ? -R : m === 'centru' ? 0 : R) + eps;",
  "  return distantaZonaO(z, x, y) <= (m === 'inauntru' ? 0 : m === 'centru' ? 0 : R) + eps;", 'unit', '„înăuntru” lasă discul să iasă')
o('Z09', Z, "  return distantaZonaO(z, x, y) <= (m === 'inauntru' ? -R : m === 'centru' ? 0 : R) + eps;",
  "  return distantaZonaO(z, x, y) <= (m === 'inauntru' ? -R : m === 'centru' ? 0 : 2 * R) + eps;", 'unit', '„trece” cu două raze')
o('Z10', Z, "  if (m === 'inauntru' && z.fel === 'contur') return discO(x, y, R).every((q) => distCelule(z, q.x, q.y) <= z.d + eps);", "",
  'unit', 'conturul „înăuntru” judecat doar după centru')
o('Z11', Z, "    if (b.rapida) continue;\n    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / pas));\n    // Capătul de început e capătul mutării dinainte, deja judecat dacă aceea a fost o tăiere.\n    for (let i = k > 1 && !a.rapida ? 1 : 0; i <= n; i++) {\n      const t = i / n, x = a.x + t * (b.x - a.x), y = a.y + t * (b.y - a.y), zz = a.z + t * (b.z - a.z);\n      if (!(zz < fata - eps)) continue;",
  "    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / pas));\n    // Capătul de început e capătul mutării dinainte, deja judecat dacă aceea a fost o tăiere.\n    for (let i = k > 1 && !a.rapida ? 1 : 0; i <= n; i++) {\n      const t = i / n, x = a.x + t * (b.x - a.x), y = a.y + t * (b.y - a.y), zz = a.z + t * (b.z - a.z);\n      if (!(zz < fata - eps)) continue;",
  'unit', 'rapidele judecate ca tăieri')
o('Z12', Z, "      if (!(zz < fata - eps)) continue;", "", 'unit', 'mutările în aer judecate')
o('Z13', Z, "      if (zz < nivel - eps && gol(x, y) && (rau === null || nivel - zz > rau.cu)) rau = { x, y, z: zz, cu: nivel - zz };",
  "      if (zz < nivel - eps && (rau === null || nivel - zz > rau.cu)) rau = { x, y, z: zz, cu: nivel - zz };", 'unit',
  'nivelul judecat și deasupra modelului')
o('Z14', Z, "      if (z.fel !== 'tot' && !discO(x, y, R + strans).every((q) => permisO(z, m, R, q.x, q.y))) continue;", "", 'unit',
  'acoperirea judecă și coloanele de lângă margine')
o('Z15', Z, "      const k = j * cuZona.nx + i, d = cuZona.H[k]! - faraZona.H[k]!;", "      const k = j * cuZona.nx + i, d = faraZona.H[k]! - cuZona.H[k]!;",
  'unit', 'acoperirea cu semnul întors')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/zone3d.oracol.test.ts'],
}
