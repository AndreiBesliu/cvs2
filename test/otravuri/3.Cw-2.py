# Lista de otrăvuri a feliei 3.Cw-2 (golul nu iese din formă; piesele de dinainte, octet cu octet; ADR 0343, precizarea din
# 06.12.2026), alese de autor: bucățile golului dintre celule judecate în material (fâșiile, nodurile, cutiile), grila deasă
# folosită doar când e o bucată tăiată, tuburile și știfturile mici doar pe bucățile unite, și două mutații care nu schimbă
# geometria, ci doar octeții (prinse doar de amprentele lui 18.58.0 și 18.59.0). Plus un martor. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'

o('M00', LG, '    const d = P.joc_lateral + P.perete - e.joc;', '    const d = P.joc_lateral + P.perete - e.joc ;', 'gol',
  'martorul: un spațiu (trebuie să scape)')
# --- bucățile golului dintre celule, judecate în material
o('C01', LG, ' || distMargineLinf(c.map(([x, y]): P2 => [(x - cx) / a, (y - cy) / b]), [0, 0]) >= 1 - 1e-9;', ' || true;', 'gol',
  'nicio bucată judecată: golul trece peste orice fantă (ca în 18.59.0)')
o('C02', LG, '        return xb < u[0] || xa > v[0] || yb < u[1] || ya > v[1] || distMargineLinf',
  '        return xa < u[0] || xa > v[0] || yb < u[1] || ya > v[1] || distMargineLinf', 'gol',
  'cutia conturului judecată greșit: o gaură mică din fâșie e sărită')
o('C03', LG, '[(x - cx) / a, (y - cy) / b]), [0, 0])', '[(x - cx) / b, (y - cy) / a]), [0, 0])', 'gol',
  'bucata judecată întoarsă (3 × 5 în loc de 5 × 3)')
o('C04', LG, 'inMaterial(ox + s * (i + 1) - d, oy + s * j + d, ox + s * (i + 1) + d, oy + s * (j + 1) - d)',
  'inMaterial(ox + s * (i + 1) - d, oy + s * j + 3, ox + s * (i + 1) + d, oy + s * (j + 1) - 3)', 'gol',
  'doar mijlocul fâșiei dintre două celule una lângă alta e judecat')
o('C05', LG, '      if (are(i + 1, j) && inMaterial(ox + s * (i + 1) - d, oy + s * j + d, ox + s * (i + 1) + d, oy + s * (j + 1) - d)) oriz.add(cheie(i, j));',
  '      if (are(i + 1, j)) oriz.add(cheie(i, j));', 'gol', 'celulele una lângă alta, unite oricum')
o('C06', LG, '      if (are(i, j + 1) && inMaterial(ox + s * i + d, oy + s * (j + 1) - d, ox + s * (i + 1) - d, oy + s * (j + 1) + d)) vert.add(cheie(i, j));',
  '      if (are(i, j + 1)) vert.add(cheie(i, j));', 'gol', 'celulele una peste alta, unite oricum')
o('C07', LG, ' &&\n          inMaterial(ox + s * a - d, oy + s * b - d, ox + s * a + d, oy + s * b + d)) noduri.add(cheie(a, b));',
  ') noduri.add(cheie(a, b));', 'gol', 'nodul unit fără să fie judecat (tubul peste gaura din nod)')
# --- golul: drumul de azi sau grila deasă
o('C08', LG, '    if (oriz.size + vert.size === perechi && noduri.size === patru) {', '    if (true) {', 'gol',
  'mereu golul de azi, și cu bucăți tăiate')
o('C09', LG, '    if (oriz.size + vert.size === perechi && noduri.size === patru) {', '    if (false) {', 'gol',
  'mereu grila deasă (același gol, alt vârf de pornire la celulele în diagonală)')
o('C10', LG, '(k % 2 === 0 ? d : s - d)', '(k % 2 === 0 ? d : s - 2 * d)', 'gol', 'grila deasă cu colțurile greșite')
o('C11', LG, 'sub.push([2 * a! - 1, 2 * b! - 1]);', 'sub.push([2 * a! - 1, 2 * b!]);', 'gol',
  'nodul unit lipsă din golul grilei dese (stâlp sub tub)')
# --- tuburile și știfturile mici, doar pe bucățile unite
o('C12', LG, '      if (tuburi.has(cheie(a, b)) || !noduri.has(cheie(a, b))) continue;',
  '      if (tuburi.has(cheie(a, b)) || !(are(a - 1, b - 1) && are(a, b - 1) && are(a - 1, b) && are(a, b))) continue;', 'gol',
  'tub în orice nod al patru celule (și peste gaura din nod)')
o('C13', LG, "      if (oriz.has(cheie(i, j)) && !tuburi.has(cheie(i + 1, j)) && !tuburi.has(cheie(i + 1, j + 1))) tri.push(",
  "      if (are(i + 1, j) && !tuburi.has(cheie(i + 1, j)) && !tuburi.has(cheie(i + 1, j + 1))) tri.push(", 'gol',
  'știftul mic și între celulele despărțite de perete (în fantă)')
o('C14', LG, "      if (vert.has(cheie(i, j)) && !tuburi.has(cheie(i, j + 1)) && !tuburi.has(cheie(i + 1, j + 1))) tri.push(",
  "      if (are(i, j + 1) && !tuburi.has(cheie(i, j + 1)) && !tuburi.has(cheie(i + 1, j + 1))) tri.push(", 'gol',
  'știftul mic și între celulele una peste alta despărțite de perete')
# --- piesele de dinainte, octet cu octet: aceeași geometrie, alți octeți (doar amprentele le prind)
o('L01', LG, 'ale[i]!.map(c => cerc(c[0], c[1], rl))', 'ale[i]!.slice().reverse().map(c => cerc(c[0], c[1], rl))', 'gol',
  'cu locașuri: locașurile în altă ordine (aceeași piesă, alți octeți față de 18.58.0)')
o('L02', LG, '      if (!ale[i]!.length) { tri.push(...prismaGauri(q, gauri, 0, h)); return; }',
  '      if (!ale[i]!.length) { tri.push(...prismaGauri([...q.slice(1), q[0]!], gauri, 0, h)); return; }', 'gol',
  'plină: conturul pornit din al doilea vârf (aceeași piesă, alți octeți față de 18.58.0)')

SETURI = {
    'gol': ['test/unit/trenulet.fundGolForma.test.ts', 'test/unit/trenulet.prinderi.test.ts', 'test/unit/trenulet.locasuriForma.test.ts',
            'test/unit/trenulet.stifturiForma.test.ts'],
}
for x in O:
    assert x['vechi'] != x['nou'], x['id']
