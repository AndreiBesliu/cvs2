# Lista de otrăvuri a feliei 20.2↑a (ADR 0352, decuparea 3D; documentul v48; mișcă mașina): un profil pe dinafară pe un model
# 3D sau pe un relief, pe silueta lui văzută de sus (`src/cam/silueta3d.ts`, `src/cam/decupare3d.ts`), legat în lucrare
# (`src/cam/job.ts`), în resursele CAM-ului (`src/model/finisare.ts`), în proba urechilor (`src/cam/partiUrechi.ts`), la ușă
# (`src/model/schemaDocument.ts`, `src/model/migrari.ts`), în rolul „Relief 3D decupat” (`src/model/rol.ts`) și în fișa
# exportului (`src/ui/exportGrupuri.ts`, `src/ui/FisaOperatie.tsx`, `src/app/ExportConectat.tsx`). Seturile: „p” (lucrarea,
# judecată de oracolul independent `test/oracles/decupare3d.ts`), „s” (silueta pe hârtie), „d” (ușa v48, cu oracolul
# documentului), „r” (rolul), „e” (fișa exportului), „e2e” (proba din browser). Plus un martor. Se rulează cu
# `scripts/otravuri.py`, după commit. Din 20.2↑a-2 (reparațiile recenziilor): freza profilată, garda offsetului, dilatarea și
# conturul ținut, urechile afară din fante (`src/cam/urechiFante.ts`, scos în 20.2↑a-3), freza păstrată de rol, urechile alese
# refuzate (D31–D48). Din 20.2↑a-3: urechile decupării „unde ține”, judecate pe drumul frezei (`src/cam/urechiDecupare.ts`),
# setul „u” (`decupare3d.urechi.test.ts`, judecat de oracol) și „uu” (plus judecata punții singură, pe un fund tot legat,
# `urechiDecupare.test.ts`, și puntea cu golul dintre urechi judecate independent, `urechiDecupare.punte.test.ts`: D53, D54, D58,
# D59, D61, D63 scăpaseră din „u”), rolul, lista Tăierii și fișa exportului (D49–D68). D53 (fără aria minimă a punții), socotită
# atunci practic echivalentă, e prinsă din 20.2↑a-4 de pieptenele rotit al recenziei (puntea ținută doar de aliasul grilei).
# Din 20.2↑a-4 (D69–D94): lemnul gros (`fundDecupare`), partea peretelui (piciorul perpendicularei), refuzul urechilor sub
# D + 0,5 mm, confirmarea unei bucle fără urechi (lucrarea, calculul, fișa, fereastra), motivul avertismentului, placa gros
# legată a oracolului și probele slabe ale recenziei (O1, O3, O8, R5). Seturile noi: „f” (`fundDecupare`), „pu” (judecata
# punții singură, pe un fund tot legat), „g” și „g2” (exportul, cu oracolul), „ex” (fișa exportului), „og” (oracolul, cu o
# ureche pusă de mână în cavitate).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/cam/silueta3d.ts'
C = 'src/cam/decupare3d.ts'
J = 'src/cam/job.ts'
F = 'src/model/finisare.ts'
P = 'src/cam/partiUrechi.ts'
Q = 'src/model/schemaDocument.ts'
M = 'src/model/migrari.ts'
R = 'src/model/rol.ts'
G = 'src/ui/exportGrupuri.ts'
U = 'src/ui/FisaOperatie.tsx'
X = 'src/app/ExportConectat.tsx'

o('D00', S, 'export function legaColturile(', 'const NEFOLOSIT_D = 1;\nexport function legaColturile(', 's',
  'martorul (trebuie să scape)')

# Silueta.
o('D01', S, "        if (a && d && !b && !c) { plin[j * nx + i + 1] = 1; schimbat = true; } else if (b && c && !a && !d) { plin[j * nx + i] = 1; schimbat = true; }",
  "        if (false) { plin[j * nx + i + 1] = 1; schimbat = true; }", 's',
  'colțurile lipite nelegate: inelul se strânge într-un vârf comun, pe care drumul frezei nu-l ocolește corect')
o('D02', S, "  if (exterioare.length > 1) return { ok: false, motiv: 'bucati', bucati: exterioare.length };\n", '', 's',
  'mai multe bucăți nerefuzate: se decupează doar prima, iar celelalte rămân sub freză')
# 20.2↑a-2 (27.12): D03, D09 și D24, mutate pe codul de azi (garda offsetului, dilatarea, freza păstrată de rol).
o('D03', S, '  const C0 = cuprindeTreptele(P0, S, celula) ? inLume(P0) : null;', '  const C0 = inLume(P0);', 's',
  'conturul simplificat neverificat: o coardă care taie treptele intră în piesă')
o('D04', S, '      if (d < -1e-9 || d > sarit) return false;', '      if (d > sarit) return false;', 's',
  'coarda poate lăsa vârfurile treptelor în dreapta (afară): taie în piesă (verificarea o prinde, dar rămân treptele)')
o('D05', S, '      if (d < -1e-9 || d > sarit) return false;', '      if (d < -1e-9) return false;', 's',
  'coarda poate sta oricât de departe de trepte: conturul nu mai e strâns')
o('D06', S, '    if (ln > 0) { qx[k] = bx + (mutare * nx) / ln; qy[k] = by + (mutare * ny) / ln; }',
  '    if (ln > 0) { qx[k] = bx - (mutare * nx) / ln; qy[k] = by - (mutare * ny) / ln; }', 's',
  'colțul convex mutat înăuntru: conturul taie colțurile celulelor pline')
o('D07', S, '    const q = oglindit ? m - 1 - k : k, x = P[2 * q]!, y = P[2 * q + 1]!;', '    const q = k, x = P[2 * q]!, y = P[2 * q + 1]!;', 's',
  'pe un element oglindit, conturul iese orar: profilul pe dinafară ar merge pe dinăuntru')
o('D08', S, '  if (m < 3 || arie(P) <= 0) return false;', '  if (m < 3) return false;', 's',
  'verificarea primește și un inel răsucit (orar)')

# Celulele pline.
o('D09', C, 'sus[k]! | (i > 0 ? sus[k - 1]! : 0) | (i + 1 < nx ? sus[k + 1]! : 0) | (j > 0 ? sus[k - nx]! : 0) | (j + 1 < ny ? sus[k + nx]! : 0)',
  'sus[k]!', 'ppl',
  'relieful judecat pe valorile din centre, nu pe câmpul conservativ: marginea calotei cade afară, iar freza intră în ea')
o('D10', C, '    for (let k = 0; k < n; k++) plin[k] = g.gol[k] ? 0 : 1;', '    for (let k = 0; k < n; k++) plin[k] = 1;', 'p',
  'modelul: toată grila plină, conturul e dreptunghiul grilei: decuparea nu mai e lângă piesă')
o('D11', C, '  if (e.forma.felie !== undefined) {', '  if (false) {', 'p',
  'o felie decupată pe silueta întregului model, nu refuzată')

# Lucrarea.
o('D12', J, '  if (t.colturi) return `${t.idLume}: decuparea 3D se taie fără degajări', '  if (false) return `${t.idLume}: decuparea 3D se taie fără degajări', 'p',
  'degajările pe trepte: freza intră în colțurile siluetei')
o('D13', J, '  if (t.despartire) return `${t.idLume}: decuparea 3D nu e o despărțire a foii`;', '  if (false) return ``;', 'p',
  'decuparea marcată ca despărțire a foii, nerefuzată')
o('D14', J, "  if (t.tip !== 'profil' || t.latura !== 'exterior') return `${t.idLume}: pe ${ce}", "  if (t.tip !== 'profil') return `${t.idLume}: pe ${ce}", 'p',
  'un profil pe dinăuntru pe model, dat ocolind ușa: tăiat pe silueta lui, adică prin piesă')
o('D15', J, "      tip: 'eticheta', text: faraContur(t.forma) ? `${t.idLume}: decupare 3D, ${t.adancime} mm` :",
  "      tip: 'eticheta', text: faraContur(t.forma) ? `${t.idLume}: model, exterior, ${t.adancime} mm` :", 'p',
  'eticheta decupării nu o spune: operatorul și oracolul n-o găsesc în program')
o('D16', F, "  for (const t of decupariFoaie(doc, indexFoaie)) if (t.forma.tip === 'model') rez.set(cheieCampModel(t.forma), t.forma);\n", '', 'p',
  'câmpul unui model doar decupat nu se aduce: exportul refuză („rețeaua lipsește”)')
o('D17', F, '  for (const t of decupariFoaie(doc, indexFoaie)) if (t.forma.tip === \'relief\') for (const s of t.forma.straturi) if (s.vizibil) rez.add(s.dale);\n', '', 'p',
  'dalele unui relief doar decupat nu se aduc: exportul refuză')
o('D18', P, '    const c = faraContur(t.forma)\n      ? conturDecupare(', '    const c = false\n      ? conturDecupare(', 'p',
  'proba urechilor de la export nu vede decuparea: o piesă decupată fără urechi n-ar fi spusă')

# Ușa.
o('D19', Q, "    if (o.tip === 'profil' && o.latura === 'exterior') continue;", "    if (o.tip === 'profil') continue;", 'd',
  'ușa primește orice profil pe un model (pe dinăuntru, pe linie)')
o('D20', Q, "    if (o.tip === 'profil' && o.latura === 'exterior') continue;\n", '', 'd',
  'ușa refuză și decuparea: documentul v48 nu se mai poate deschide')
o('D21', M, "      if (!ob(o) || o['tip'] === 'finisare' || o['tip'] === 'degrosare' || !Array.isArray(o['noduri'])) continue;",
  "      if (true) continue;", 'd',
  'un v47 cu un profil pe model trece pe tăcute în v48, în loc de ciocnire')

# Rolul.
o('D22', R, "['finisare', 'relief3d', 'relief3d-decupat'] : [];", "['finisare', 'relief3d'] : [];", 'r',
  'rolul „Relief 3D decupat” nu se oferă')
o('D23', R, '    adancime: veche?.adancime ?? foaie?.stoc.grosime ?? deg.adancime,', '    adancime: veche?.adancime ?? deg.adancime,', 'r',
  'decuparea cât degroșarea, nu prin toată foaia: piesa nu iese din placă')
o('D24', R, ' : structuredClone(deg.scula);\n  // Urechile decupării', ' : structuredClone(r3[1]!.scula);\n  // Urechile decupării', 'r',
  'decuparea cu bila finisării, nu cu plata degroșării: o schimbare de sculă în plus și peretele rotunjit')
o('D25', R, '    urechi: veche ? urechi : structuredClone(URECHI_DECUPARE),', '    urechi: veche ? urechi : null,', 'r',
  'decuparea fără urechi implicite: piesa cade la ultima trecere')
o('D26', R, "  const veche = p.operatii.find((o) => o.tip === 'profil' && o.latura === 'exterior');", '  const veche = undefined as any;', 'r',
  'rolul dat din nou șterge valorile decupării de dinainte (adâncimea, urechile, rampa)')

o('D30', 'src/model/rolPersonal.ts', "    if (baza === 'relief3d' || baza === 'relief3d-decupat') return { ok: false, motiv: 'invalid' };",
  "    if (baza === 'relief3d') return { ok: false, motiv: 'invalid' };", 'r',
  '„Relief 3D decupat” salvat ca rol personalizat: trei operații cu freze și valori diferite strânse într-una')

# 20.2↑a-2: freza profilată refuzată pe decupare.
o('D31', 'src/model/formaFrezei.ts', "    if (o?.decupare3d === true) return 'profil-decupare';\n", '', 'pe',
  'freza profilată primită pe decupare: partea ei de sus, mai lată, intră în piesă')
o('D32', J, '      const dec3d = eDecupare3d(o, trei);', '      const dec3d = false;', 'p',
  'lucrarea nu știe că profilul e o decupare: freza profilată trece')
o('D33', 'src/ui/exportRand.ts', "  if (p.decupare3d === true) return 'decupare3d';\n", '', 'e',
  'rândul decupării primește freza profilată')
# 20.2↑a-2: silueta cu țepușă, cu garda offsetului.
o('D35', S, '  return C0 !== null && curataIntrare(C0).ok ? C0 : inLume(S);', '  return C0 !== null ? C0 : inLume(S);', 's',
  'conturul simplificat cu o țepușă pe care se atinge singur: offsetul cade')
# 20.2↑a-2: celulele pline ca dilatare, conturul ținut pe resurse.
o('D36', C, '\n        | (i + 1 < nx && j > 0 ? sus[k - nx + 1]! : 0) | (i > 0 && j + 1 < ny ? sus[k + nx - 1]! : 0);', ';', 'pl',
  'dilatarea fără antidiagonală: colțurile celulei (medii pe diagonala fixă) urcă, dar celula rămâne goală')
o('D37', C, '  if (gata) return gata;', '  if (false) return gata;', 'p',
  'conturul socotit din nou la fiecare cerere (lucrarea și proba urechilor): la 4000², de două ori ~8 s')
o('D38', C, '${JSON.stringify(e.forma)}\\u0000${JSON.stringify(e.matrice)}\\u0000${e.idLume}', '${JSON.stringify(e.forma)}\\u0000${e.idLume}', 'p',
  'conturul ținut fără matrice: un element mutat primește conturul de la locul vechi')
# 20.2↑a-2: rolul dat din nou păstrează freza decupării.
o('D45', R, '  const scula: Scula = veche && buna ? {', '  const scula: Scula = false ? {', 'r',
  'rolul dat din nou pune freza degroșării peste freza aleasă de om pe decupare')
o('D46', R, 'numar: numarPrintre(luate, veche.scula) }', 'numar: veche.scula.numar }', 'r',
  'freza păstrată își ține numărul și când e al bilei finisării: două freze diferite pe același T')
# 20.2↑a-2: urechile alese pe desen refuzate pe decupare.
o('D47', J, "  if (t.urechi?.mod === 'alese') {", '  if (false) {', 'p',
  'urechile alese fără locuri pe decupare: nicio ureche, piesa cade la ultima trecere')
# Fișa exportului.
o('D27', G, "    if (f.decupare3d === true) return [...comune, 'rampa', 'intrari', 'urechi'];\n", '', 'e',
  'fișa decupării arată degajările, pe care lucrarea le refuză')
o('D28', U, '  const dec3d = o.decupare3d === true;', '  const dec3d = false;', 'e2e',
  'fișa decupării arată cele patru laturi ale profilului, nu cartonașul „Decupare 3D”, fără nota ei')
o('D29', X, '      ...(eDecupare3d(o, noduri3d(piesa.radacina)) ? { decupare3d: true as const } : {}),',
  '      ...(false ? { decupare3d: true as const } : {}),', 'e2e',
  'fereastra nu recunoaște decuparea: fișa ca a unui profil obișnuit, „Din frezele mele” oferă rotunjirea')

# 20.2↑a-3: urechile decupării „unde ține”, cu puntea judecată pe drumul frezei.
D = 'src/cam/urechiDecupare.ts'
K = 'src/jobs/calculCam.ts'
A = 'src/model/alegereFreza.ts'
o('D49', J, "const lemnAici = t.urechi !== null && (mod === 'lemn' || faraContur(t.forma));", "const lemnAici = t.urechi !== null && mod === 'lemn';", 'u',
  'decuparea cu urechile la distanțe egale: în fantă, unite peste gura ei, pe insula cavității')
o('D50', J, '> = bucle.map((c) => (decupare\n', '> = bucle.map((c) => (false\n', 'u',
  'decuparea „unde ține” fără judecata punții: urechi unite peste gura fantei, punți mâncate')
o('D51', J, "  if (t.urechi?.mod === 'lungi' || t.urechi?.mod === 'scurte' || t.urechi?.mod === 'mijloc') {", '  if (false) {', 'u',
  'urechile pe laturile unei siluete în trepte, fără judecata „unde ține”')
o('D52', K, '    return trei.size > 0 && p.operatii.some((o) => o.urechi && eDecupare3d(o, trei));', '    return false;', 'u',
  'programul foii într-o singură trecere: decuparea cu urechi refuzată („se socotesc pe fundul foii”)')
o('D53', D, '  const b = bucla(c, m, R), ariaMin = (2 * R * W - Math.PI * R * R) / 2;', '  const b = bucla(c, m, R), ariaMin = 0;', 'uu',
  'fără aria minimă a punții (practic echivalentă, vezi capul listei): o ureche cu puntea mâncată de alt perete trece')
o('D54', D, '    if (st && dr && r.n * G * G >= ariaMin) return true;', '    if (r.n * G * G >= ariaMin) return true;', 'uu',
  'puntea care nu atinge ambii pereți (piesa și placa) socotită bună')
o('D55', D, '    if (inunda(lemn, nx, ny, k0, vazut, coada, (k) => aAlta[k] === 1).oprit) return false;', '    if (false) return false;', 'u',
  'două urechi cu lemnul unit peste gura unei fante sau într-un colț concav: una numărată, cerute două')
o('D56', D, '    const l = Math.max(0, Math.min(h, 0.45 * (gol - W)));', '    const l = 0;', 'u',
  'zonele urechilor fără flancuri: lemnul nestrăpuns de sub flancuri, care unește urechile, nu se vede')
o('D57', D, '  const ales = plan.length >= peBune.length ? plan : peBune;', '  const ales = peBune;', 'u',
  'fără ocolișul în plan: unde o ureche cade, una mai puțin, deși încăpea alt loc')
o('D58', D, ' && judecaPeRand(b, egale, W, ariaMin, r).length === n) {', ') {', 'uu',
  'locurile la distanțe egale primite fără judecata punții: urechi unite peste gura fantei')
o('D59', D, '      if (golBucla(m, i, best) < gol) { dMin[i] = -1; continue; }', '', 'uu',
  'ocolișul în plan fără golul pe buclă: urechi prea apropiate, refuzate de lucrare la locuri alese')
o('D60', D, '            for (const [ta, tb] of afaraZ.get(i) ?? TOT) if (dist2(b, i, ta, tb, px, py) <= R2) { strapuns = true; break; }',
  '            for (const [ta, tb] of afaraZ.get(i) ?? TOT) if (dist2(b, i, ta, tb, px, py) <= R2 / 4) { strapuns = true; break; }', 'u',
  'străpuns doar sub jumătatea frezei: lemn nestrăpuns închipuit, unire falsă (mai puține urechi) sau punte mai mare')
o('D61', D, '      if (!inE || subVarf) continue;', '      if (!inE) continue;', 'uu',
  'puntea numărată și sub flancuri (mai subțire decât urechea): aria și pereții, socotiți prea mari')
o('D62', D, '    if (egale.every((s) => centre[Math.round(s / pas) % m] === 1) && judecaPeRand', '    if (judecaPeRand', 'u',
  'locurile la distanțe egale fără lemnul legat: o ureche pe insula unei cavități (C-inelul)')
o('D63', D, '      x[i] = u.arc.centru.x + u.arc.raza * Math.cos(w);', '      x[i] = u.arc.centru.x + u.arc.raza * Math.sin(w);', 'uu',
  'axa buclei pe arcele ei, greșită: puntea judecată pe alt drum decât al frezei')
o('D64', R, "  const buna = veche !== undefined && motivFormaPeOperatie('profil', 'exterior', veche.scula.forma, { ...veche, decupare3d: true }, veche.scula.diametru) === null;",
  '  const buna = veche !== undefined;', 'r',
  'rolul dat din nou păstrează pe decupare o freză în V sau profilată (lucrarea o refuză)')
o('D65', R, "(u.mod === undefined || u.mod === 'egale' || u.mod === 'lemn' ? u :", '(true ? u :', 'r',
  'rolul dat din nou păstrează urechile pe laturi sau alese (lucrarea le refuză pe decupare)')
o('D66', A, '    return p.operatii.map((o) => ({ ...o, decupare3d: eDecupare3d(o, trei) }));', '    return p.operatii.map((o) => ({ ...o, decupare3d: false }));', 'e',
  'lista „Freza” din Tăierea oferă rotunjirea pe decupare')
o('D67', U, '          {!o.decupare3d && (<>', '          {(<>', 'e2e',
  'cartonașele locurilor urechilor pe rândul decupării (pe laturi, alese), refuzate de lucrare')
o('D68', U, "          {o.decupare3d && <span className=\"nota\" data-nota=\"urechi-decupare3d\">", "          {false && <span className=\"nota\" data-nota=\"urechi-decupare3d\">", 'e2e',
  'rândul decupării nu spune că urechile se pun singure unde țin')

# 20.2↑a-4 (02.01.2027), recenziile lui 20.2↑a-3 (`18bdd2f17`).
o('D69', D, '  if (t === 0 || t === 1) {', '  if (false) {', 'pu',
  'partea peretelui la un vârf fără bisectoare: dreapta segmentului, punctele din spatele colțului de partea greșită')
o('D70', D, '  t = t < 0 ? 0 : t > 1 ? 1 : t;\n  let tx = dx, ty = dy;', '  let tx = dx, ty = dy;', 'pu',
  'partea peretelui față de dreapta prelungită a segmentului, nu față de piciorul perpendicularei (codul de dinainte)')
o('D71', D, ' && s[k] === FUND_LEGAT && (d1[k] as number) >= r2 - 1e-9) {', ' && s[k] === FUND_LEGAT) {', 'f',
  'lemnul legat fără grosime: o fâșie de 0,5 mm ține o insulă (fundul de dinainte)')
o('D72', D, '    out[k] = v === FUND_LEGAT ? ((d2[k] as number) <= r2 + 1e-9 ? FUND_LEGAT : 0) : v;', '    out[k] = v === FUND_LEGAT ? (atins[k] === 1 ? FUND_LEGAT : 0) : v;', 'f',
  'miezul nelărgit înapoi: lemnul de lângă tăietură nu mai e legat, deci nicio ureche nu ține')
o('D73', D, '    if (i > 0) pune(k - 1);\n', '', 'f',
  'umplerea miezului doar în trei direcții: lemn legat gros socotit nelegat')
o('D74', J, 'urechiDecupareBucla(c, t.sens, fundDecupare(fund, D), D,', 'urechiDecupareBucla(c, t.sens, fund, D,', 'g',
  'decuparea pe fundul de dinainte: o ureche în cavitatea unui inel, ținută de insulă printr-o fâșie de 0,5 mm')
o('D75', J, '      if (faraContur(t.forma) && t.urechi.latime < D + PUNTE_MIN_DECUPARE - EPS_VARF) {', '      if (false) {', 'g2',
  'urechile de W = D primite pe decupare: 0 urechi, piesa cade')
o('D76', J, 'export const PUNTE_MIN_DECUPARE = 0.5;', 'export const PUNTE_MIN_DECUPARE = 0;', 'ex',
  'marginea punții pe decupare scoasă din lucrare (fișa o cere încă)')
o('D77', J, '          if (r.cate === 0) faraUrechi.push(', '          if (false) faraUrechi.push(', 'g2',
  'bucla decupării fără nicio ureche, nespusă: exportul trece fără confirmare')
o('D78', K, '  if (job.faraUrechi && job.faraUrechi.length > 0 && !aceleasiFaraUrechi(p.confirmareFaraUrechi, job.faraUrechi)) {', '  if (false) {', 'g2',
  'calculul nu cere confirmarea buclelor fără urechi')
o('D79', K, 'b: readonly DecupareFaraUrechi[]): boolean => a !== undefined && JSON.stringify(a) === JSON.stringify(b);', 'b: readonly DecupareFaraUrechi[]): boolean => a !== undefined;', 'g2',
  'o confirmare veche, pe alte bucle, trece')
o('D80', J, '    motive.push(lemn.some((x) => x.punte)', '    motive.push(true', 'g2',
  'avertismentul spune mereu puntea, și unde lipsește doar lemnul')
o('D81', J, '  if (putineDecupare.length > 0) avertismente.push(avertismentDecupare(putineDecupare));\n', '', 'g2',
  'mai puține urechi pe decupare, pe tăcute')
o('D82', 'src/ui/exportRand.ts', '  if (decupare && latime < D + PUNTE_MIN_DECUPARE_RAND - EPS_VARF_RAND) out.push(', '  if (false) out.push(', 'ex',
  'fișa nu spune urechile prea scurte pe decupare (Exportă refuză abia la calcul)')
o('D83', 'src/ui/exportRand.ts', ', decupare = o.decupare3d === true;', ', decupare = false;', 'ex',
  'semnul decupării nu trece din rând în judecata urechilor pe foi')
o('D84', 'src/ui/DialogExport.tsx', ' || (faraUrechi !== undefined && !faraUrechiBifate)', '', 'e2e',
  'Exportă, activ fără bifa confirmării unei decupări fără urechi')
o('D85', 'src/ui/DialogExport.tsx', ' ...(faraUrechiVazute ? { confirmareFaraUrechi: faraUrechiVazute } : {}),', '', 'e2e',
  'bifa confirmării nu pleacă la calcul: exportul rămâne oprit')
o('D86', 'test/oracles/decupare3d.ts', '  const puneP = (k: number): void => { if (!atins[k] && miez[k]) {', '  const puneP = (k: number): void => { if (!atins[k] && lemnPlaca[k]) {', 'og',
  'oracolul cu placa de dinainte (orice lemn legat): insula din cavitate ține o ureche')
o('D87', D, '  for (const [i] of zonaE) {', '  for (const [i] of palierE) {', 'pu',
  'O8: fereastra judecății din cutia palierelor, nu a zonelor: lemnul benzii din flancuri nu se vede, unire ratată')
o('D88', D, 'prag2 = (R - 1.5 * G) * (R - 1.5 * G);', 'prag2 = (R - 6 * G) * (R - 6 * G);', 'pu',
  'O1: peretele atins de departe (R − 6G): o punte care atinge un singur perete trece')
o('D89', D, '    if (inunda(lemn, nx, ny, k0, vazut, coada, (k) => aAlta[k] === 1).oprit) return false;', '    if (inunda(aE, nx, ny, k0, vazut, coada, (k) => aAlta[k] === 1).oprit) return false;', 'pu',
  'R5: unirea căutată doar prin banda urechii, nu prin lemnul benzilor: urechi față în față peste o fantă')
o('D90', D, '      if (dP > R2) continue;', '      if (dP > 2.25 * R2) continue;', 'pu',
  'O3: puntea căutată până la 1,5 R de palier (echivalentă: o celulă din zona ei, nu sub vârful altei urechi, e deja la R de palier)')
o('D91', D, '  const incap = Math.floor(m / gol);', '  const incap = m;', 'pu',
  'câte încap pe buclă, greșit: avertismentul spune lemnul unde lipsește locul')
o('D92', J, 'loc: r.cate > 0 && r.cate >= (r.incap ?? Infinity) });', 'loc: false });', 'u',
  'avertismentul nu spune că pe buclă nu încap mai multe')
o('D93', D, '    if (urecheBuna(b, u.c, u.e, W, ariaMin)) bune = u.c; else r.n++;', '    if (urecheBuna(b, u.c, u.e, W, ariaMin)) bune = u.c;', 'pu',
  'locurile respinse la judecata punții, nenumărate pe rând: motivul punții nespus')
o('D94', D, '    if (!urecheBuna(b, u.c, u.e, W, ariaMin)) { r.n++; continue; }', '    if (!urecheBuna(b, u.c, u.e, W, ariaMin)) continue;', 'pu',
  'locurile respinse la judecata punții, nenumărate în plan: motivul punții nespus')

SETURI = {
    'p': ['test/unit/decupare3d.program.test.ts'],
    's': ['test/unit/silueta3d.test.ts'],
    'd': ['test/unit/document.v48.oracol.test.ts'],
    'r': ['test/unit/rol.decupare3d.test.ts'],
    'e': ['test/unit/export.decupare3d.test.ts'],
    's2': ['test/unit/silueta3d.test.ts', 'test/unit/decupare3d.program.test.ts'],
    'pe': ['test/unit/decupare3d.program.test.ts', 'test/unit/export.decupare3d.test.ts'],
    'pl': ['test/unit/decupare3d.plin.test.ts'],
    'ppl': ['test/unit/decupare3d.program.test.ts', 'test/unit/decupare3d.plin.test.ts'],
    'u': ['test/unit/decupare3d.urechi.test.ts'],
    'uu': ['test/unit/decupare3d.urechi.test.ts', 'test/unit/urechiDecupare.test.ts', 'test/unit/urechiDecupare.punte.test.ts'],
    'f': ['test/unit/fundDecupare.test.ts'],
    'pu': ['test/unit/urechiDecupare.punte.test.ts', 'test/unit/urechiDecupare.test.ts'],
    'g': ['test/unit/decupare3d.urechi.gros.test.ts'],
    'g2': ['test/unit/decupare3d.urechi.gros2.test.ts'],
    'ex': ['test/unit/export.urechiDecupare.test.ts'],
    'og': ['test/unit/decupare3d.oracol.gros.test.ts'],
}

E2E = ['test/e2e/decupare3d.spec.ts']
