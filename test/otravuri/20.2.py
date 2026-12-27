# Lista de otrăvuri a feliei 20.2↑a (ADR 0352, decuparea 3D; documentul v48; mișcă mașina): un profil pe dinafară pe un model
# 3D sau pe un relief, pe silueta lui văzută de sus (`src/cam/silueta3d.ts`, `src/cam/decupare3d.ts`), legat în lucrare
# (`src/cam/job.ts`), în resursele CAM-ului (`src/model/finisare.ts`), în proba urechilor (`src/cam/partiUrechi.ts`), la ușă
# (`src/model/schemaDocument.ts`, `src/model/migrari.ts`), în rolul „Relief 3D decupat” (`src/model/rol.ts`) și în fișa
# exportului (`src/ui/exportGrupuri.ts`, `src/ui/FisaOperatie.tsx`, `src/app/ExportConectat.tsx`). Seturile: „p” (lucrarea,
# judecată de oracolul independent `test/oracles/decupare3d.ts`), „s” (silueta pe hârtie), „d” (ușa v48, cu oracolul
# documentului), „r” (rolul), „e” (fișa exportului), „e2e” (proba din browser). Plus un martor. Se rulează cu
# `scripts/otravuri.py`, după commit. Din 20.2↑a-2 (reparațiile recenziilor): freza profilată, garda offsetului, dilatarea și
# conturul ținut, urechile afară din fante (`src/cam/urechiFante.ts`), freza păstrată de rol, urechile alese refuzate (D31–D48).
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
o('D03', S, '  const C0 = cuprindeTreptele(P0, S, g.celula) ? inLume(P0) : null;', '  const C0 = inLume(P0);', 's',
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
o('D24', R, ' : structuredClone(deg.scula);\n  const dec = cuNoduri({', ' : structuredClone(r3[1]!.scula);\n  const dec = cuNoduri({', 'r',
  'decuparea cu bila finisării, nu cu plata degroșării: o schimbare de sculă în plus și peretele rotunjit')
o('D25', R, '    urechi: veche ? veche.urechi : structuredClone(URECHI_DECUPARE),', '    urechi: veche ? veche.urechi : null,', 'r',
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
o('D35', S, '  const ales = C0 !== null && curataIntrare(C0).ok ? C0 : inLume(S);', '  const ales = C0 !== null ? C0 : inLume(S);', 's',
  'conturul simplificat cu o țepușă pe care se atinge singur: offsetul cade')
# 20.2↑a-2: celulele pline ca dilatare, conturul ținut pe resurse.
o('D36', C, '\n        | (i + 1 < nx && j > 0 ? sus[k - nx + 1]! : 0) | (i > 0 && j + 1 < ny ? sus[k + nx - 1]! : 0);', ';', 'pl',
  'dilatarea fără antidiagonală: colțurile celulei (medii pe diagonala fixă) urcă, dar celula rămâne goală')
o('D37', C, '  if (gata) return gata;', '  if (false) return gata;', 'p',
  'conturul socotit din nou la fiecare cerere (lucrarea și proba urechilor): la 4000², de două ori ~8 s')
o('D38', C, '${JSON.stringify(e.forma)}\\u0000${JSON.stringify(e.matrice)}\\u0000${e.idLume}', '${JSON.stringify(e.forma)}\\u0000${e.idLume}', 'p',
  'conturul ținut fără matrice: un element mutat primește conturul de la locul vechi')
# 20.2↑a-2: urechile decupării afară din fante.
o('D39', J, '        if (t.intrari || rez.some((r) => r.mutate > 0)) centreAlese = rez.map((r) => r.centre);', '        if (false) centreAlese = rez.map((r) => r.centre);', 'p',
  'urechile din fanta U-ului rămân acolo: țin piesa de lemnul tăiat de celălalt perete (3 urechi care țin, din 4)')
o('D40', 'src/cam/urechiFante.ts', 'afara: arieCuSemn(c) >= 0 ? 1 : -1', 'afara: arieCuSemn(c) >= 0 ? -1 : 1', 'ufp',
  'lemnul urechii judecat spre piesă, nu spre deșeu')
o('D41', 'src/cam/urechiFante.ts', 'd = R + LEMN_FANTA;', 'd = R;', 'uf',
  'fără 1 mm de lemn între tăieturi: o fantă de 6,9 mm între axe trece drept bună')
o('D42', 'src/cam/urechiFante.ts', 'return lemn.length > 0 && lemn.every(', 'return lemn.length > 0 && lemn.some(', 'uf',
  'o punte cu lemn rămas pe o parte (lângă un colț concav) socotită în fantă: urechi mutate fără folos')
o('D43', 'src/cam/urechiFante.ts', '    if (!urecheInFanta(c, c0, h, R)) continue;', '    continue;', 'ufp',
  'nicio ureche mutată din fantă')
# 20.2↑a-2: rolul dat din nou păstrează freza decupării.
o('D45', R, '  const scula: Scula = veche ? {', '  const scula: Scula = false ? {', 'r',
  'rolul dat din nou pune freza degroșării peste freza aleasă de om pe decupare')
o('D46', R, 'numar: numarPrintre(luate, veche.scula) }', 'numar: veche.scula.numar }', 'r',
  'freza păstrată își ține numărul și când e al bilei finisării: două freze diferite pe același T')
# 20.2↑a-2: urechile alese pe desen refuzate pe decupare.
o('D47', J, "  if (t.urechi?.mod === 'alese') {", '  if (false) {', 'p',
  'urechile alese fără locuri pe decupare: nicio ureche, piesa cade la ultima trecere')
o('D48', U, '{!o.decupare3d && <Card data-camp="urechi-alese"', '{<Card data-camp="urechi-alese"', 'e2e',
  'cartonașul „Alese pe desen” pe rândul decupării, deși silueta nu e un contur desenat')

# Fișa exportului.
o('D27', G, "    if (f.decupare3d === true) return [...comune, 'rampa', 'intrari', 'urechi'];\n", '', 'e',
  'fișa decupării arată degajările, pe care lucrarea le refuză')
o('D28', U, '  const dec3d = o.decupare3d === true;', '  const dec3d = false;', 'e2e',
  'fișa decupării arată cele patru laturi ale profilului, nu cartonașul „Decupare 3D”, fără nota ei')
o('D29', X, "o.noduri.every((n) => ((f) => f?.tip === 'relief' || f?.tip === 'model')(dupaIdLume.get(`${inst}/${n}`)?.forma)) ? { decupare3d: true as const } : {}",
  "o.noduri.every((n) => ((f) => f?.tip === 'relief')(dupaIdLume.get(`${inst}/${n}`)?.forma)) ? { decupare3d: true as const } : {}", 'e2e',
  'fereastra nu recunoaște decuparea unui model: fișa ca a unui profil obișnuit')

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
    'uf': ['test/unit/urechiFante.test.ts'],
    'ufp': ['test/unit/urechiFante.test.ts', 'test/unit/decupare3d.program.test.ts'],
}

E2E = ['test/e2e/decupare3d.spec.ts']
