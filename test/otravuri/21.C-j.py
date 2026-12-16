# Lista de otrăvuri a feliei 21.C↑j (ADR 0394, varianta b a lui 21.C↑i): urechea feliei tăiată la golul dintre insule. Cilindrul
# urechii ocrotește doar partea lui din gol (S \ I); pe insulă, freza lucrează ca fără urechi, afară de fâșia de lângă gol
# (`src/cam/urecheTaiata.ts`, `src/cam/reliefFinisare.ts`, `src/cam/job.ts`; setul „t”, distanța pe hârtie și față de o căutare
# densă, `urecheTaiata.test.ts`; setul „u”, programul feliei pe simulare, `felii.urechi.test.ts`). Plus un martor. J14–J20 sunt
# ale lui 21.C↑j-2 (recenzia lui 21.C↑j: golul de referință pe hârtie, marginea insulei tăiată exact la cilindru, bulge-ul
# uriaș, fără `Math.hypot`, proba inelului de la 22 pe tot discul); J21–J23, ale lui 21.C↑j-3 (a doua rundă: marginea lipită de
# latură, „e pe o insulă?” pe benzi, contururile feliilor doar linii; setul „p”, `felii.piese.test.ts`). Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
R = 'src/cam/reliefFinisare.ts'
U = 'src/cam/urecheTaiata.ts'

o('J00', U, 'export const PAS_URECHE_TAIATA = 0.05;', 'export const PAS_URECHE_TAIATA = 0.05;\nconst NEFOLOSIT_J = 1;', 'ut', 'martorul (trebuie să scape)')
o('J01', J, 'const taiat = alteleDisc.length > 0 ? urecheTaiata(ob, alteleDisc) : null;', 'const taiat = null;', 'u',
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
o('J09', U, 'const mx = (ax + bx) / 2 + (dy * beta) / 2, my = (ay + by) / 2 - (dx * beta) / 2;',
  'const mx = (ax + bx) / 2 - (dy * beta) / 2, my = (ay + by) / 2 + (dx * beta) / 2;', 't',
  'arcele întoarse (bulge-ul spre stânga): cilindrul și cercul insulei, greșite')
o('J10', U, 'const b2 = finit ? beta / (1 + Math.sqrt(1 + b2s)) :', 'const b2 = finit ? beta / 2 :', 't',
  'bulge-ul jumătăților greșit: arcele se abat de la cerc')
o('J11', U, 'mx = (dx + ex) / 2, my = (dy + ey) / 2;', 'mx = dx, my = dy;', 't', 'de Casteljau greșit: cubica insulei se abate de la curbă')
o('J12', R, 'ajunge = Number.isFinite(R) ? R + 3 * t.pas : Infinity;', 'ajunge = Number.isFinite(R) ? t.pas : Infinity;', 'u',
  'căutarea doar pe o bucată în jur: freza de pe insulă, lângă gol, nu mai vede urechea și taie în lemnul ei')
T_BUC = 'const t: [number, number] | null = d > re + jum ? null : d <= re - jum ? [0, 1] : parteInCilindru(px, py, qx, qy, ax, ay, bx, by, re);'
o('J13', U, '        const re = r + LIPIRE;', '        const re = r - 1 + LIPIRE;', 't',
  'insula văzută doar cu un milimetru înăuntrul cilindrului: o ureche abia intrată pe insulă rămâne întreagă')
o('J14', U, '    return k.maxX >= sx0 && k.minX <= sx1 && k.maxY >= sy0 && k.minY <= sy1;',
  '    return k.maxX >= sx0 && k.minX <= sx1 && k.maxY >= sy0 && k.minY <= sy1 && !(k.minX > sx0 && k.maxX < sx1 && k.minY > sy0 && k.maxY < sy1);', 't',
  'M04 a recenziei: un contur aflat cu totul în cutia cilindrului (golul rotund al unei insule) e uitat; distanța iese peste cea adevărată')
o('J15', U, T_BUC, 'const t: [number, number] | null = d <= re ? [0, 1] : null;', 't',
  'bucățile insulei după mijloc, d <= r (propunerea recenziei): pe o margine în zigzag mai deasă decât o bucată, golul dintre dinți se pierde, iar distanța iese cu 9 mm peste')
o('J16', U, T_BUC, 'const t: [number, number] | null = d <= re + h ? [0, 1] : null;', 't',
  'bucățile insulei după mijloc, d <= r + h (21.C↑j): marginea unei insule care îmbracă cilindrul pe dinafară intră; distanța iese cu 8 mm sub')
o('J17', U, '  if (c === 0 || (finit && c * (1 + b2s) <= h) || adancime > 40) { out.push(bx, by); return; }',
  '  if (c === 0 || !finit || c * (1 + b2s) <= h || adancime > 40) { out.push(bx, by); return; }', 't',
  'arcul cu bulge-ul uriaș (β² peste double) pus ca o singură coardă: insula nu mai intră în cilindru')
o('J18', U, '    if (f(m1) <= f(m2)) hi = m2; else lo = m1;', '    if (f(m1) >= f(m2)) hi = m2; else lo = m1;', 't',
  'împărțirea în trei caută maximul: bucățile care trec marginea cilindrului se pierd (zigzagul)')
o('J19', U, '  return Math.sqrt(dx * dx + dy * dy);', '  return Math.hypot(dx, dy);', 't',
  'Math.hypot în urechea tăiată: poate diferi între motoare (plasa pe sursă)')
o('J20', R, '      return Math.sqrt(ex * ex + ey * ey) <= u.raza && !peInsula(x, y);', '      return Math.sqrt(ex * ex + ey * ey) <= u.raza * 0.6 && !peInsula(x, y);', 'ut',
  'partea ocrotită mai îngustă lateral (60 % din rază): pe axele urechilor ține, pe marginile discului din gol freza coboară')

F = 'src/cam/feliiPiese.ts'
o('J21', U, 'const LIPIRE = 1e-6;', 'const LIPIRE = 0;', 't',
  'marginea insulei tăiată chiar la cilindru: o insulă lipită de latură din afară își pierde marginea, golul din spatele ei rămâne fără margine')
o('J22', U, '    for (let j = banda(jos[k]!), j1 = banda(sus[k]!); j <= j1; j++) benzi[j]!.push(k);',
  '    for (let j = banda(jos[k]!), j1 = banda(jos[k]!); j <= j1; j++) benzi[j]!.push(k);', 't',
  'indexul pe benzi pune fiecare segment doar în prima lui bandă: „e pe o insulă?” diferă de inRegiune')
o('J23', F, "varfuri: ct.varfuri.map((v) => ({ p: { x: v.p.x, y: v.p.y }, s: { tip: 'L' } })) },",
  "varfuri: ct.varfuri.map((v) => ({ p: { x: v.p.x, y: v.p.y }, s: { tip: 'C', c1: { x: v.p.x, y: v.p.y }, c2: { x: v.p.x, y: v.p.y } } })) },", 'p',
  'contururile feliilor cu cubice (drepte, dar nu linii): garanția „niciodată peste” a urechii tăiate nu mai e a lor')

SETURI = {
    't': ['test/unit/urecheTaiata.test.ts'],
    'u': ['test/unit/felii.urechi.test.ts'],
    'ut': ['test/unit/urecheTaiata.test.ts', 'test/unit/felii.urechi.test.ts'],
    'p': ['test/unit/felii.piese.test.ts'],
}
