# Lista de otrăvuri a feliei 20.2↑a (ADR 0352, decuparea 3D; documentul v48; mișcă mașina): un profil pe dinafară pe un model
# 3D sau pe un relief, pe silueta lui văzută de sus (`src/cam/silueta3d.ts`, `src/cam/decupare3d.ts`), legat în lucrare
# (`src/cam/job.ts`), în resursele CAM-ului (`src/model/finisare.ts`), în proba urechilor (`src/cam/partiUrechi.ts`), la ușă
# (`src/model/schemaDocument.ts`, `src/model/migrari.ts`), în rolul „Relief 3D decupat” (`src/model/rol.ts`) și în fișa
# exportului (`src/ui/exportGrupuri.ts`, `src/ui/FisaOperatie.tsx`, `src/app/ExportConectat.tsx`). Seturile: „p” (lucrarea,
# judecată de oracolul independent `test/oracles/decupare3d.ts`), „s” (silueta pe hârtie), „d” (ușa v48, cu oracolul
# documentului), „r” (rolul), „e” (fișa exportului), „e2e” (proba din browser). Plus un martor. Se rulează cu
# `scripts/otravuri.py`, după commit.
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
o('D03', S, '  const P = cuprindeTreptele(P0, S, g.celula) ? P0 : S;', '  const P = P0;', 's',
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
o('D09', C, '    for (let k = 0; k < n; k++) plin[k] = F[k]! > min ? 1 : 0;', '    for (let k = 0; k < n; k++) plin[k] = g.r.z[k]! > min ? 1 : 0;', 'p',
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
o('D24', R, '    id, tip: \'profil\', noduri: [], scula: structuredClone(deg.scula),', '    id, tip: \'profil\', noduri: [], scula: structuredClone(r3[1]!.scula),', 'r',
  'decuparea cu bila finisării, nu cu plata degroșării: o schimbare de sculă în plus și peretele rotunjit')
o('D25', R, '    urechi: veche ? veche.urechi : structuredClone(URECHI_DECUPARE),', '    urechi: veche ? veche.urechi : null,', 'r',
  'decuparea fără urechi implicite: piesa cade la ultima trecere')
o('D26', R, "  const veche = p.operatii.find((o) => o.tip === 'profil' && o.latura === 'exterior');", '  const veche = undefined as any;', 'r',
  'rolul dat din nou șterge valorile decupării de dinainte (adâncimea, urechile, rampa)')

o('D30', 'src/model/rolPersonal.ts', "    if (baza === 'relief3d' || baza === 'relief3d-decupat') return { ok: false, motiv: 'invalid' };",
  "    if (baza === 'relief3d') return { ok: false, motiv: 'invalid' };", 'r',
  '„Relief 3D decupat” salvat ca rol personalizat: trei operații cu freze și valori diferite strânse într-una')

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
}

E2E = ['test/e2e/decupare3d.spec.ts']
