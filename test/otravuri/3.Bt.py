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
o('C07', BZ, "        if (r === SCURTA) { amanate.push({ b: b0, inel }); continue; }", "        if (r === SCURTA) continue;", 'b',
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
o('H08', BZ, '        inelIntrare = inel;\n        ancora = { b, p: r };\n', '        inelIntrare = inel;\n', 'b',
  'bucla pe care a coborât freza nu devine ancoră: gaura de cheie cu zigzagul la 0,5°, refuzată din nou')
o('H09', BZ, '          la = start;\n          ancora = { b, p: start };\n', '          la = start;\n', 'b',
  'inelul legat de pe alt inel nu devine ancoră: freza caută pe un inel dinăuntru, nu pe ultimul tăiat (steaua cu rampa)')
o('H10', BZ, '    const em = taieMergand() ?? taieDeSus();', '    const em = taieDeSus();', 'b',
  'fără legarea mergând pe bucla tăiată: capetele canalelor se leagă ridicând freza, cu altă mutare și alt avertisment')
o('H11', BZ, "          + 'ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică',", "          + 'ajunge la ea de pe niciun inel tăiat; alege plonjarea, un unghi mai mare sau o freză mai mică',", 'b',
  'refuzul propune iar un unghi mai mare, care nu ajută: pe o buclă sub π mm, orice unghi e o plonjare deghizată')
o('H12', BZ, 'export const BUCLA_COBORARE_MINIMA = 2 * Math.PI * COBORARE_MINIME.raza;', 'export const BUCLA_COBORARE_MINIMA = Math.PI * COBORARE_MINIME.raza;', 'b',
  'pragul la jumătate: gaura de R 3,4 primește iar rampa pe bucla ei de 2,513 mm, o plonjare deghizată')

# 3.Bt-6: legările mergând pe ancoră, mai multe într-o trecere (mărunțișurile recenziei lui 3.Bt-5, cerute de coordonator).
o('I01', BZ, '        ancora = { b: ancora.b, p: g.q };\n        inapoi = [g.q];', '        ancora = { b: ancora.b, p: g.q };\n        inapoi = [];', 'b',
  'după o buclă legată mergând, freza nu se mai întoarce prin Q: sare de pe cap pe inel, pe alt drum (T, U)')
o('I02', BZ, '        ancora = { b: ancora.b, p: g.q };', '        ancora = { b: ancora.b, p: ancora.p };', 'b',
  'ancora rămâne în punctul vechi: a doua legătură caută de la început, nu din Q, iar freza sare pe inel (T, U)')
o('I03', BZ, '          ancora = { b, p: start };\n          inapoi = [];\n', '          ancora = { b, p: start };\n', 'b',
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
o('J05', BZ, "        taiate.push({ b: b0, inel });\n      }\n      const e = taieAmanate();", "      }\n      const e = taieAmanate();", 'b',
  'inelul pe care a coborât freza nu intră între buclele tăiate: de pe el nu se mai leagă de sus (canalul cu camera)')
o('J06', BZ, '        ancora = { b: g.de.b, p: g.q };\n', '', 'b',
  'după legarea de sus, ancora rămâne bucla veche: întoarcerea prin Q e urmată de un salt pe alt inel („T”-ul cu camera)')
o('J07', BZ, '        e = taieAmanate() ?? taieMergand();', '        e = taieAmanate();', 'b',
  'după legarea de sus, freza nu mai merge pe bucla lui Q: al doilea cap se leagă ridicând-o încă o dată („T”-ul cu camera)')
o('J08', 'src/cam/parcurgere.ts', '      if (s0[mij + 1]! < L - EPS_RUPTURA) lo = mij + 1; else hi = mij;', '      if (s0[mij]! < L - EPS_RUPTURA) lo = mij + 1; else hi = mij;', 'b',
  'capatBucata ia segmentul de după: Q nu mai e capătul bucății de pe ancoră')
o('J09', BZ, '    x.index.vizita(largita(ds.cutie, prag), (j) => {', '    x.index.vizita(largita(ds.cutie, 0), (j) => {', 'b',
  'indexul marginii caută doar în cutia legăturii, nu la R de ea: o legătură paralelă cu peretele, sub R, trece')
o('J10', BZ, '      unde.sort((u, v) => u.cx - v.cx || u.cy - v.cy);\n', '', 'b',
  'refuzul numește prima buclă rămasă, nu cea mai din stânga: alt motiv după vârful de pornire (doi lobi)')
o('J11', BZ, '  const o = offsetRegiune(contur, insule, -(raza - EPS_LEGATURA));', '  const o = offsetRegiune(contur, insule, -raza);', 'b',
  'bucățile rădăcinilor la R, nu la R − ε: gâtul de 5,995 mm nu mai leagă rădăcinile')
o('J12', BZ, '          + `${BUCLA_COBORARE_MINIMA.toFixed(3)} mm: se taie după, la adâncime, legată de pe inelul de la ${g.de.inel.d.toFixed(3)} mm, `', '          + `${BUCLA_COBORARE_MINIMA.toFixed(3)} mm: se taie după, la adâncime, legată de pe inelul de la ${x.inel.d.toFixed(3)} mm, `', 'b',
  'avertismentul legării de sus spune inelul buclei scurte, nu pe cel al lui Q')

SETURI = {
    'm': ['test/unit/incrucisari.test.ts', 'test/unit/export.incrucisari.test.ts'],
    'b': ['test/unit/buzunar.inelMic.test.ts', 'test/unit/buzunar.coborare.test.ts', 'test/unit/buzunar.legare.test.ts',
          'test/unit/buzunar.legareTrecere.test.ts'],
    'i': ['test/unit/incrustatieDreapta.refuzuri.test.ts', 'test/unit/incrustatieDreapta.dop.test.ts', 'test/unit/incrustatieDreapta.potrivire.test.ts'],
}
E2E = ['test/e2e/export.incrucisari.spec.ts']
