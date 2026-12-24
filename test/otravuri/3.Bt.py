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
o('C10', BZ, '    const ramasa = amanate[0];', '    const ramasa = undefined as typeof amanate[0] | undefined;', 'b',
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
o('H04', BZ, '  return start && legaturaLibera(q, start, margine, raza) ? { drum, q, b, start } : null;', '  return start ? { drum, q, b, start } : null;', 'b',
  'legătura de pe bucla tăiată nu se mai judecă: bucla amânată se leagă prin perete, din punctul în care a rămas freza')
o('H05', BZ, "          if (Math.hypot(u.x - aici.x, u.y - aici.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: u.x, Y: u.y }, avans: p.avans });\n", '', 'b',
  'freza nu se mai întoarce pe legăturile pe care a venit: sare de pe bucla legată pe bucla tăiată, pe alt drum')
o('H06', BZ, '        if (ancora) inapoi.push(la);\n', '', 'b',
  'originea legăturii nu se ține minte: drumul înapoi pe bucla-ancoră lipsește după o buclă legată de unde a rămas freza')
o('H07', BZ, '            for (let lo = (P * (i - 1)) / n, hi = (P * i) / n; i > 0 && hi - lo > EPS_PE_BUCLA;) {', '            for (let lo = (P * (i - 1)) / n, hi = (P * i) / n; false && hi - lo > EPS_PE_BUCLA;) {', 'b',
  'fără înjumătățire: Q e punctul grilei de 0,5 mm, nu primul punct de unde legătura e liberă')
o('H08', BZ, '        inelIntrare = inel;\n        ancora = { b, p: r };\n', '        inelIntrare = inel;\n', 'b',
  'bucla pe care a coborât freza nu devine ancoră: gaura de cheie cu zigzagul la 0,5°, refuzată din nou')
o('H09', BZ, '          la = start;\n          ancora = { b, p: start };\n', '          la = start;\n', 'b',
  'inelul legat de pe alt inel nu devine ancoră: freza caută pe un inel dinăuntru, nu pe ultimul tăiat (steaua cu rampa)')
o('H10', BZ, '    const em = taieMergand();\n    if (em) return { ok: false, motiv: em };\n', '', 'b',
  'fără legarea mergând pe bucla tăiată: gaura de cheie și canalele cu capetele rotunde, refuzate ca în 3.Bt-4')
o('H11', BZ, "          + 'la ea de pe un inel tăiat; alege plonjarea sau o freză mai mică',", "          + 'la ea de pe un inel tăiat; alege plonjarea, un unghi mai mare sau o freză mai mică',", 'b',
  'refuzul propune iar un unghi mai mare, care nu ajută: pe o buclă sub π mm, orice unghi e o plonjare deghizată')
o('H12', BZ, 'export const BUCLA_COBORARE_MINIMA = 2 * Math.PI * COBORARE_MINIME.raza;', 'export const BUCLA_COBORARE_MINIMA = Math.PI * COBORARE_MINIME.raza;', 'b',
  'pragul la jumătate: gaura de R 3,4 primește iar rampa pe bucla ei de 2,513 mm, o plonjare deghizată')

SETURI = {
    'm': ['test/unit/incrucisari.test.ts', 'test/unit/export.incrucisari.test.ts'],
    'b': ['test/unit/buzunar.inelMic.test.ts', 'test/unit/buzunar.coborare.test.ts', 'test/unit/buzunar.legare.test.ts'],
    'i': ['test/unit/incrustatieDreapta.refuzuri.test.ts', 'test/unit/incrustatieDreapta.dop.test.ts', 'test/unit/incrustatieDreapta.potrivire.test.ts'],
}
E2E = ['test/e2e/export.incrucisari.spec.ts']
