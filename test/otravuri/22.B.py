# Lista de otrăvuri a liniei 22.B↑ (îmbinările reliefului și anvelopa pe relief; ADR 0382), 26.12.2026, alese de autor:
# oglindirea, decuparea (dreaptă, teșită), îmbinarea spre contur (profilurile), trecerea (ponderea, golurile), refuzurile
# (`src/relief/imbinari.ts`); aplatizarea ghidurilor, ordinea lor, fâșia pe lungime și pe X, inversa biliniară, pliul, citirea
# sursei și normalele relieful pe vector (`src/relief/anvelopaRelief.ts`); cererea workerului (`src/jobs/calculRelief.ts`); căile
# și ponderile din aplicație (`src/app/reliefImbinari.ts`) și butonul din panou (`ImbinariRelief.tsx`); din 22.B↑-2, și
# suprapunerea fâșiei, reperele trecerii, plafonul înălțimii, pasul pe trecere al finisării; din 22.B↑-3, tura întreagă și
# marja suprapunerii; din 22.B↑-4 și 22.B↑-5, capetele căii, ghidurile închise și punctele nefinite; din 22.B↑-6, căile închise,
# treptele turii pe vector, capătul trecut, motivele și aplatizarea cubicei; din 22.B↑-7, sensul desenat al treptei a treia și
# al inelelor aproape închise, treptele căii închise cu latura scurtă, motivul capetelor cinstit și numărătoarea căilor. Prinse de `relief.imbinari.test.ts`,
# `relief.anvelopa.test.ts`, `relief.anvelopa.tura.test.ts`, `relief.imbinari.aplicatie.test.ts`, `relief.imbinari.taiat.test.ts`, `relief.forma.strat.test.ts` și, în aplicația construită,
# de `relief.imbinari.spec.ts`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


I = 'src/relief/imbinari.ts'
A = 'src/relief/anvelopaRelief.ts'
C = 'src/jobs/calculRelief.ts'
R = 'src/app/reliefImbinari.ts'
P = 'src/app/ImbinariRelief.tsx'

o('B00', I, "/** Stratul oglindit față de mijlocul grilei `g`, în direcția `d`. */", "/** Stratul oglindit față de mijlocul grilei `g`, în direcția `d`.  */", 'imbinari',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
# Oglindirea
o('B01', I, "if (d === 'stanga-dreapta') { if (2 * i >= nx) si = nx - 1 - i; }", "if (d === 'stanga-dreapta') { if (2 * i > nx) si = nx - 1 - i; }", 'imbinari',
  'stânga peste dreapta lasă prima coloană din dreapta neatinsă')
# B02 era întâi `2 * i < nx` (26.12): echivalentă, fiindcă diferă doar pe coloana din mijloc a unei laturi impare, care se
# oglindește în ea însăși (si = nx − 1 − i = i); acum o coloană de la mijlocul unei laturi pare rămâne neoglindită.
o('B02', I, "else if (d === 'dreapta-stanga') { if (2 * i < nx - 1) si = nx - 1 - i; }", "else if (d === 'dreapta-stanga') { if (2 * i < nx - 2) si = nx - 1 - i; }", 'imbinari',
  'dreapta peste stânga lasă neoglindită coloana de lângă mijloc')
o('B03', I, "      else if (2 * j < ny - 1) sj = ny - 1 - j;", "      else if (2 * j < ny - 1) sj = ny - 2 - j;", 'imbinari', 'sus peste jos, oglinda mutată cu un rând')
# Decuparea și îmbinarea spre contur
o('B04', I, "    const lim = dk * tan;", "    const lim = dk / tan;", 'imbinari', 'teșitura cu cot α în loc de tan α')
o('B05', I, "    out[k] = z > lim ? lim : z < -lim ? -lim : z;", "    out[k] = z > lim ? lim : z;", 'imbinari', 'teșitura nu ține valorile negative')
o('B06', I, "    if (tan === null) { out[k] = z; continue; }", "    if (tan === null) { out[k] = 0; continue; }", 'imbinari', 'marginea dreaptă pune înăuntru planul zero')
o('B07', I, "if (dk !== dk || z !== z) { out[k] = NaN; continue; }", "if (z !== z) { out[k] = NaN; continue; }", 'imbinari', 'decuparea nu golește în afara regiunii')
o('B08', I, "h + (z - h) * profilImbinare(p, dk >= w ? 1 : dk / w)", "h + (z - h) * profilImbinare(p, dk / w)", 'imbinari', 'banda netăiată la 1 (profilul crește dincolo de ea)')
o('B09', I, "  if (p === 'lin') return t * t * (3 - 2 * t);", "  if (p === 'lin') return t * t;", 'imbinari', 'profilul lin fără termenul cub')
o('B10', I, "  const u = 1 - t;\n  return Math.sqrt(1 - u * u);", "  const u = 1 - t;\n  return Math.sqrt(1 - u);", 'imbinari', 'rotunjitul fără pătrat')
o('B11', I, "out[k] = dk !== dk || z !== z ? z : h", "out[k] = dk !== dk ? z : z !== z ? h : h", 'imbinari', 'golul înăuntru umplut cu înălțimea conturului')
o('B12', I, "return o.margine === 'dreapta' || (finit(o.unghi) && o.unghi > 0 && o.unghi < 90) ? null", "return o.margine === 'dreapta' || (finit(o.unghi) && o.unghi >= 0 && o.unghi < 90) ? null", 'imbinari',
  'unghiul de 0° primit')
o('B13', I, "      if (!d.some((x) => x === x)) return", "      if (false) return", 'imbinari', 'regiunea fără celule nu se refuză')
# Trecerea
o('B14', I, "    const t0 = t[k] ?? 0, w = profil === 'lin' ? t0 * t0 * (3 - 2 * t0) : t0;", "    const t0 = t[k] ?? 0, w = profil === 'lin' ? t0 * t0 * (3 - 2 * t0) : 1 - t0;", 'imbinari',
  'trecerea liniară, cu ponderea întoarsă')
o('B15', I, "    out[k] = w * (za === za ? za : 0) + (1 - w) * (zb === zb ? zb : 0);", "    out[k] = w * za + (1 - w) * (zb === zb ? zb : 0);", 'imbinari', 'golul stratului ales nu se ia 0')
o('B16', I, "    if (za !== za && zb !== zb) { out[k] = NaN; continue; }", "    if (za !== za || zb !== zb) { out[k] = NaN; continue; }", 'imbinari', 'golul unuia golește trecerea')
o('B17', I, "      if (!b || b.length !== v.length) return", "      if (false) return", 'imbinari', 'trecerea fără al doilea strat')
# Anvelopa: aplatizarea, ordinea, fâșia
o('B20', A, "  const m = { x: (a.x + b.x) / 2 + (beta / 2) * dy, y: (a.y + b.y) / 2 - (beta / 2) * dx };", "  const m = { x: (a.x + b.x) / 2 - (beta / 2) * dy, y: (a.y + b.y) / 2 + (beta / 2) * dx };", 'anvelopa',
  'mijlocul arcului de partea cealaltă a corzii')
o('B21', A, "  const b2 = beta / (1 + Math.sqrt(1 + beta * beta));", "  const b2 = beta / 2;", 'anvelopa', 'bulge-ul jumătății aproximat cu β / 2')
o('B22', A, "(laCoarda(p1, p0, p3) <= tol && laCoarda(p2, p0, p3) <= tol)", "(laCoarda(p1, p0, p3) <= 100 * tol && laCoarda(p2, p0, p3) <= 100 * tol)", 'anvelopa',
  'cubica aplatizată de 100 de ori mai grosier')
o('B23', A, "    return z.x < a.x - 1e-9 || (Math.abs(z.x - a.x) <= 1e-9 && z.y < a.y) ? p.reverse() : p;", "    return p;", 'anvelopa',
  'ghidul scris de la dreapta la stânga nu se întoarce')
o('B24', A, "  else [sus, jos] = mediaY(pa, lungimi(pa)) <= mediaY(pb, lungimi(pb)) ? [pb, pa] : [pa, pb];", "  else [sus, jos] = [pb, pa];", 'anvelopa',
  'jos și sus după ordinea alegerii, nu după media lui y')
o('B25', A, "    for (let i = 1; i < x.length; i++) if (!(x[i]! > x[i - 1]!)) return null;", "", 'anvelopa', 'pe X, un ghid care se întoarce, primit')
o('B26', A, "    return x[0]! <= k.x0 + eps && x[x.length - 1]! >= k.x1 - eps ? x : null;", "    return x;", 'anvelopa', 'pe X, un ghid care nu acoperă cutia, primit')
o('B27', A, "    if (s !== s || (s !== 0 && semn !== 0 && s !== semn)) return { ok: false, motiv: MOTIV_PLIU };", "", 'anvelopa', 'pliul nu se refuză')
# Anvelopa: inversa și citirea sursei
o('B28', A, "  return incearca(v1 < v2 ? v1 : v2, hx, hy, ex, ey, fx, fy, gx, gy) || incearca(v1 < v2 ? v2 : v1, hx, hy, ex, ey, fx, fy, gx, gy);",
  "  return incearca(v1 < v2 ? v1 : v2, hx, hy, ex, ey, fx, fy, gx, gy);", 'anvelopa', 'doar prima rădăcină a inversei')
o('B29', A, "        out[idx] = citeste(k.x0 + (u0 + invS * du) * W, k.y0 + invV * H);", "        out[idx] = citeste(k.x0 + (u0 + invS * du) * W, k.y0 + (1 - invV) * H);", 'anvelopa',
  'stratul întors pe verticală în fâșie')
o('B30', A, "    fx = fx < bi0 ? bi0 : fx > bi1 ? bi1 : fx;", "", 'anvelopa', 'punctul citit nu se ține în cutie pe X')
# B31 a scăpat la prima rulare (26.12): nicio probă n-avea un strat cu gaură sub o hartă care nu e identitatea; prinsă de
# proba nouă „un strat cu o gaură, pe trapez”.
o('B31', A, "    if (aproape !== aproape) return NaN;", "", 'anvelopa', 'o celulă cea mai apropiată goală nu dă gol')
o('B36', A, "    const p00 = z00 === z00 ? (1 - tx) * (1 - ty) : 0, p10 = z10 === z10 ? tx * (1 - ty) : 0;", "    const p00 = (1 - tx) * (1 - ty), p10 = z10 === z10 ? tx * (1 - ty) : 0;", 'anvelopa',
  'golul unei celule vecine intră în medie (gaura crește)')
o('B32', A, "      if (!(xb >= xa)) continue;\n      const ia = Math.max(0, Math.ceil(xa / c - 0.5 - 1e-9)), ib = Math.min(nx - 1, Math.floor(xb / c - 0.5 + 1e-9));",
  "      if (!(xb >= xa)) continue;\n      const ia = Math.max(0, Math.ceil(xa / c - 0.5 - 1e-9)), ib = Math.min(nx - 1, Math.floor(xb / c - 1.5 + 1e-9));", 'anvelopa',
  'rândul patrulaterului scurtat cu o celulă la dreapta')
# Relieful pe vector
o('B33', A, "    nl.push({ x: -(p[i + 1]!.y - p[i]!.y) / d, y: (p[i + 1]!.x - p[i]!.x) / d });", "    nl.push({ x: (p[i + 1]!.y - p[i]!.y) / d, y: -(p[i + 1]!.x - p[i]!.x) / d });", 'anvelopa',
  'normala de la dreapta: stratul întors pe vector')
o('B34', A, "    const a = nl[i - 1] ?? (tura ? nl[n - 2]! : nl[i]!), b = nl[i] ?? (tura ? nl[0]! : nl[i - 1]!), numitor = 1 + a.x * b.x + a.y * b.y;", "    const a = nl[i] ?? nl[i - 1]!, b = a, numitor = 2;", 'anvelopa',
  'normala de la vârf fără bisectoare (banda se îngustează pe arc)')
o('B35', A, "h = (k.y1 - k.y0) * (proportii ? Lt / (k.x1 - k.x0) : 1)", "h = (k.y1 - k.y0) * (proportii ? (k.x1 - k.x0) / Lt : 1)", 'anvelopa', 'proporțiile, întoarse')
# Workerul
o('B40', C, "  const motiv = motivImbinare(c.imbinare);\n  if (motiv) return { ok: false, cod: 'operatie', detaliu: motiv };\n", "", 'imbinari', 'workerul nu judecă îmbinarea')
o('B41', C, "  const r = aplicaImbinare(v, { nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.imbinare, b, c.celula);", "  const r = aplicaImbinare(v, { nx: c.nx, ny: c.ny, celula: c.celula }, c.imbinare, b, c.celula);", 'imbinari',
  'contururile citite pe grila nescalată (relieful mărit)')
# Aplicația și panoul
# B50 a scăpat la prima rulare (26.12): panoul pornește butonul doar cu exact două căi deschise, deci refuzul din aplicație
# nu se vedea; îl atinge o piesă cu o cale deschisă și un pătrat (panoul numără două căi, ghidul cere o singură cale), cazul
# nou din proba anvelopei.
o('B50', R, "    if (cai.length !== (o.fel === 'anvelopa' ? 2 : 1)) return { ok: false, fel: 'ghiduri' };", "    if (cai.length < 1) return { ok: false, fel: 'ghiduri' };", 'e2e',
  'anvelopa cu un singur ghid, trimisă')
o('B51', R, "    imb = { ...o, contururi: a.contururi };", "    imb = { ...o, contururi: a.contururi.slice(0, 0) };", 'e2e', 'regiunea fără contururi')
o('B52', P, "lipsaCai = cai !== undefined && alesCai !== cai;", "lipsaCai = false;", 'e2e', 'butonul anvelopei pornit cu un singur ghid')
o('B53', P, "let tinute: Campuri = {\n  fel: 'oglinda', directie: 'stanga-dreapta', margine: 'tesita', unghi: '45',", "let tinute: Campuri = {\n  fel: 'oglinda', directie: 'stanga-dreapta', margine: 'tesita', unghi: '30',", 'e2e',
  'unghiul implicit al teșiturii, altul')


# 22.B↑-2 (recenzia lui 22.B↑, 26.12): suprapunerea fâșiei, cererea din aplicație (reperele trecerii, grupurile, celula pe
# foaie), plafonul înălțimii la contur, mesajele panoului, pasul pe trecere al finisării (proba tăiată).
RF = 'src/cam/reliefFinisare.ts'
o('B60', A, "          if (strict || l > 0) return { ok: false, motiv: MOTIV_SUPRAPUNERE };\n", "", 'anvelopa',
  'suprapunerea primită: prima trecere câștigă tăcut')
# B61 și B62 au scăpat la prima rulare (26.12): cusătura orizontală a turii întregi nu ajungea la ultimul patrulater (rândul
# lui nu taie dreapta y a centrelor fără toleranță); acum cusătura e verticală, văzută de ambele patrulatere.
o('B61', A, "          if (strict || l > 0) return { ok: false, motiv: MOTIV_SUPRAPUNERE };", "          if (true) return { ok: false, motiv: MOTIV_SUPRAPUNERE };", 'anvelopa',
  'orice atingere a două patrulatere nevecine refuzată (și cusătura unei ture întregi)')
o('B62', A, "        luat[idx] = strict ? q + 1 : -(q + 1);", "        luat[idx] = q + 1;", 'anvelopa', 'fiecare celulă luată „strict”: cusătura refuzată')
o('B63', R, "a: pe(0, H / 2), b: pe(W, H / 2)", "a: pe(W, H / 2), b: pe(0, H / 2)", 'aplicatie', 'reperele liniare ale trecerii, schimbate între ele')
o('B64', R, "centru: pe(W / 2, H / 2)", "centru: pe(W / 2, 0)", 'aplicatie', 'centrul trecerii radiale pe latura de jos')
o('B65', R, "raza: (sc * Math.min(W, H)) / 2", "raza: (sc * Math.max(W, H)) / 2", 'aplicatie', 'raza trecerii radiale din latura mare')
o('B66', R, "const c1 = grup((id) => id !== ultim), c2 = grup((id) => id === ultim);", "const c2 = grup((id) => id !== ultim), c1 = grup((id) => id === ultim);", 'aplicatie',
  'grupurile trecerii între contururi, întoarse')
o('B67', R, "imbinare: imb, celulaFoaie: f.celula * scara };", "imbinare: imb, celulaFoaie: f.celula };", 'aplicatie', 'celula pe foaie fără scara relievului')
o('B68', I, "      if (!(Math.abs(o.inaltime) <= INALTIME_IMBINARE_MAXIMA)) return", "      if (false) return", 'imbinari', 'înălțimea la contur fără plafon')
o('B69', P, "      if (!(Math.abs(h) <= INALTIME_IMBINARE_MAXIMA)) return", "      if (false) return", 'e2e', 'panoul trimite o înălțime peste plafon')
o('B70', P, "motiv: 'prop.relief.imb.unghi.motiv' };", "motiv: 'prop.relief.op.unghi.motiv' };", 'e2e', 'mesajul vechi al unghiului („sub 90°”, și pentru 0)')
o('B71', RF, "fund = k === n ? -Infinity : -k * o.pas;", "fund = -Infinity;", 'taiat', 'finisarea taie toată adâncimea de la prima trecere')
# 22.B↑-3: o tură întreagă (cercul deschis cu foarfeca, inelul cu capetele din cos / sin) și marja suprapunerii.
o('B72', A, "  const tura = c.inchis ? p.length > 2 : p.length > 2 && lung(a.x, a.y, z.x, z.y) <= inch && departe;", "  const tura = c.inchis ? p.length > 2 : false;", 'anvelopa',
  'tura întreagă nerecunoscută: pe vector, cusătura cu normalele primei și ultimei laturi (suprapunerea în pană)')
o('B73', A, "  p.push({ x: a.x, y: a.y });\n  return p.length > 2 ? p : null;", "  return p.length > 2 ? p : null;", 'anvelopa', 'tura întreagă fără capătul lipit de început')
o('B74', A, "  p.push({ x: a.x, y: a.y });\n  return p.length > 2 ? p : null;", "  p.push({ x: a.x, y: a.y });\n  return p.length > 2 ? (p[1]!.x > p[p.length - 2]!.x ? p.reverse() : p) : null;", 'anvelopa',
  'tura întreagă cu sensul ales după geometrie, nu cel desenat (pliul inelului)')
o('B75', A, "inch = inchidere > tol ? inchidere : tol;", "inch = 0;", 'anvelopa', 'doar o tură închisă exact (zgomotul de rotunjire o lasă deschisă)')
o('B76', A, "  const tura = inchisa(p);", "  const tura = false;", 'anvelopa',
  'pe vector, capetele unei ture întregi fără bisectoare')
o('B77', A, "nl[i - 1] ?? (tura ? nl[n - 2]! : nl[i]!)", "nl[i - 1] ?? nl[i]!", 'anvelopa', 'bisectoarea doar la capătul de la sfârșit al turii')
o('B78', A, "          if (strict || l > 0) return { ok: false, motiv: MOTIV_SUPRAPUNERE };", "          if (strict && l > 0) return { ok: false, motiv: MOTIV_SUPRAPUNERE };", 'anvelopa',
  'M2 al recenziei: refuzul doar cu ambele luări stricte')
o('B79', A, "        luat[idx] = strict ? q + 1 : -(q + 1);", "        luat[idx] = -(q + 1);", 'anvelopa', 'M3 al recenziei: prima luare mereu ne-strictă')
o('B80', A, "const MARJA = 1e-6;", "const MARJA = 0;", 'anvelopa', 'fără marjă: zgomotul de pe cusătura unui inel închis exact, luat drept „strict”')
o('B81', A, "const MARJA = 1e-6;", "const MARJA = 0.2;", 'anvelopa', 'marja prea mare: suprapunerile de 0,05 mm nu se mai văd')
# 22.B↑-4: capetele căii (vârfurile de lângă început, pragul turii, capetele fâșiei pe geometrie), garda punctelor nefinite,
# ghidurile închise. B72–B76 mutate pe codul nou (lipirea cu pragul și cu vârfurile de lângă început scoase).
o('B82', A, "  while (p.length > m + 1 && (lipit(p[p.length - 1]!) || trecut(p[p.length - 1]!))) p.length--;", "  while (p.length > m + 1 && trecut(p[p.length - 1]!)) p.length--;", 'anvelopa',
  'la capăt pleacă doar ultimul vârf: un vârf final dublat lasă o latură fără lungime')
o('B83', A, "  if (m > 1) p.splice(1, m - 1);\n", "", 'anvelopa', 'vârfurile de după început, lipite de el, rămân')
o('B84', A, "    if (!(Number.isFinite(a.x) && Number.isFinite(a.y) && Number.isFinite(b.x) && Number.isFinite(b.y))) return { ok: false, motiv: MOTIV_PLIU };\n", "", 'anvelopa',
  'un punct nefinit al fâșiei (din depășire, la coordonatele uriașe; cele nefinite din cale le refuză întâi `finita`): patrulaterele lui se sar, rezultatul iese gol')
o('B85', A, "  if (cusatura === undefined && n >= 4 && !tura && seSuprapun(", "  if (false && seSuprapun(", 'anvelopa', 'capetele fâșiei doar pe celule: refuzul după locul centrelor')
o('B86', A, "  if (!finita(cale)) return { ok: false, motiv: MOTIV_NEFINIT };\n  const p = polilinie(cale, TOLERANTA_GHID, pragTura(g));", "  if (!finita(cale)) return { ok: false, motiv: MOTIV_NEFINIT };\n  const p = polilinie(cale, TOLERANTA_GHID);", 'anvelopa',
  'pe vector, pragul turii înapoi la toleranța ghidului')
o('B87', A, "  const inch = pragTura(g), pa =", "  const inch = TOLERANTA_GHID, pa =", 'anvelopa', 'la anvelopă, pragul turii înapoi la toleranța ghidului')
o('B88', A, "inch = inchidere > tol ? inchidere : tol;", "inch = inchidere > tol ? inchidere : 10 * tol;", 'anvelopa', 'O1 al recenziei: pragul implicit de 10 ori toleranța')
o('B89', A, "  const tura = inchisa(p);", "  const tura = n > 2 && Math.abs(p[0]!.x - p[n - 1]!.x) + Math.abs(p[0]!.y - p[n - 1]!.y) <= 0.5;", 'anvelopa',
  'O10 al recenziei: tura recunoscută pe vector până la 0,5 mm, fără lipire')
o('B90', A, "const MARJA = 1e-6;", "const MARJA = 1e-3;", 'anvelopa', 'O9 al recenziei: marja 10⁻³')
o('B91', A, "  if (ia && ib && Aa * Ab > 0) [jos, sus]", "  if (false) [jos, sus]", 'anvelopa', 'ghidurile închise: jos după media lui y (zgomotul, la inelele concentrice)')
o('B92', A, "  return !r.ok && r.motiv === MOTIV_PLIU && ia && ib && Aa * Ab > 0 ? { ok: false, motiv: MOTIV_TAIETURI } : r;", "  return r;", 'anvelopa',
  'ghidurile închise tăiate în locuri depărtate: motivul pliului („se încrucișează”)')
# 22.B↑-5: doar vârfurile lipite de început pleacă la tură, punctele nefinite refuzate pe loc, pragul cu podeaua importului,
# motivul capetelor; și otrăvurile recenziei lui 22.B↑-4 care scăpaseră (R3, R4, R5, R11, R13, R14).
o('B93', A, "  const lipit = (q: Pt): boolean => lung(a.x, a.y, q.x, q.y) <= tol;", "  const lipit = (q: Pt): boolean => lung(a.x, a.y, q.x, q.y) <= inch;", 'anvelopa',
  'la tură pleacă vârfurile până la prag (ca în -4): laturile de lângă tăietură devin o coardă, banda lată se răsucește')
o('B94', A, "  if (!finita(cale)) return { ok: false, motiv: MOTIV_NEFINIT };\n", "", 'anvelopa', 'pe vector, punctul nefinit fără motivul lui')
o('B95', A, "  if (!finita(a) || !finita(b)) return { ok: false, motiv: MOTIV_NEFINIT };\n", "", 'anvelopa', 'la anvelopă, punctul nefinit fără motivul lui')
o('B96', A, "    if (s.tip === 'C' && !(Number.isFinite(s.c1.x) && Number.isFinite(s.c1.y) && Number.isFinite(s.c2.x) && Number.isFinite(s.c2.y))) return false;\n", "", 'anvelopa',
  'un punct de control nefinit trece (cubica coboară la adâncimea 24 a aplatizării)')
o('B97', A, "    if (s.tip === 'A' && !Number.isFinite(s.bulge)) return false;\n", "", 'anvelopa', 'un bulge nefinit devine pe tăcute linie dreaptă')
o('B98', A, "(g.celula / 2 > REZOLUTIE ? g.celula / 2 : REZOLUTIE)", "g.celula / 2", 'anvelopa', 'pragul turii sub golul închis de import, la celulele fine')
o('B99', A, "motiv: d <= PRAG_APROAPE ? MOTIV_CAPETE : MOTIV_SUPRAPUNERE", "motiv: MOTIV_SUPRAPUNERE", 'anvelopa', 'capetele aproape, fără motivul lor')
o('B100', A, "  for (const P of [a, b]) {", "  for (const P of [a]) {", 'anvelopa', 'R3: axele doar din primul poligon')
o('B101', A, "      if (!(L > 0)) continue;", "      if (!(L > 1e-3)) continue;", 'anvelopa', 'R14: laturile sub 0,001 mm sărite la axe')
o('B102', A, "  if (cusatura === undefined && n >= 4 && !tura && seSuprapun(", "  if (cusatura === undefined && n >= 5 && !tura && seSuprapun(", 'anvelopa', 'R4: capetele judecate abia de la patru patrulatere')
o('B103', A, "  const tura = J0.x === Jn.x && J0.y === Jn.y && S0.x === Sn.x && S0.y === Sn.y;", "  const tura = J0.x === Jn.x && J0.y === Jn.y;", 'anvelopa',
  'R5: tura doar după J')
o('B104', A, "  const inch = pragTura(g), pa =", "  const inch = g.celula, pa =", 'anvelopa', 'R13: la anvelopă, pragul turii o celulă')
o('B105', A, "  while (m < p.length && lipit(p[m]!)) m++;", "  if (m < p.length && lipit(p[m]!)) m++;", 'anvelopa', 'R11: după început pleacă cel mult un vârf lipit')
# ---- Felia 22.B↑-6 (recenzia lui 22.B↑-5): căile închise, treptele turii pe vector, capătul trecut, motivele, cubica ----
o('B106', A, "  for (let i = 0; i < (c.inchis ? nv : nv - 1); i++) {", "  for (let i = 0; i < nv - 1; i++) {", 'anvelopa',
  'calea închisă fără segmentul ultimului vârf: tura pierde ultima latură')
o('B107', A, "  const tura = c.inchis ? p.length > 2 : p.length > 2 && lung(a.x, a.y, z.x, z.y) <= inch && departe;", "  const tura = !c.inchis && p.length > 2 && lung(a.x, a.y, z.x, z.y) <= inch && departe;", 'anvelopa',
  'o cale închisă nu e tură (ca înainte de 22.B↑-6)')
o('B108', R, "    if (c) out.push(c);", "    if (c && !c.inchis) out.push(c);", 'aplicatie', 'R1 al recenziei lui 22.B↑-5: aplicația trimite doar căile deschise (Închide, fundătură)')
o('B109', A, " && lung(a.x, a.y, q.x, q.y) <= inch && (q.x - a.x) * tx + (q.y - a.y) * ty > 0;", " && false;", 'anvelopa',
  'capătul dus peste început rămâne: latura întoarsă lângă cusătură')
o('B110', A, "(q.x - a.x) * tx + (q.y - a.y) * ty > 0;", "(q.x - a.x) * tx + (q.y - a.y) * ty < 0;", 'anvelopa',
  'pleacă vârfurile dinaintea începutului (geometria adevărată), nu cele trecute de el')
o('B111', A, "rl = l ? peVector(v, g, k, l, proportii) : r;", "rl = r;", 'anvelopa', 'fără treapta liniei de închidere: pana golului goală')
o('B112', A, "  if (rl.ok) return rl;\n  return treaptaDeschisa(v, g, k, cale, proportii) ?? r;", "  if (rl.ok) return rl;\n  return r;", 'anvelopa',
  'fără treapta căii deschise: banda cea mai lată se pliază (regresia față de main)')
o('B113', A, "        if (l !== 0 && cusatura !== undefined && F.u[l > 0 ? l : -l]! <= cusatura && 1 - F.u[q]! <= cusatura) continue;\n", "", 'anvelopa',
  'calea deschisă încercată cu regula suprapunerii și lângă cusătură: refuzul la întâmplare')
o('B114', A, "deschisa ? h / Lt : undefined", "deschisa ? h / (20 * Lt) : undefined", 'anvelopa', 'fereastra cusăturii de 20 de ori mai îngustă')
o('B115', A, "  if (cusatura === undefined && n >= 4 && !tura && seSuprapun(", "  if (n >= 4 && !tura && seSuprapun(", 'anvelopa',
  'calea deschisă încercată cu testul axelor: capetele ei se suprapun, deci refuzul')
o('B116', A, "motiv: d <= PRAG_APROAPE ? MOTIV_CAPETE", "motiv: d <= 2 * PRAG_APROAPE ? MOTIV_CAPETE", 'anvelopa',
  'R3 al recenziei lui 22.B↑-5: „aproape” până la 2 mm, pe care „Închide” nu le închide')
o('B117', A, "motiv: d <= PRAG_APROAPE ? MOTIV_CAPETE", "motiv: d <= PRAG_APROAPE / 2 ? MOTIV_CAPETE", 'anvelopa', 'R4: pragul motivului capetelor prea strâns')
o('B118', A, "  return !r.ok && r.motiv === MOTIV_PLIU ? { ok: false, motiv: MOTIV_PLIU_VECTOR } : r;", "  return r;", 'anvelopa',
  'pliul pe vector cu motivul general: fără latura scurtă de lângă colț, fără trepte')
o('B119', A, "w = t < 0 ? 0 : t > 1 ? 1 : t;", "w = t;", 'anvelopa', 'cubica judecată la dreapta corzii: controalele coliniare dincolo de ea se pierd')
o('B120', A, "  return { inchis: true, varfuri: [...v.slice(0, -1), { p: z.p, s: { tip: 'L' } }] };", "  return { inchis: true, varfuri: [...v] };", 'anvelopa',
  'linia de închidere ia segmentul (nefolosit) al ultimului vârf: un arc peste gol')
o('B121', A, "(g.celula / 2 > REZOLUTIE ? g.celula / 2 : REZOLUTIE)", "(g.celula / 2 > 2 * REZOLUTIE ? g.celula / 2 : 2 * REZOLUTIE)", 'anvelopa',
  'R2 al recenziei lui 22.B↑-5: podeaua pragului 0,02 în loc de 0,01')
o('B122', A, " && Number.isFinite(s.c2.x) && Number.isFinite(s.c2.y))) return false;", ")) return false;", 'anvelopa',
  'R6 al recenziei lui 22.B↑-5: controlul c2 al cubicei neverificat (secunde și gigaocteți)')
o('B123', A, "  while (p.length > m + 1 && (lipit(p[p.length - 1]!) || trecut(p[p.length - 1]!))) p.length--;", "  if (p.length > m + 1 && (lipit(p[p.length - 1]!) || trecut(p[p.length - 1]!))) p.length--;", 'anvelopa',
  'R14 al recenziei lui 22.B↑-5: la capăt pleacă cel mult un vârf lipit')
# 22.B↑-7 (recenzia lui 22.B↑-6)
o('B124', A, "  if (d[0]!.x !== a.x || d[0]!.y !== a.y) d.reverse();\n", "", 'anvelopa',
  'treapta a treia fără întoarcerea după primul vârf: la celula mare (golul peste 1 mm, sub pragul turii) banda merge invers')
o('B125', A, "    if (!c.inchis && aproapeInchisa(p)) return p;\n", "", 'anvelopa',
  'calea aproape închisă după capătul cu x mai mic: anvelopa pe inele deschise se pliază la 0° și 180°, treapta a treia se întoarce')
o('B126', A, "  const ia = inel(pa), ib = inel(pb)", "  const ia = inchisa(pa), ib = inchisa(pb)", 'anvelopa',
  'jos-ul inelelor aproape închise după media lui y: la zgomotul de rotunjire, pe inelele concentrice')
o('B127', A, "  if (!(latura <= PRAG_APROAPE)) return r;", "  return r;", 'anvelopa',
  'calea închisă fără treptele ei: „Închide” rămâne o fundătură la benzile late')
o('B128', A, "  const rt = peVector(v, g, k, t, proportii);\n  if (rt.ok) return rt;\n", "", 'anvelopa',
  'calea închisă fără treapta turii (latura scoasă, capătul mutat în început): doar calea deschisă')
o('B129', A, "  if (rt.ok) return rt;\n  return treaptaDeschisa(v, g, k, deschisa, proportii) ?? r;", "  if (rt.ok) return rt;\n  return r;", 'anvelopa',
  'calea închisă fără treapta căii deschise')
o('B130', A, "vs.length >= 3 && z.s.tip === 'L'", "vs.length >= 2", 'anvelopa',
  'latura de închidere scoasă și când e un arc desenat (o buclă la cusătură)')
o('B132', A, "  if (r.motiv === MOTIV_CAPETE) return !cale.inchis && capeteAproape(cale) && inchisaPeVector(v, g, k, cuLinieDeInchidere(cale), proportii).ok ? r : { ok: false, motiv: MOTIV_CAPETE_FARA };", "  if (r.motiv === MOTIV_CAPETE) return r;", 'anvelopa',
  'pe vector, motivul capetelor trimite la „Închide” și când închisă calea se pliază (lacrima ascuțită)')
o('B133', A, "  if (r.ok || r.motiv !== MOTIV_CAPETE) return r;\n", "  return r;\n", 'anvelopa',
  'la anvelopă, motivul capetelor trimite la „Închide” și când închise ghidurile nu încap')
o('B135', A, "const PRAG_APROAPE = PRAG_INCHIDERE + 1e-9;", "const PRAG_APROAPE = PRAG_INCHIDERE;", 'anvelopa',
  'pragul fără zgomotul de rotunjire: golul de exact 1 mm, la unele unghiuri dincolo de el')
o('B136', A, "  for (let k = 0; k < p.length; k++) { const a = p[k]!, b = p[(k + 1) % p.length]!; s += cruce(a.x, a.y, b.x, b.y); }", "  for (let k = 0; k + 1 < p.length; k++) { const a = p[k]!, b = p[k + 1]!; s += cruce(a.x, a.y, b.x, b.y); }", 'anvelopa',
  'aria inelului deschis fără latura dintre capăt și început')
o('B137', 'src/model/stratForma.ts', "    if (!faraContur(f)) cuContur++;", "    cuContur++;", 'aplicatie',
  'panoul numără modelul 3D ca o cale')
o('B138', 'src/model/stratForma.ts', "  const cai = oCale.filter((id) => id !== r.instanta).length;", "  const cai = oCale.length;", 'forma',
  'panoul numără și instanța reliefului, când ea are un contur')
o('B139', 'src/model/stratForma.ts', "    if (cuContur === 1) oCale.push(i.id);", "    if (cuContur >= 1) oCale.push(i.id);", 'aplicatie',
  'panoul numără ca o cale un text din mai multe contururi (ori o piesă cu două)')
# Otrăvurile recenzentului lui 22.B↑-6 (W2, W3, W5, W11, W13), pe codul de acum: W3 e B141, W5 e B142. W2 (fereastra cusăturii de
# cinci ori mai îngustă), W11 (fereastra măsurată la capătul patrulaterului, nu la începutul lui) și W13 (doar celulele luate strict)
# sunt practic echivalente: pe treapta a treia, capetele fâșiei se suprapun doar între primul și ultimul patrulater, pe 0,07–0,23 mm
# la marginea dinăuntru, cu celulele strict înăuntrul lor; căutat pe 2 880 de căi (cercuri aplatizate și poligoane cu 6–24 de
# laturi, deschise și închise, razele 2–20, benzile 0,6–0,95 · 2R, golurile sub pragul turii): nicio diferență. Nu le-am pus pe
# listă. La fel, fără otrava lor: garda inelului la treptele căii închise (`!inchisa(t)`: apără doar o formă mai mică decât două
# praguri, pe care orice bandă care se pliază desenată se pliază și deschisă; aceleași 2 880 de căi, nicio diferență) și distanța
# din `capeteAproape` (pe vector, motivul capetelor vine doar cu capetele la cel mult pragul; la anvelopă, căutat pe 1 728 de perechi
# de inele cu golurile și capetele trecute de ±0,3 … ±1,5 mm: nicio diferență).
o('B141', A, "deschisa ? h / Lt : undefined", "deschisa ? 1 : undefined", 'anvelopa', 'W3: fereastra cusăturii cât toată calea (lacrima trece)')
o('B142', A, "  const ro = peVector(v, g, k, d, proportii, true);", "  const ro = peVector(v, g, k, d.slice().reverse(), proportii, true);", 'anvelopa',
  'W5: treapta a treia întoarsă mereu')
# R6 al recenziei lui 22.B↑-4 (tura cere un vârf mai departe de prag, nu de 2 · prag) e practic echivalent: diferă doar pe o cale
# aflată toată la cel mult o celulă de început, iar pe ea orice bandă, cel puțin cât o celulă (cutia stratului), se pliază și
# deschisă, și închisă.
# Garda colțului nefinit pe vector (`!(numitor >= COLT_MINIM)`, 22.B↑-4) diferă de `numitor < COLT_MINIM` doar pe un numitor NaN,
# care vine doar dintr-un punct nefinit (refuzat întâi de `finita`, 22.B↑-5) ori dintr-o depășire, prinsă de garda din `intinde`
# (B84); n-are otrava ei. La fel condiția că tura se depărtează de început mai mult
# de o celulă: o paza pentru căile mai mici decât o celulă, pe care nicio probă nu le folosește.
# Ale recenziei lui 22.B↑-5: R1 (aplicația trimite doar căile deschise) e B108; R3, R4 sunt B116, B117; R17 (d din J0 și Sn)
# și R18 (l doar din prima latură) nu mai au ancoră: pragul motivului capetelor e acum 1 mm, pe capetele căii; R14 (trei vârfuri
# lipite) e B123; R2 (podeaua 0,01) e B121; R6 (controlul c2) e B122.
# M4 (și patrulaterul vecin se judecă) și M6 (atingerea mută proprietarul celulei) ale recenziei lui 22.B↑-2 sunt practic
# echivalente: două patrulatere vecine au aceeași latură (J[q + 1] S[q + 1]) și sunt convexe, de aceeași parte (altfel, pliul),
# deci o celulă luată de amândouă stă pe latura comună, ne-strictă pentru amândouă; iar o celulă ne-strictă a unui patrulater B nu
# poate fi strict înăuntrul vecinului lui C. Nu le-am pus pe listă (ADR 0382, „22.B↑-3”).


# ---- Seturile ----
SETURI = {
    'imbinari': ['test/unit/relief.imbinari.test.ts'],
    'anvelopa': ['test/unit/relief.anvelopa.test.ts', 'test/unit/relief.anvelopa.tura.test.ts'],
    'aplicatie': ['test/unit/relief.imbinari.aplicatie.test.ts'],
    'taiat': ['test/unit/relief.imbinari.taiat.test.ts'],
    'forma': ['test/unit/relief.forma.strat.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.imbinari.spec.ts']
