# Lista de otrăvuri a feliei 3.Bt (auditul din 21.12, felia 4; ADR 0153), 24.12.2026, aleasă de autor: încrucișările împletite
# cu urechi, refuzate în lucrare și în fereastra exportului (constatarea 8); coborârea în buzunar pe o buclă mai scurtă decât
# π mm, mutată pe primul inel destul de lung, cu bucla scurtă tăiată după, la adâncime, doar printr-o legătură liberă, și
# refuzul când nu se ajunge la ea (constatarea 9); câmpurile profilului pe buzunarul incrustației cu pereți drepți, refuzate
# ca la orice buzunar. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit (setul
# `e2e` cere `.tmp/pw.config.ts` în clonă).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


JB = 'src/cam/job.ts'
BZ = 'src/cam/buzunar.ts'
ER = 'src/ui/exportRand.ts'
DE = 'src/ui/DialogExport.tsx'
CB = 'src/cam/coborare.ts'

# ── Încrucișările cu urechi (constatarea 8) ──────────────────────────────────────────────────────────────────────────
o('T01', JB, "        if (o.urechi) return `${unde}: încrucișările împletite nu merg cu urechile: trecerile se taie pe bucăți, iar urechile nu se pun pe ele`;\n",
  '', 'm', 'încrucișările cu urechi trec: urechile cerute dispar pe tăcute din program')
o('T02', JB, "        if (o.urechi) return `${unde}: încrucișările împletite nu merg cu urechile",
  "        if (o.urechi && o.rampa) return `${unde}: încrucișările împletite nu merg cu urechile", 'm',
  'refuzul cere și rampa intrării: urechile singure trec')
o('T03', ER, "  if (p.urechi) return 'urechi';\n", '', 'm', 'fereastra nu mai refuză încrucișările cu urechi: Exportă rămâne pornit')
o('T04', DE, "    if (m === 'urechi') return t('motiv.incrucisari-urechi');\n", '', 'e2e',
  'motivul urechilor iese ca motivul lungimii rampei (alt text în grup)')
# ── Coborârea pe o buclă scurtă (constatarea 9) ──────────────────────────────────────────────────────────────────────
o('C01', BZ, 'export const BUCLA_COBORARE_MINIMA = 2 * Math.PI * COBORARE_MINIME.raza;', 'export const BUCLA_COBORARE_MINIMA = 0;', 'b',
  'niciun prag: rampa se înfășoară de mii de ori pe bucla de 0,006 mm')
o('C02', BZ, 'export const BUCLA_COBORARE_MINIMA = 2 * Math.PI * COBORARE_MINIME.raza;', 'export const BUCLA_COBORARE_MINIMA = 4 * Math.PI * COBORARE_MINIME.raza;', 'b',
  'pragul dublu: și inelul de rază 0,6 (3,77 mm ≥ π) e amânat, deși coborârea pe el era bună')
o('C03', BZ, "    if (cob.fel === 'zigzag') return scurta ? SCURTA : pun(", "    if (cob.fel === 'zigzag') return false ? SCURTA : pun(", 'b',
  'zigzagul nu ține pragul: zeci de mii de rampe pe bucla scurtă')
o('C04', BZ, "      if (scurta) return SCURTA;\n      avertismente.add(`elicea", "      avertismente.add(`elicea", 'b',
  'elicea care nu încape pe bucla scurtă amânată spune și ea că nu încape (un avertisment fals, la 12,600)')
o('C05', BZ, "    if (scurta) return SCURTA;\n    return pun(intrareRampa(", "    return pun(intrareRampa(", 'b',
  'rampa nu ține pragul: zeci de mii de ture pe bucla scurtă')
o('C06', BZ, "        if (!start || !legaturaLibera(la, start, margine, p.raza)) { k++; continue; }", "        if (!start) { k++; continue; }", 'b',
  'bucla amânată se leagă și prin perete: între doi lobi, freza taie peretele')
o('C07', BZ, "        if (r === SCURTA) { amanate.push({ b: b0, inel, r: rad }); continue; }", "        if (r === SCURTA) continue;", 'b',
  'bucla scurtă e sărită de tot: centrul buzunarului rămâne netăiat, fără niciun refuz')
o('C08', BZ, '        inelIntrare = inel;\n', '', 'b', 'avertismentul spune inelul buclei scurte (12,600), nu pe cel pe care s-a coborât (10,200)')
o('C09', BZ, '      const e = taieAmanate();\n      if (e) return { ok: false, motiv: e };\n', '', 'b',
  'buclele amânate nu se mai taie: orice buzunar cu o buclă scurtă e refuzat')
o('C10', BZ, '    if (amanate.length > 0) {\n      const unde', '    if (false) {\n      const unde', 'b',
  'o buclă la care nu se ajunge e lăsată netăiată, fără refuz (buzunarul cât freza, lobul de după canal)')
# ── Bucla scurtă la care nu se ajunge (completarea din recenzie) ──────────────────────────────────────────────────────────
# C11–C15 (coborârea pe bucla la care nu se ajunge, pragul pe tură, `peScurta`, acordul turelor) au plecat odată cu regula, în
# 3.Bt-5: o asemenea buclă se refuză (decizia owner-ului din 24.12); codul lor nu mai există.
o('C16', BZ, '      if (c) {\n        // Punctul buclei cel mai apropiat de centru', '      if (c && !scurta) {\n        // Punctul buclei cel mai apropiat de centru', 'b',
  'elicea care încape e refuzată pe bucla scurtă: amânată, deși n-are nevoie de lungimea buclei')
# ── Incrustația cu pereți drepți ─────────────────────────────────────────────────────────────────────────────────────
o('D01', JB, "    if (t.tip !== 'buzunar') continue;\n", "    if (t.tip !== 'buzunar' || aparte(t)) continue;\n", 'i',
  'buzunarul incrustației iar ignoră pe tăcute urechile, rampa, intrările, degajările, despărțirea și latura')
o('D02', JB, "    if (aparte(t)) continue;\n    if (esteCaleDeschisa(t.forma))", "    if (esteCaleDeschisa(t.forma))", 'i',
  'buzunarul incrustației intră între buzunarele foii (insulele, par-impar), deși e regiunea lui')

# 3.Bt-3 și 3.Bt-4: C18, C20, C21 (C17, C19 și C22 plecaseră în 3.Bt-4) și G01–G05, G07, G08 (plafonul pe mutări, apoi
# coborârea pe tură, turele în avertisment) au plecat odată cu regula, în 3.Bt-5; rămâne G06, pe `coborarePeRampa`, folosită și
# de zigzag (`rampeZigzag`).
o('G06', CB, '  return lungime * tan(unghi);', '  return lungime * Math.sin((unghi * Math.PI) / 180);', 'b',
  'coborârea pe rampă cu sinusul în loc de tangentă: zigzagul pe 30 mm la atan(0,1) face 2 rampe, nu 1')

# 3.Bt-5: legarea buclei amânate mergând pe bucla tăiată (a patra recenzie) și refuzul buclei la care nu se ajunge legat
# (decizia owner-ului din 24.12, „Refuz, ca elicea”).
o('H01', BZ, '        let e = taieBucla(m, g.drum, d, p, undefined);\n        if (e) return e;\n', '        let e: string | null = null;\n', 'b',
  'drumul pe bucla tăiată lipsește: freza sare din punctul în care a rămas drept la bucla amânată, prin perete')
o('H02', BZ, '        const c0 = incepeLa(ancora.b, celMaiApropiat(ancora.b, ancora.p).s);', '        const c0 = inverseaza(incepeLa(ancora.b, celMaiApropiat(ancora.b, ancora.p).s));', 'b',
  'freza merge pe bucla tăiată în sens invers, cu marginea în stânga mersului')
o('H03', BZ, '        for (let i = 0; i < n && !gasit; i++) {', '        for (let i = n - 1; i >= 0 && !gasit; i--) {', 'b',
  'Q e ultimul punct de pe bucla tăiată de unde se leagă, nu primul: freza merge aproape o tură în plus')
o('H04', BZ, '  return start && legaturaLibera(q, start, margine, raza) ? { b, start } : null;', '  return start ? { b, start } : null;', 'b',
  'legătura de pe bucla tăiată nu se mai judecă: bucla amânată se leagă prin perete, de pe ancoră sau de sus (lobul izolat)')
o('H05', BZ, "          if (Math.hypot(u.x - aici.x, u.y - aici.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: u.x, Y: u.y }, avans: p.avans });\n", '', 'b',
  'freza nu se mai întoarce pe legăturile pe care a venit: sare de pe bucla legată pe bucla tăiată, pe alt drum')
o('H06', BZ, '        if (ancora) inapoi.push(la);\n', '', 'b',
  'originea legăturii nu se ține minte: drumul înapoi pe bucla-ancoră lipsește după o buclă legată de unde a rămas freza')
o('H07', BZ, '            for (let lo = (P * (i - 1)) / n, hi = sQ; i > 0 && hi - lo > EPS_PE_BUCLA;) {', '            for (let lo = (P * (i - 1)) / n, hi = sQ; false && hi - lo > EPS_PE_BUCLA;) {', 'b',
  'fără înjumătățire: Q e punctul grilei de 0,5 mm, nu primul punct de unde legătura e liberă')
o('H08', BZ, '        inelIntrare = inel;\n        ancora = { b, p: r, r: rad };\n', '        inelIntrare = inel;\n', 'b',
  'bucla pe care a coborât freza nu devine ancoră: gaura de cheie cu zigzagul la 0,5°, refuzată din nou')
o('H09', BZ, '          la = start;\n          ancora = { b, p: start, r: rad };\n', '          la = start;\n', 'b',
  'inelul legat de pe alt inel nu devine ancoră: freza caută pe un inel dinăuntru, nu pe ultimul tăiat (steaua cu rampa)')
o('H10', BZ, '    const em = taieMergand() ?? taieDeSus();', '    const em = taieDeSus();', 'b',
  'fără legarea mergând pe bucla tăiată: capetele canalelor se leagă ridicând freza, cu altă mutare și alt avertisment')
o('H11', BZ, "          + 'ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică',", "          + 'ajunge la ea de pe niciun inel tăiat; alege plonjarea, un unghi mai mare sau o freză mai mică',", 'b',
  'refuzul propune iar un unghi mai mare, care nu ajută: pe o buclă sub π mm, orice unghi e o plonjare deghizată')
o('H12', BZ, 'export const BUCLA_COBORARE_MINIMA = 2 * Math.PI * COBORARE_MINIME.raza;', 'export const BUCLA_COBORARE_MINIMA = Math.PI * COBORARE_MINIME.raza;', 'b',
  'pragul la jumătate: gaura de R 3,4 primește iar rampa pe bucla ei de 2,513 mm, o plonjare deghizată')

# 3.Bt-6: legările mergând pe ancoră, mai multe într-o trecere (mărunțișurile recenziei lui 3.Bt-5, cerute de coordonator).
o('I01', BZ, '        ancora = { b: ancora.b, p: g.q, r: ancora.r };\n        inapoi = [g.q];', '        ancora = { b: ancora.b, p: g.q, r: ancora.r };\n        inapoi = [];', 'b',
  'după o buclă legată mergând, freza nu se mai întoarce prin Q: sare de pe cap pe inel, pe alt drum (T, U)')
o('I02', BZ, '        ancora = { b: ancora.b, p: g.q, r: ancora.r };', '        ancora = { b: ancora.b, p: ancora.p, r: ancora.r };', 'b',
  'ancora rămâne în punctul vechi: a doua legătură caută de la început, nu din Q, iar freza sare pe inel (T, U)')
o('I03', BZ, '          ancora = { b, p: start, r: rad };\n          inapoi = [];\n', '          ancora = { b, p: start, r: rad };\n', 'b',
  'după un inel legat de unde e freza, legăturile vechi rămân în `inapoi`: freza se întoarce pe legătura spre primul cap, de pe alt '
  'inel, 40 mm drept prin canal, la 2,2 mm de perete (canalul cu capetele bulb; scăpase, prinsă după proba lui)')
o('I04', BZ, '        e = taieAmanate();\n        if (e) return e;\n      }\n      return null;\n    };', '        return taieAmanate();\n      }\n      return null;\n    };', 'b',
  'o singură legare mergând pe trecere: al doilea cap se leagă ridicând freza (T, U)')
o('I05', BZ, '              if (legaturaDin(capat(mij), x.b, margine, p.raza)) { sQ = mij; hi = mij; } else lo = mij;', '              if (legaturaDin(capat(mij), amanate[0]!.b, margine, p.raza)) { sQ = mij; hi = mij; } else lo = mij;', 'b',
  'înjumătățirea judecă prima buclă rămasă, nu pe cea găsită: Q nu mai e primul punct de unde se leagă (T, U)')
# 3.Bt-6: legarea de pe oricare buclă tăiată în trecere, ridicând freza (a cincea recenzie), și locul în refuz.
o('J01', BZ, '    const em = taieMergand() ?? taieDeSus();', '    const em = taieMergand();', 'b',
  'fără legarea de sus: canalul cu camera, insulele, cei doi L, refuzați pe unele rotiri, ca în 3.Bt-5')
o('J02', BZ, "        m.push({ tip: 'taiere', la: { Z: -d }, avans: p.avansPlonjare });\n", '', 'b',
  'freza nu mai coboară în Q: legătura și bucla scurtă se „taie” la Z-ul de siguranță')
o('J03', BZ, "        m.push({ tip: 'taiere', la: { Z: -d }, avans: p.avansPlonjare });", "        m.push({ tip: 'rapida', la: { Z: -d } });", 'b',
  'coborârea în Q e o rapidă, nu cu avansul de plonjare')
o('J04', BZ, "        m.push({ tip: 'rapida', la: { Z: p.zSigur } });\n        m.push({ tip: 'rapida', la: { X: g.q.x, Y: g.q.y } });", "        m.push({ tip: 'rapida', la: { X: g.q.x, Y: g.q.y } });", 'b',
  'fără ridicare: freza merge în rapidă la adâncime, prin lemn, până în Q')
o('J05', BZ, "        taiate.push({ b: b0, inel, r: rad });\n      }\n      const e = taieAmanate();", "      }\n      const e = taieAmanate();", 'b',
  'inelul pe care a coborât freza nu intră între buclele tăiate: de pe el nu se mai leagă de sus (canalul cu camera)')
o('J06', BZ, '        ancora = { b: g.de.b, p: g.q, r: x.r };\n', '', 'b',
  'după legarea de sus, ancora rămâne bucla veche: întoarcerea prin Q e urmată de un salt pe alt inel („T”-ul cu camera)')
o('J07', BZ, '        e = taieAmanate() ?? taieMergand();', '        e = taieAmanate();', 'b',
  'după legarea de sus, freza nu mai merge pe bucla lui Q: al doilea cap se leagă ridicând-o încă o dată („T”-ul cu camera)')
o('J08', 'src/cam/parcurgere.ts', '      if (s0[mij + 1]! < L - EPS_RUPTURA) lo = mij + 1; else hi = mij;', '      if (s0[mij]! < L - EPS_RUPTURA) lo = mij + 1; else hi = mij;', 'b',
  'capatBucata ia segmentul de după: Q nu mai e capătul bucății de pe ancoră')
o('J09', BZ, '    x.index.vizita(largita(ds.cutie, prag), (j) => {', '    x.index.vizita(largita(ds.cutie, 0), (j) => {', 'b',
  'indexul marginii caută doar în cutia legăturii, nu la R de ea: o legătură paralelă cu peretele, sub R, trece')
o('J10', BZ, '      const { x: ramasa, cx, cy } = unde.filter((u) => u.cx <= stanga + TOL_LOC).reduce((a, u) => (u.cy < a.cy ? u : a));', '      const { x: ramasa, cx, cy } = unde[0]!;', 'b',
  'refuzul numește prima buclă rămasă, nu cea mai din stânga: alt motiv după vârful de pornire (doi lobi)')
# J11 (`bucatiRadacini`, bucățile rădăcinilor la R − ε) a plecat în 3.Bt-7, odată cu funcția: o buclă amânată se leagă doar de pe
# buclele rădăcinii ei (K01–K03).
o('J12', BZ, '          + `${BUCLA_COBORARE_MINIMA.toFixed(3)} mm: se taie după, la adâncime, legată de pe inelul de la ${g.de.inel.d.toFixed(3)} mm, `', '          + `${BUCLA_COBORARE_MINIMA.toFixed(3)} mm: se taie după, la adâncime, legată de pe inelul de la ${x.inel.d.toFixed(3)} mm, `', 'b',
  'avertismentul legării de sus spune inelul buclei scurte, nu pe cel al lui Q')

# 3.Bt-7: mărunțișurile recenziei lui 3.Bt-6. O buclă amânată se leagă doar de pe buclele rădăcinii ei (de unde a rămas freza,
# mergând pe ancoră, de sus), căutarea mergând sare buclele din alte rădăcini, departajarea refuzului cu toleranță, locul cu „;”,
# punctele căutării de sus fără plafon, marginea liniilor paralele o dată pe traseu.
PR = 'src/cam/paralel.ts'
o('K01', BZ, '        if (x.r !== laR) { k++; continue; }\n', '', 'b',
  'de unde a rămas freza, se leagă și o buclă din altă rădăcină: prin gâtul de 5,995 mm, după vârful de pornire')
o('K02', BZ, '            if (x.r !== ancora.r || !legaturaDin(', '            if (!legaturaDin(', 'b',
  'mergând pe ancoră, se judecă și buclele din alte rădăcini: inelul camerei trece pe lângă gura gâtului, iar lobul de după el se leagă pe unele rotiri (scăpase; prinsă după proba camerei cu bucla ei)')
o('K03', BZ, '        const sursa = taiate.filter((t) => t.r === x.r);', '        const sursa = taiate;', 'b',
  'legarea de sus și de pe buclele altor rădăcini (ramura `u.alta` de pe 3.Bt-6, fără bucăți): lobul de după gâtul de 5,995 mm, legat din noroc')
o('K04', BZ, 'const TOL_LOC = 1e-6;', 'const TOL_LOC = 0;', 'b',
  'departajarea fără toleranță: din doi lobi aliniați pe hârtie, refuzul numește pe cel de sus (5e-16 după offset)')
o('K05', BZ, 'lângă (${mm(cx)}; ${mm(cy)})', 'lângă (${mm(cx)}, ${mm(cy)})', 'b',
  'locul din refuz cu virgulă între coordonate: în română, „(13,087, 43,001)”')
o('K06', BZ, '  const n = Math.max(PUNCTE_PE_BUCLA_MINIM, Math.ceil(P / PAS_PE_BUCLA));\n  return Array.from', '  const n = Math.min(PUNCTE_PE_BUCLA_MAXIM, Math.max(PUNCTE_PE_BUCLA_MINIM, Math.ceil(P / PAS_PE_BUCLA)));\n  return Array.from', 'b',
  'punctele căutării de sus cu plafonul de 1 000: pe bucla de 1 300 mm, la 1,3 mm, fereastra de 0,742 mm scapă')
o('K07', BZ, '    const pe = puncte(candidati[k]!).map(', '    const pe = puncte(candidati[k]!).filter((_, i) => i % 2 === 0).map(', 'b',
  'căutarea de sus pe punctele din 2 în 2 (la 1 mm): fereastra de 0,742 mm scapă')
o('K08', BZ, '        if (la && laR === rad && legaturaLibera(la, start, margine, p.raza)) {', '        if (la && legaturaLibera(la, start, margine, p.raza)) {', 'b',
  'un inel se leagă direct și din altă rădăcină, prin gâtul cu ε mai îngust decât freza: lobul din stânga se taie cu plonjarea trecând prin gât (ca pe 3.Bt-6 și pe main; prinsă de proba lobului din stânga)')
o('K09', BZ, '        laR = rad;\n        inelIntrare = inel;', '        inelIntrare = inel;', 'b',
  'după coborârea pe un inel, rădăcina frezei nu se ține minte: nicio buclă scurtă legată de unde a rămas freza')
o('K10', BZ, '        laR = x.r;\n        e = taieAmanate() ?? taieMergand();', '        e = taieAmanate() ?? taieMergand();', 'b',
  'după legarea de sus, rădăcina frezei rămâne cea de dinainte: de pe bucla legată nu se mai leagă alta de unde e freza, ci prin Q (scăpase; prinsă după proba „T”-ului cu rampa în opoziție)')
o('K12', BZ, '    const taiate: BuclaTrecerii[] = [];\n', '    const taiate: BuclaTrecerii[] = ((p as unknown as { __t?: BuclaTrecerii[] }).__t ??= []);\n', 'b',
  'buclele tăiate ținute de la o trecere la alta: patrulaterul (b), din vârful 2, zigzagul la 3°, trei treceri, în opoziție, coboară în Q la −8 în lemn')
o('K13', BZ, "        m.push({ tip: 'taiere', la: { Z: -d }, avans: p.avansPlonjare });\n", "        m.push({ tip: 'taiere', la: { Z: -dp }, avans: p.avansPlonjare });\n", 'b',
  'coborârea în Q se oprește la fundul trecerii de dinainte: legătura și bucla scurtă coboară apoi în lemn')
o('K11', PR, 'if (dd < d && legaturaLibera(unde!, capat, margine, p.raza))', 'if (dd < d && legaturaLibera(unde!, capat, marginea(contur, insule), p.raza))', 'b',
  'marginea liniilor paralele făcută din nou la fiecare capăt candidat: mii de citiri pe insulă (8 × 8 insule)')
# 3.Bt-8 (ADR 0153 §2, a șaptea recenzie): rădăcinile la R − δ și cutiile candidaților legării de sus.
o('K14', BZ, 'export const DELTA_RADACINA = 1e-4;', 'export const DELTA_RADACINA = 0;', 'b',
  'rădăcinile la R, nu la R − δ: canalul lat exact cât freza (6,000 mm) desparte iar gaura de cheie, iar lobul se refuză')
o('K15', BZ, '    r = grupe.get(r) ?? r;\n', '', 'b',
  'rădăcinile din aceeași bucată de la R − δ nu se unesc: lobul de după canalul cât freza, refuzat cu „freza nu ajunge la ea”')
o('K16', BZ, 'export const DELTA_RADACINA = 1e-4;', 'export const DELTA_RADACINA = 1e-2;', 'b',
  'δ prea mare (0,01 mm, peste ε): gâturile de 5,991…5,999 mm se unesc, iar lobul de după ele se leagă prin gât, din noroc')
o('K17', BZ, '  const ordine = candidati.map((c, k) => ({ k, dc: distantaCutii(cutiaBuclei(c), cx) }))',
  '  const ordine = candidati.map((c, k) => ({ k, dc: distantaCutii(cutieContur(c), cx) }))', 'b',
  'cutiile candidaților legării de sus socotite din nou la fiecare căutare (ca în 3.Bt-7)')

# 3.Bt-9 (ADR 0153 §4, a opta recenzie): același drum în plan pe fiecare trecere, adâncimea de pornire a deschiderii de sub
# umăr și oracolul buzunarului pe mutările ei.
OB = 'test/oracles/buzunar.ts'
o('L01', BZ, '    return pun(intrareRampa(b, dp, d, cob.unghi, p, lungimePe));', '    return pun(intrareRampa(b, dp, d, cob.unghi, p));', 't',
  'rampa cu lungimea coborârii trecerii ei: pe trecerile inegale freza rămâne în locuri diferite, iar canalul cât freza se taie 6 mm dintr-odată')
o('L02', BZ, 'pun(intrareZigzag(b, dp, d, cob.unghi, cob.lungime, p, lungimePe))', 'pun(intrareZigzag(b, dp, d, cob.unghi, cob.lungime, p))', 't',
  'zigzagul cu rampele coborârii trecerii lui: pe trecerile inegale, alt număr de rampe, deci alt punct de ieșire (paritatea)')
o('L03', BZ, "intrareElice(c, cob.raza, qp, dp, d, cob.unghi, p.sens === 'urcare', p, lungimePe)", "intrareElice(c, cob.raza, qp, dp, d, cob.unghi, p.sens === 'urcare', p)", 't',
  'elicea cu lungimea coborârii trecerii ei: începe în alt unghi pe fiecare trecere inegală')
o('L04', BZ, 'Math.max(a, d - (k === 0 ? start : p.adancimi[k - 1]!)), 0)', 'Math.min(a, d - (k === 0 ? start : p.adancimi[k - 1]!)), Infinity)', 't',
  'lungimea pentru cea mai mică coborâre dintre treceri: pe cele mai adânci, rampa e a lor, deci drumul diferă')
o('L05', BZ, '    const dp = kp === 0 ? start : (p.adancimi[kp - 1] ?? start);', '    const dp = kp === 0 ? 0 : (p.adancimi[kp - 1] ?? start);', 't',
  'prima trecere pornește de la față, nu de la adâncimea de pornire: rampa deschiderii, de 6 mm pe lungimea pentru 3, de două ori mai abruptă decât unghiul')
o('L06', BZ, '  if (d1 !== undefined && !(start >= 0 && start < d1)) {', '  if (false) {', 't',
  'adâncimea de pornire nejudecată: de la 6 cu prima trecere la 6 (sau de la −1) programul se face')
o('L07', BZ, '  if (d1 !== undefined && !(start >= 0 && start < d1)) {', '  if (d1 !== undefined && !(start >= 0 && start <= d1)) {', 't',
  'pornirea chiar la prima trecere e primită: trecerea întâi n-ar coborî nimic')
o('L08', CB, 'const coborareDrum = (dp: number, d: number, lungimePe?: number): number => Math.max(d - dp, lungimePe ?? 0);',
  'const coborareDrum = (dp: number, d: number, lungimePe?: number): number => d - dp;', 't',
  'coborârea ignoră lungimea dată: rampa, zigzagul și elicea iar altfel pe fiecare trecere inegală')
o('L09', CB, '  const n = rampeZigzag(coborareDrum(dp, d, lungimePe), L, unghi);', '  const n = rampeZigzag(d - dp, L, unghi);', 't',
  'zigzagul numără rampele din coborârea trecerii lui: 18 rampe pe 3 mm, 35 pe 6, altă paritate, alt punct de ieșire')
o('L10', CB, '  const L = coborareDrum(dp, d, lungimePe) / tan(unghi);\n  const m: Miscare[] = [];\n  deasupra(m, start, dp, par);',
  '  const L = (d - dp) / tan(unghi);\n  const m: Miscare[] = [];\n  deasupra(m, start, dp, par);', 't',
  'rampa cu lungimea coborârii trecerii ei, în coborare.ts')
# L11 mutată în 3.Bt-11: după `d` vine nivelul canalelor.
o('L11', JB, 'incrustație cu pereți drepți, de la ${d} la ${t.adancime} mm${cuInsule}`, treceri, d,', 'incrustație cu pereți drepți, de la ${d} la ${t.adancime} mm${cuInsule}`, treceri, undefined,', 't',
  'deschiderea de sub umăr pornește de la față: rampa primei treceri, jumătate prin aer, altfel decât a doua (prima coborâre la Z0)')
o('L12', OB, '  for (const si of sectiuniInc) for (const m of si.mutari) judecate.add(m.k);\n', '', 't',
  'oracolul nu mai judecă mutările deschiderii: martorul de −15 trece')
# L13 mutată în 3.Bt-11 (a doua parte): eticheta deschiderii se recunoaște și după început, tăiată de linia postului.
o('L13', OB, "  return /(^|, )deschiderea de sub um[aă]r(,|$)/.test(s.descriere) || inceputTaiat(s, INCEPUT_DESCHIDERE);",
  "  return /(^|, )deschiderea de sub umăr(,|$)/.test(s.descriere) || inceputTaiat(s, INCEPUT_DESCHIDERE);", 't',
  'eticheta deschiderii cerută cu diacritice: postul scrie „umar”, deci oracolul n-o mai vede')
o('L14', OB, "    if (!m.rapida && e > inc.op.pas + TOL.pas) raporteaza('trecere', id,", "    if (!m.rapida && e > 3 * inc.op.pas + TOL.pas) raporteaza('trecere', id,", 't',
  'pe deschidere, pragul pasului întreit: martorul (9 mm sub freză, cu pasul de 3) trece, iar canalul tăiat 6 mm dintr-odată la fel')
o('L15', OB, "    if (m.rapida && e > TOL.rotunjire) raporteaza('rapida', id,", "    if (false) raporteaza('rapida', id,", 't',
  'pe deschidere, rapidele prin material nu se mai judecă')

# 3.Bt-10 (ADR 0153 §4, §5, a noua recenzie): lungimea rampei de pe deschidere, avertismentul canalului cât freza, oracolul
# buzunarului pe nivelurile incrustației cu pereți drepți.
CN = 'src/cam/canale.ts'
o('L16', BZ, 'Math.max(a, d - (k === 0 ? start : p.adancimi[k - 1]!)), 0)', 'Math.max(a, d - (k === 0 ? 0 : p.adancimi[k - 1]!)), 0)', 't',
  'lungimea coborârii socotită de la față pe prima trecere: rampa deschiderii de sub umăr, de două ori mai lungă decât (d₁ − d) / tan θ')
o('M01', CN, 'const DEPARTE = 0.05;', 'const DEPARTE = 1e9;', 'n',
  'niciun punct nu e destul de departe de rădăcini: canalul de 6,000 mm dintre camere rămâne netăiat fără avertisment')
# M02 mutată în 3.Bt-11: înjumătățirea pe diferența distanțelor a plecat, locul e punctul cel mai depărtat, prin secțiunea de aur.
# M02 mutată în 3.Bt-14: locul vine cu bucata lui.
o('M02', CN, 'q: f(u) >= dMax ? la(u) : la((P * cel) / n), piesa', 'q: la((P * cel) / n), piesa', 'n',
  'fără secțiunea de aur: locul e eșantionul cel mai depărtat, până la 0,05 mm alături de mijlocul canalului')
# M03 mutată în 3.Bt-12: locurile netăiate se unesc abia după judecată, la cel mult raza frezei; din 3.Bt-13, doar malurile;
# din 3.Bt-14, malurile după bucățile lor (`pragMaluri`).
o('M03', CN, 'const pragMaluri = (raza: number): number => Math.min(2 * DEPARTE, 2 * (raza - EPS_LEGATURA));',
  'const pragMaluri = (raza: number): number => 0 * raza;', 'n',
  'punctele aceluiași canal nu se adună: un avertisment pe fiecare mal al culoarului')
# M04 mutată în 3.Bt-11: tăierile apropiate vin din index, cu raza lor.
o('M04', CN, '  return puncte.every((q) => aproape.some((x) => x.d(q) <= x.raza + TOL_ACOPERIRE));', '  return puncte.some((q) => aproape.some((x) => x.d(q) <= x.raza + TOL_ACOPERIRE));', 'n',
  'discul „scos” când e scos un singur punct al lui: canalul dintre camere, atins de discurile de la capete, fără avertisment')
o('M05', CN, 'const PERETE_LIBER = 0.05;', 'const PERETE_LIBER = 3;', 'n',
  'se judecă doar locul, nu discul din jurul lui: canalul scurt (6 × 4), cu mijlocul atins de discurile camerelor, fără avertisment deși rămân colțuri pe pereți')
# M06 și M07 mutate în 3.Bt-11: locul „(x, y)”, lățimea în desen.
o('M06', CN, "  return `canalul de lângă (${mm(q.x)}, ${mm(q.y)}) e cât freza", "  return `canalul de lângă (${mm(q.x)}, ${mm(q.x)}) e cât freza", 'n',
  'locul din avertisment cu x în loc de y')
o('M07', CN, '    + `lărgește-l în desen la cel puțin ${mm(latime)} mm sau alege o freză mai mică`;', '    + `lărgește-l cu 0.001 mm sau alege o freză mai mică`;', 'n',
  'sfatul „lărgește-l cu 0,001 mm”: fals pentru un canal de 5,995 mm')
# M08 mutată în 3.Bt-11: rădăcinile nu mai vin din `job.ts`; canalele se caută la raza fiecărei freze a operației. Mutată din nou
# în 3.Bt-12: locurile tuturor razelor, pe un singur rând, se judecă abia după.
o('M08', CN, '  for (const raza of [...new Set(taieturi.map((t) => t.raza))]) for', '  for (const raza of [taieturi[0]!.raza]) for', 'n',
  'canalele se caută doar la raza frezei buzunarului: canalul lat exact cât freza de rest (3,000 mm cu Ø3) tace')
o('M09', JB, "          taieturiFrezelor.push({ miscari: tr.miscari, raza: r.scula.diametru / 2 });\n", '', 'n',
  'frezele de rest nu se socotesc: canalul scos de restul Ø3 e spus netăiat')
# M10 mutată în 3.Bt-11.
o('M10', JB, "        for (const a of avertismenteCanale(canaleNetaiate(contur, ci, taieturiFrezelor), nivel)) avertismente.push(`${t.idLume}: ${a}`);\n", '', 'n',
  'avertismentul canalului nu se pune în export')
o('N01', OB, "  const k = nivel === 'sus' ? (inc.spre === 'exterior' ? -inc.s : 0) :", "  const k = nivel === 'sus' ? 0 :", 'o',
  'nivelul de sus spre exterior judecat față de desen, nu față de desenul lărgit cu s: programul adevărat iese „dincolo de perete”')
o('N02', OB, " : nivel === 'jos' ? (inc.spre === 'exterior' ? 0 : inc.s) : 0;", " : nivel === 'jos' ? 0 : 0;", 'o',
  'deschiderea spre interior judecată față de desen: o mutare dusă 0,1 mm în umăr trece')
o('N03', OB, '  const rho = inc.rho, r = freza.raza + rho;', '  const rho = inc.rho, r = freza.raza;', 'o',
  'discul judecat fără ρ: ieșirea de 0,1 mm din nivel e sub ρ, deci trece')
o('N04', OB, '    return max - rho;\n', '    return max;\n', 'o',
  'ieșirea fără scăderea lui ρ: programul adevărat iese cu ρ peste tot pe perete')
o('N05', OB, '      freza = inc.freze.find((f, i) => i > 0 && f.numar === fel.numar);', '      freza = inc.freze[0];', 'o',
  'restul cu T2 judecat cu raza frezei operației: programul adevărat iese din nivel la colțuri')
o('N06', OB, '      nivel = nivelulDinainte.get(cheie);', "      nivel = 'sus';", 'o',
  'restul e mereu al nivelului de sus: restul deschiderii dus 0,1 mm în umăr trece (judecat față de desen)')
o('N07', OB, '    } else if (deschidereSubUmar(sec)) {', '    } else if (false) {', 'o',
  'deschiderea nerecunoscută: judecată ca nivelul de sus, cu fundul la d (fund peste tot)')
o('N08', OB, "      ids: new Set(contururi.map((c) => c.id)), contururi,", "      ids: new Set([contururi[contururi.length - 1]!.id]), contururi,", 'o',
  'doar conturul din afară recunoaște secțiunea: cu insula întâia, deschiderea nu se mai judecă (martorul de −15 trece)')
o('N09', OB, "      raporteaza('eticheta', sec.id, `linia ${sec.linie}: secțiunea „${sec.descriere}” a incrustației", "      if (false) raporteaza('eticheta', sec.id, `linia ${sec.linie}: secțiunea „${sec.descriere}” a incrustației", 'o',
  'o secțiune necunoscută a incrustației se sare fără nicio problemă')
o('N10', OB, '    if (fund !== null && zMin < -fund - TOL.fund) raporteaza(', '    if (false) raporteaza(', 'o',
  'fundul nivelurilor nu se judecă: coborârea la −15 trece de fund fără „fund”')
o('N11', OB, '    return in_ ? -d : d;\n', '    return d;\n', 'o',
  'distanța la desen fără semn: punctele din desen par în afara lui, deci programul adevărat iese peste tot')
o('N12', JB, '`${t.idLume}: deschiderea de sub umăr, incrustație cu pereți drepți, de la', '`${t.idLume}: incrustație cu pereți drepți, deschiderea de sub umăr, de la', 'o',
  'eticheta veche: cu un id lung, postul taie comentariul înainte de „umăr”, iar deschiderea e judecată ca nivelul de sus')

# 3.Bt-11 (ADR 0153 §5, a zecea recenzie): avertismentul canalului după regula generală (bucățile marginii de la R − ε departe
# de toate rădăcinile, la raza fiecărei freze, plafonul, lățimea în desen); oracolul: cheia desenului, etichetele incrustației;
# lucrarea: cheia regiunii fără numele frezelor de rest și ale dopului.
o('P01', CN, 'const BUCATA_MINIMA = 0.3;', 'const BUCATA_MINIMA = 0;', 'n',
  'orice bucată departe de rădăcini e un canal: vârful săgeții de 5° (colțul, nu un canal) e spus')
o('P02', CN, '        if (f1 < f2) { u0 = x1;', '        if (f1 > f2) { u0 = x1;', 'n',
  'secțiunea de aur caută minimul: locul cade pe eșantion, alături de mijlocul canalului')
o('P03', CN, "        if (distantaLaSegment(q, s.a, s.b, s.s) <= DEPARTE) { dist[k] = -1; dPrec = DEPARTE; continue; }",
  "        if (distantaLaSegment(q, s.a, s.b, s.s) <= 1e9) { dist[k] = -1; dPrec = DEPARTE; continue; }", 'n',
  'segmentul vecinului spune mereu „aproape”: niciun canal nu se mai găsește după primul eșantion')
o('P04', CN, '  const toate = bucle.flatMap((b) => segmenteCuCutii(b));', '  const toate = bucle.slice(0, 1).flatMap((b) => segmenteCuCutii(b));', 'n',
  'indexul ține doar prima rădăcină: marginea de lângă celelalte pare departe, deci avertismente false')
o('P05', CN, '          cutii.push({ minX: c.x - rc, minY: c.y - rc, maxX: c.x + rc, maxY: c.y + rc });',
  '          cutii.push({ minX: Math.min(a.x, b.x), minY: Math.min(a.y, b.y), maxX: Math.max(a.x, b.x), maxY: Math.max(a.y, b.y) });', 'n',
  'cutia arcului din capete, fără rază: arcele care scot discul nu mai vin din index, deci avertismente false')
o('P06', CN, '  t.index.vizita({ minX: p.x - rho, minY: p.y - rho, maxX: p.x + rho, maxY: p.y + rho }, (i) => {',
  '  t.index.vizita({ minX: p.x, minY: p.y, maxX: p.x, maxY: p.y }, (i) => {', 'n',
  'discul caută tăierile doar în centrul lui: cele care-i scot marginea lipsesc, deci avertismente false')
o('P07', CN, '  const latime = Math.max(0.001, 2 * raza + 0.001 - 2 * (nivel?.delta ?? 0));', '  const latime = Math.max(0.001, 2 * raza + 0.001 + 2 * (nivel?.delta ?? 0));', 'n',
  'lățimea în desen cu semnul greșit: deschiderea cere 0,001 mm, nu 12,001')
o('P08', JB, '              lat !== undefined && !spreExterior ? { delta: -lat, unde: `în deschiderea de sub umăr (desenul micșorat cu ${lat} mm)` } : undefined);',
  '              undefined);', 'n',
  'deschiderea nu-și spune nivelul: sfatul cere 6,001 mm pe un desen care are deja 12')
o('P09', CN, 'const CANALE_SPUSE = 5;', 'const CANALE_SPUSE = 1e9;', 'n',
  'fără plafon: grila de 12 × 12 insule dă 159 de avertismente aproape la fel')
o('P10', CN, "      : `${n} ${n % 100 === 0 || n % 100 >= 20 ? 'de ' : ''}canale cât freza sau mai înguste nu se taie`;",
  "      : `${n} canale cât freza sau mai înguste nu se taie`;", 'n',
  '„încă 154 canale”: fără „de”')
o('Q01', OB, "            const cheie = `${inst.id}\\u0000${cheieDesen(op)}`;",
  "            const cheie = `${inst.id}\\u0000${JSON.stringify({ ...op, id: undefined, noduri: undefined })}`;", 'o',
  'cheia veche (tot JSON-ul operației): litera cu gol pe două operații cu alt rang e judecată ca două desene')
o('Q02', OB, '  const freza = (s: SculaO): Record<string, unknown> => ({ numar: s.numar, diametru: s.diametru, forma: s.forma ?? null });',
  '  const freza = (s: SculaO): Record<string, unknown> => ({ ...s });', 'o',
  'freza intră în cheie cu numele și regimul: alt nume al frezei desparte desenul')
o('Q03', OB, "    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map(", "    return `{${Object.keys(o).filter((k) => o[k] !== undefined).map(", 'o',
  'cheile neordonate: aceeași coborâre scrisă în altă ordine desparte desenul')
# Q04 și Q05 mutate în 3.Bt-11 (a doua parte): locașul și nivelul de sus, prin `nivelSusSauLocas` (și după început).
o('Q04', OB, "  return felSectiune(s).fel === 'rest' || deschidereSubUmar(s) || nivelSusSauLocas(s);", '  return true;', 'o',
  'orice secțiune a unui contur al desenului e a incrustației: profilul de pe același element e „etichetă necunoscută”')
o('Q05', OB, "  return felSectiune(s).fel === 'rest' || deschidereSubUmar(s) || nivelSusSauLocas(s);",
  "  return deschidereSubUmar(s) || nivelSusSauLocas(s);", 'o',
  'restul cu o freză nu mai e al incrustației: restul deschiderii dus în umăr nu se judecă față de umăr')
o('Q06', OB, '  const rest = (r: FrezaRestO): Record<string, unknown> => ({ ...freza(r.scula), pasLateral: r.pasLateral });',
  '  const rest = (r: FrezaRestO): Record<string, unknown> => ({ ...r });', 'o',
  'frezele de rest intră în cheie cu numele: litera cu gol, cu alt nume al restului, e judecată ca două desene')
o('R01', 'src/cam/incrustatieDreapta.ts', '    pasLateral: op.pasLateral ?? null, rest: op.rest?.map(taie) ?? null,',
  '    pasLateral: op.pasLateral ?? null, rest: op.rest ?? null,', 'o',
  'lucrarea compară frezele de rest cu tot cu numele: gaura și litera se taie ca două buzunare, insula literei se scoate')
o('R02', 'src/cam/incrustatieDreapta.ts', "    incrustatie: inc && inc.fel === 'drept' && inc.frezeDop ? { ...inc, frezeDop: inc.frezeDop.map(taie) } : inc ?? null,",
  '    incrustatie: inc ?? null,', 'o',
  'lucrarea compară frezele dopului cu tot cu numele: alt nume al frezei dopului desparte litera de gaura ei')

# 3.Bt-11, a doua parte (recenzia lui 3.Bt-10 cu Opus): fundul nivelului de sus la gaură, marja câmpului pe pașii scurți, restul
# din alt fișier, etichetele tăiate de linia postului, plasa pe fiecare nivel; plus otrăvurile scăpate ale recenzentului (X02–X08).
o('S01', OB, "  const fund = nivel === 'sus' ? inc.d : inc.D;", "  const fund = inc.D === null ? null : nivel === 'sus' ? inc.d : inc.D;", 'o',
  'la gaură, oracolul sare și fundul nivelului de sus: umărul coborât cu 0,4 mm trece')
o('S02', JB, "        const sus = jos && d !== undefined ? adancimiTreceri(d, t.pas) : undefined;",
  "        const sus = jos && d !== undefined ? adancimiTreceri(op.incrustatie.locas === 'gaura' ? d + 0.4 : d, t.pas) : undefined;", 'o',
  'la gaură, umărul tăiat cu 0,4 mm mai jos (nivelul de sus până la d + 0,4)')
o('S03', OB, "    for (const q of puncte) taie(camp, q[0], q[1], q[2], p, Math.min(sigma / 2, (m.lungime * (tb - ta)) / n / 2));",
  "    for (const q of puncte) taie(camp, q[0], q[1], q[2], p, sigma / 2);", 'r',
  'marja de σ/2 pe pașii de 0,02 ai restului: lemnul de sub eșantionul următor e tăiat dinainte, deci restul coborât la −9 trece')
o('S04', OB, "    const cheie = sec.id;", "    const cheie = `${sec.fisier}\\u0000${sec.id}`;", 'o',
  'restul legat de nivelul din același fișier: cu fiecare sculă în fișierul ei, restul e „etichetă necunoscută”')
o('S05', OB, "const inceputTaiat = (s: Sectiune, inceput: string): boolean => s.taiata && s.descriere.length > 0 && inceput.startsWith(s.descriere);",
  "const inceputTaiat = (s: Sectiune, inceput: string): boolean => false;", 'o',
  'descrierile tăiate de post nu se recunosc: cu id-uri lungi, restul și deschiderea se sar (coborârea la −15 trece)')
o('S06', OB, "const LINIA_POST = 70;", "const LINIA_POST = 71;", 'o',
  'linia postului greșită: nicio etichetă nu pare tăiată, deci descrierile tăiate nu se recunosc')
o('S07', OB, "  if (r || inceputTaiat(s, INCEPUT_REST)) return { fel: 'rest', numar: s.scula ?? -1 };",
  "  if (r) return { fel: 'rest', numar: s.scula ?? -1 };", 'o',
  '„buzunar, restu” nu e un rest: restul cu id lung e judecat ca buzunarul desenului, adică nu se judecă')
o('S08', OB, "  if (r && !(s.taiata && r[0].length === s.descriere.length)) return { fel: 'rest', numar: Number(r[1]) };",
  "  if (r) return { fel: 'rest', numar: Number(r[1]) };", 'o',
  'numărul tăiat de post e luat drept al frezei: restul cu T12, tăiat după „T1”, e „etichetă necunoscută”')
o('S09', OB, "    for (const nivel of inc.treapta ? (['sus', 'jos'] as const) : (['locas'] as const)) {",
  "    for (const nivel of inc.treapta ? (['sus'] as const) : (['locas'] as const)) {", 'o',
  'plasa doar pe nivelul de sus: o deschidere nerecunoscută se sare fără nicio problemă')
o('S10', OB, "  return /incrustati/.test(s.descriere) || inceputTaiat(s, INCEPUT_LOCAS);", "  return /incrustati/.test(s.descriere);", 'o',
  '„incr” nu e nivelul de sus: cu id-uri lungi, programul adevărat „nu taie nimic pe nivelul de sus”')
o('S11', OB, "  return /(^|, )deschiderea de sub um[aă]r(,|$)/.test(s.descriere) || inceputTaiat(s, INCEPUT_DESCHIDERE);",
  "  return /(^|, )deschiderea de sub um[aă]r(,|$)/.test(s.descriere);", 'o',
  '„deschiderea de” nu e deschiderea: cu id-uri lungi, programul adevărat „nu taie nimic în deschiderea de sub umăr”')
o('X02', CN, "function laArc(p: Punct, a: Punct, b: Punct, c: Punct, trigonometric: boolean): number {\n",
  "function laArc(p: Punct, a: Punct, b: Punct, c: Punct, trigonometric: boolean): number {\n  if (Number.isFinite(p.x)) return Infinity;\n", 'n',
  'arcele nu scot nimic: coroana scoasă de restul Ø3, pe inele rotunde, e spusă netăiată')
o('X03', CN, "const PUNCTE_DISC = [24, 12] as const;", "const PUNCTE_DISC = [4, 2] as const;", 'n',
  'discul judecat doar pe axe: fâșia de pe peretele canalului scurt oblic (la 120°) nu se vede')
o('X04', CN, "const PERETE_LIBER = 0.05;", "const PERETE_LIBER = 0.2;", 'n',
  'fâșia de 0,09 mm de pe peretele canalului scurt (1,5 mm) nu se mai judecă: canalul tace')
# X05 mutată în 3.Bt-12: pereții (conturul și insulele) într-un singur index.
o('X05', CN, "  const toate = [contur, ...insule].flatMap((c) => segmenteCuCutii(c).map((x, i) => ({ ...x, c, i })));",
  "  const toate = [contur].flatMap((c) => segmenteCuCutii(c).map((x, i) => ({ ...x, c, i })));", 'n',
  'insulele nu se socotesc la perete: discul dintre două insule ajunge în ele, deci canalul scos de rest e spus netăiat')
o('X06', OB, "        raporteaza('program', id, `freza incrustației cu pereți drepți nu taie nimic ${",
  "        if (false) raporteaza('program', id, `freza incrustației cu pereți drepți nu taie nimic ${", 'o',
  'plasa scoasă: o tăietură a incrustației a cărei etichetă e a altui element se sare pe tăcute')
o('X07', OB, "const PAS_PERETE_INC = 0.05;", "const PAS_PERETE_INC = 5;", 'o',
  'pereții judecați din 5 în 5 mm: ieșirea din locaș de la mijlocul unei mutări lungi (lângă colțul intrând) trece')
o('X08', CN, "const DEPARTE = 0.05;", "const DEPARTE = 0.6;", 'n',
  'pragul de 0,6 mm: pe canalul scurt (1,5 mm), marginea de la R − ε nu e destul de departe de rădăcini, deci canalul tace')

SETURI = {
    'm': ['test/unit/incrucisari.test.ts', 'test/unit/export.incrucisari.test.ts'],
    'b': ['test/unit/buzunar.inelMic.test.ts', 'test/unit/buzunar.coborare.test.ts', 'test/unit/buzunar.legare.test.ts',
          'test/unit/buzunar.legareTrecere.test.ts', 'test/unit/buzunar.numaratori.test.ts'],
    't': ['test/unit/buzunar.treceri.test.ts', 'test/unit/incrustatieDreapta.treapta.pas.test.ts'],
    'n': ['test/unit/buzunar.canale.test.ts', 'test/unit/buzunar.canale.general.test.ts', 'test/unit/buzunar.canale.maluri.test.ts'],
    'o': ['test/unit/incrustatieDreapta.oracol.buzunar.test.ts', 'test/unit/incrustatieDreapta.treapta.pas.test.ts'],
    'r': ['test/unit/buzunar.oracol.rest.test.ts', 'test/unit/incrustatieDreapta.oracol.buzunar.test.ts'],
    'i': ['test/unit/incrustatieDreapta.refuzuri.test.ts', 'test/unit/incrustatieDreapta.dop.test.ts', 'test/unit/incrustatieDreapta.potrivire.test.ts'],
}
E2E = ['test/e2e/export.incrucisari.spec.ts']
