# Lista de otrăvuri a feliei 21.C↑j (ADR 0394, varianta b a lui 21.C↑i): urechea feliei tăiată la golul dintre insule. Cilindrul
# urechii ocrotește doar partea lui din gol (S \ I); pe insulă, freza lucrează ca fără urechi, afară de fâșia de lângă gol
# (`src/cam/urecheTaiata.ts`, `src/cam/reliefFinisare.ts`, `src/cam/job.ts`; setul „t”, distanța pe hârtie și față de o căutare
# densă, `urecheTaiata.test.ts`; setul „u”, programul feliei pe simulare, `felii.urechi.test.ts`). Plus un martor. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
R = 'src/cam/reliefFinisare.ts'
U = 'src/cam/urecheTaiata.ts'

o('J00', U, 'export const PAS_URECHE_TAIATA = 0.05;', 'export const PAS_URECHE_TAIATA = 0.05;\nconst NEFOLOSIT_J = 1;', 'ut', 'martorul (trebuie să scape)')
o('J01', J, 'const taiat = altele.length > 0 ? urecheTaiata(ob, altele) : null;', 'const taiat = null;', 'u',
  'nicio ureche tăiată: pe inelul de la 22, discul ține lemnul la vârful urechii peste inel')
o('J02', R, 'if (!peInsula(cx + ((sx - cx) * u.raza) / d, cy + ((sy - cy) * u.raza) / d)) return w0;', 'if (!peInsula(cx, cy)) return w0;', 't',
  'punctul cel mai apropiat luat pe segmentul urechii, nu pe cilindru: distanța cilindrului întreg, în fața insulei')
o('J03', R, 'if (!peInsula(cx + ((sx - cx) * u.raza) / d, cy + ((sy - cy) * u.raza) / d)) return w0;',
  'if (peInsula(cx + ((sx - cx) * u.raza) / d, cy + ((sy - cy) * u.raza) / d)) return w0;', 't',
  'scurtătura întoarsă: în fața insulei, distanța cilindrului întreg')
o('J04', R, '    if (inGol(ax, ay) || inGol(bx, by)) return 0;\n', '', 't',
  'fără capetele în gol: un segment tot în gol primește distanța până la marginea lui, iar freza coboară acolo')
o('J05', R, 'return Math.max(w0, dmin - 2 * t.pas);', 'return Math.max(w0, dmin + t.pas);', 't',
  'distanța peste cea adevărată: freza intră în lemnul urechii din gol')
o('J06', R, 'return Math.max(w0, dmin - 2 * t.pas);', 'return Math.max(w0, dmin);', 't',
  'fără marja bucăților: lângă trecerea dintre cilindru și insulă, distanța poate trece cu o jumătate de bucată de cea adevărată')
o('J07', U, '      if (peInsula((px + qx) / 2, (py + qy) / 2)) cuprinde(px, py, qx, qy);\n      else bucati.push(px, py, qx, qy);',
  '      if (peInsula((px + qx) / 2, (py + qy) / 2)) cuprinde(px, py, qx, qy);\n      bucati.push(px, py, qx, qy);', 't',
  'marginea cilindrului de pe insulă ținută: pe insulă, distanța e tot a cilindrului')
o('J08', U, '      if (peInsula((px + qx) / 2, (py + qy) / 2)) cuprinde(px, py, qx, qy);\n      else bucati.push(px, py, qx, qy);',
  '      if (!peInsula((px + qx) / 2, (py + qy) / 2)) bucati.push(px, py, qx, qy);', 't',
  'cutia fără marginea cilindrului de pe insulă: un punct al insulei din afara marginii ei din cilindru e luat drept gol')
o('J09', U, 'const mx = (ax + bx) / 2 + (dy * beta) / 2, my = (ay + by) / 2 - (dx * beta) / 2,',
  'const mx = (ax + bx) / 2 - (dy * beta) / 2, my = (ay + by) / 2 + (dx * beta) / 2,', 't',
  'arcele întoarse (bulge-ul spre stânga): cilindrul și cercul insulei, greșite')
o('J10', U, 'b2 = beta / (1 + Math.sqrt(1 + beta * beta));', 'b2 = beta / 2;', 't',
  'bulge-ul jumătăților greșit: arcele se abat de la cerc')
o('J11', U, 'mx = (dx + ex) / 2, my = (dy + ey) / 2;', 'mx = dx, my = dy;', 't', 'de Casteljau greșit: cubica insulei se abate de la curbă')
o('J12', R, 'ajunge = Number.isFinite(R) ? R + 3 * t.pas : Infinity;', 'ajunge = Number.isFinite(R) ? t.pas : Infinity;', 'u',
  'căutarea doar pe o bucată în jur: freza de pe insulă, lângă gol, nu mai vede urechea și taie în lemnul ei')
o('J13', U, '        if (d <= r) { taie = true; cuprinde(px, py, qx, qy); }', '        if (d <= r - 1) { taie = true; cuprinde(px, py, qx, qy); }', 't',
  'insula văzută doar cu un milimetru înăuntrul cilindrului: o ureche abia intrată pe insulă rămâne întreagă')

SETURI = {
    't': ['test/unit/urecheTaiata.test.ts'],
    'u': ['test/unit/felii.urechi.test.ts'],
    'ut': ['test/unit/urecheTaiata.test.ts', 'test/unit/felii.urechi.test.ts'],
}
