# Lista de otrăvuri a feliei 16.B↑e-3 (înălțimea scalată pe lățimea locală; ADR 0306 §4, precizarea din 30.11), aleasă de
# autor: felul înălțimii, distanța scalată, marginea de sus pe disc (ridicat și adâncit), e-ul punctelor (pasul, grila, sensul
# rotunjirii), axa (căutarea distanței), simplificarea profilului, inelele dintre −R și contur, fundul plat al pernei adâncite.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PR = 'src/cam/perna.ts'

o('S01', PR, "  const scalata = pr.inaltime === 'latime';", "  const scalata = false;", 'q', 'înălțimea scalată tăiată ca din distanță, pe tăcute')
o('S02', PR, "  return e <= 0 ? w : (w * sigma) / (sigma + e);", "  return e <= 0 ? w : sigma;", 'q', 'distanța nescalată: creasta unei părți înguste sub față')
o('S03', PR, "    ? (r: number): number => -adancimePernaScalata(sec, H, Infinity, 'ridicat', delta + r, Math.max(0, e - r))",
  "    ? (r: number): number => -adancimePernaScalata(sec, H, Infinity, 'ridicat', delta + r, e)", 'q',
  'ridicat: e-ul punctelor din disc luat cât al centrului: cota sub țintă spre axă')
o('S04', PR, "    : (r: number): number => -adancimePernaScalata(sec, H, Infinity, 'adancit', Math.max(0, delta - r), e + r);",
  "    : (r: number): number => -adancimePernaScalata(sec, H, Infinity, 'adancit', Math.max(0, delta - r), e);", 'q',
  'adâncit: e-ul punctelor din disc luat cât al centrului')
o('S05', PR, "        ? (q: Punct, pas: number): number => cotaGrila(Math.floor(Math.max(0, axa(q) - pas) / PAS_E))",
  "        ? (q: Punct, pas: number): number => cotaGrila(Math.ceil(Math.max(0, axa(q) - pas) / PAS_E))", 'q',
  'ridicat: e-ul rotunjit în sus la grilă: cota sub țintă între noduri')
o('S06', PR, "        ? (q: Punct, pas: number): number => cotaGrila(Math.floor(Math.max(0, axa(q) - pas) / PAS_E))",
  "        ? (q: Punct, _pas: number): number => cotaGrila(Math.floor(Math.max(0, axa(q)) / PAS_E))", 'q',
  'ridicat: e-ul punctului nemicșorat cu pasul: între puncte, cota sub țintă')
o('S07', PR, "        : (q: Punct, pas: number): number => cotaGrila(Math.ceil((axa(q) + pas) / PAS_E));",
  "        : (q: Punct, pas: number): number => cotaGrila(Math.floor((axa(q) + pas) / PAS_E));", 'q',
  'adâncit: e-ul rotunjit în jos la grilă')
o('S08', PR, "      if (m < jos || m > sus) break;", "      if (m > sus) break;", 'q', 'profilul simplificat trece pe sub puncte')
o('S09', PR, "      sus = Math.min(sus, (z[j]! + tol - z[k]!) / ds);", "      sus = Math.min(sus, (z[j]! + 1 - z[k]!) / ds);", 'q',
  'profilul simplificat la 1 mm peste puncte: perna rămâne netăiată')
o('S10', PR, "      if (!axa || (ridicat && x.d <= -R)) {", "      if (!axa || (ridicat && x.d <= 0)) {", 'q',
  'inelele dintre −R și contur cu cota pe distanță: freza sapă piciorul pernei scalate')
o('S11', PR, "      if (d <= c) { ultim = d; return d; }", "      if (true) { ultim = d; return d; }", 'q',
  'distanța la axă luată din căutarea scurtă și când nu găsește: e prea mare')
o('S12', PR, "  if (fp && !ridicat) {\n    avertismente.push(", "  if (fp && !ridicat) {\n    if (false) avertismente.push(", 'q',
  'perna adâncită scalată fără avertismentul fundului plat')
o('S13', PR, "  const dH = ridicat ? (scalata ? -R : distantaFund(p.scula, sec, H)) : 0;", "  const dH = ridicat ? (scalata ? 0 : distantaFund(p.scula, sec, H)) : 0;", 'q',
  'la înălțimea scalată, banda începe la contur: bucățile ei, cu cota pe distanță')

SETURI = {
    'q': ['test/unit/perna.scalata.test.ts'],
}
