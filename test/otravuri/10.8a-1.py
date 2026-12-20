# Lista de otrăvuri a feliei 10.8↑a-1 (chenarul vectorial, partea pură; ADR 0187), 20.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/model/chenar.ts'

o('M01', F, "if (parte === 'inauntru') return a < 0 ? inverseaza(c) : c;", "if (parte === 'inauntru') return a > 0 ? inverseaza(c) : c;", 'ch', 'înăuntru devine în afară')
o('M02', F, "  return parte === 'afara' ? inverseaza(c) : c;", "  return c;", 'ch', 'pe o cale deschisă, în afară rămâne în stânga')
o('M03', F, "if (1 - vmin * kappa <= 1e-9 || 1 - vmax * kappa <= 1e-9) return { ok: false, motiv: 'pliu' };", "if (1 - vmin * kappa <= -1 || 1 - vmax * kappa <= -1) return { ok: false, motiv: 'pliu' };", 'ch', 'pliul nu se mai refuză')
o('M04', F, "const nn = { x: -col.t.y, y: col.t.x }, f = s * (1 - v * col.kappa);", "const nn = { x: -col.t.y, y: col.t.x }, f = s;", 'ch', 'derivata fără curbură')
o('M05', F, "Math.max(1, Math.round(L / w))", "Math.max(1, Math.floor(L / w))", 'ch', 'numărul întins, rotunjit în jos')
o('M06', F, "const u0 = lat.t0 + i * pas + gol / 2;", "const u0 = lat.t0 + i * pas;", 'ch', 'golul nu se împarte la capete')
o('M07', F, "n = Math.floor(L / w + 1e-9);", "n = Math.ceil(L / w);", 'ch', 'lățimea păstrată, cu un motiv în plus')
o('M08', F, "export const INTINDERE_MAXIMA = 0.5;", "export const INTINDERE_MAXIMA = 0.6;", 'ch', 'întinderea până la +60 %')
o('M09', F, "        dupa = Math.max(dupa, dot(r, k.to));", "        dupa = Math.max(dupa, 0);", 'ch', 'latura de după colț nu pornește de la motivul de colț')
o('M10', F, "const d = o.parte === 'centru' ? o.decalaj : o.decalaj + hc / 2;", "const d = o.decalaj;", 'ch', 'motivul de colț centrat în vârf')
o('M11', F, "const rot = (phi - Math.sign(phi) * (Math.PI / 2)) / 2;", "const rot = phi / 2;", 'ch', 'motivul de colț rotit pe bisectoare (romb)')
o('M12', F, "const yb = o.parte === 'centru' ? (km.minY + km.maxY) / 2 : km.minY;", "const yb = km.minY;", 'ch', 'la centru, baza pe contur')
o('M13', F, "const col = laLungime(G, u0 + (w * s) / 2);", "const col = laLungime(G, u0);", 'ch', 'rigidul, așezat de la capătul lui')
o('M14', F, "if (Math.abs(Math.atan2(cruce(ti, to), dot(ti, to))) > prag) rez.push({ varf: j, ti, to });", "if (Math.abs(Math.atan2(cruce(ti, to), dot(ti, to))) >= 0) rez.push({ varf: j, ti, to });", 'ch', 'fiecare vârf e colț')
o('M15', F, "  if (!(L > 1e-9)) return { ok: false, motiv: 'colt' };", "  if (!(L > -1e9)) return { ok: false, motiv: 'colt' };", 'ch', 'colțurile fără loc nu se refuză')

SETURI = {
    'ch': ['test/unit/chenar.test.ts'],
}
E2E = []
