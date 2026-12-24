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
# ── Coborârea pe o buclă scurtă la care nu se ajunge (completarea din recenzie) ──────────────────────────────────────────
o('C11', BZ, "    if (cob.fel !== 'plonjare') {\n      const mica", "    if (false) {\n      const mica", 'b',
  'fără coborârea pe bucla la care nu se ajunge: steaua și ganterele, refuzate (cum era în prima formă a lui 3.Bt)')
# Din 3.Bt-4, pe regula nouă: freza coboară cel puțin COBORARE_PE_TURA_MINIMA la o tură (ancorele mutate).
o('C12', BZ, ' >= COBORARE_PE_TURA_MINIMA;', ' >= 0;', 'b',
  'fără prag: rampa se înfășoară de ~19 000 de ori pe bucla de 0,003 mm a buzunarului cât freza (auditul, constatarea 9)')
o('C13', BZ, 'export const COBORARE_PE_TURA_MINIMA = 0.002;', 'export const COBORARE_PE_TURA_MINIMA = 0.02;', 'b',
  'pragul prea sus: ganterele (0,0184 mm pe tură), refuzate deși pe main mergeau')
o('C14', BZ, '    const scurta = !peScurta && lungimeBucla(b)', '    const scurta = lungimeBucla(b)', 'b',
  'coborârea forțată pe bucla scurtă nu se face (intra o amână din nou): refuzul')
o('C15', BZ, "n % 100 === 0 || n % 100 >= 20 ? ", "false ? ", 'b', 'avertismentul scrie „52 ture”, fără „de”')
o('C16', BZ, '      if (c) {\n        // Punctul buclei cel mai apropiat de centru', '      if (c && !scurta) {\n        // Punctul buclei cel mai apropiat de centru', 'b',
  'elicea care încape e refuzată pe bucla scurtă: amânată, deși n-are nevoie de lungimea buclei')
# ── Incrustația cu pereți drepți ─────────────────────────────────────────────────────────────────────────────────────
o('D01', JB, "    if (t.tip !== 'buzunar') continue;\n", "    if (t.tip !== 'buzunar' || aparte(t)) continue;\n", 'i',
  'buzunarul incrustației iar ignoră pe tăcute urechile, rampa, intrările, degajările, despărțirea și latura')
o('D02', JB, "    if (aparte(t)) continue;\n    if (esteCaleDeschisa(t.forma))", "    if (esteCaleDeschisa(t.forma))", 'i',
  'buzunarul incrustației intră între buzunarele foii (insulele, par-impar), deși e regiunea lui')

# 3.Bt-3: plafonul pe toată adâncimea (recenzia de rezervă a lui 3.Bt-2), zigzagul pe lungimea lui, acordul.
# C17, C19 și C22 (plafonul pe mutări, tura plină numărată, avertismentul pe trecere) au plecat odată cu plafonul pe mutări
# (3.Bt-4): funcțiile lor nu mai există; în locul lor, G01–G08, pe regula nouă.
o('C18', BZ, "return rampeZigzag(dd, cob.fel === 'zigzag' ? Math.min(cob.lungime, P) : P, cob.unghi);", 'return rampeZigzag(dd, P, cob.unghi);', 'b',
  'turele zigzagului socotite pe toată bucla, nu pe lungimea lui')
o('C20', BZ, 'd - (k === 0 ? 0 : (adancimi[k - 1] ?? 0))', 'd', 'b', 'fiecare trecere socotită cu toată adâncimea de până la ea')
o('C21', BZ, "n === 1 ? '1 tură' : ", '', 'b', 'o singură tură scrisă „1 ture”')

# 3.Bt-4: bucla aproape punct se judecă după cât coboară freza la o tură (recenzia de rezervă a lui 3.Bt-3), nu după mutări.
o('G01', BZ, 'coborarePeTura(x.b, cob) >= COBORARE_PE_TURA_MINIMA', 'coborarePeTura(x.b, cob) / numarSegmente(x.b) >= COBORARE_PE_TURA_MINIMA', 'b',
  'pragul împărțit la segmentele buclei: canalul cu capetele din 64 de laturi, refuzat deși bucla nu e aproape punct')
o('G02', BZ, "return coborarePeRampa(cob.fel === 'zigzag' ? Math.min(cob.lungime, P) : P, cob.unghi);", 'return coborarePeRampa(P, cob.unghi);', 'b',
  'coborârea pe tură a zigzagului socotită pe toată bucla, nu pe lungimea lui')
o('G03', BZ, 'export const COBORARE_PE_TURA_MINIMA = 0.002;', 'export const COBORARE_PE_TURA_MINIMA = 0.0019;', 'b',
  'pragul mai jos: R 3,0059 (0,00194 mm pe tură) trece')
o('G04', BZ, '`${textTure(tureCoborareTotale(x.b, cob, p.adancimi))} pe toată adâncimea`', '`${textTure(tureCoborareScurta(x.b, cob, d - dp))} pe toată adâncimea`', 'b',
  'avertismentul spune turele trecerii: cu trecerile inegale, aceeași buclă iese de mai multe ori, cu alt număr')
o('G05', BZ, '${coborarePeTura(ramasa.b, cob).toFixed(5)}', '${COBORARE_PE_TURA_MINIMA.toFixed(5)}', 'b',
  'refuzul spune pragul în locul coborârii buclei pe tură')
o('G06', CB, '  return lungime * tan(unghi);', '  return lungime * Math.sin((unghi * Math.PI) / 180);', 'b',
  'coborârea pe rampă cu sinusul în loc de tangentă')
o('G07', BZ, "  if (cob.fel === 'plonjare') return Infinity;", "  if (cob.fel === 'plonjare' || cob.fel === 'elice') return Infinity;", 'b',
  'elicea care nu încape scapă de prag: buzunarul cât freza, cu elicea, trece')
o('G08', BZ, '  for (const [k, d] of adancimi.entries()) n += tureCoborareScurta', '  for (const [k, d] of adancimi.entries()) if (k > 0) n += tureCoborareScurta', 'b',
  'turele primei treceri lipsesc din total')

SETURI = {
    'm': ['test/unit/incrucisari.test.ts', 'test/unit/export.incrucisari.test.ts'],
    'b': ['test/unit/buzunar.inelMic.test.ts', 'test/unit/buzunar.coborare.test.ts'],
    'i': ['test/unit/incrustatieDreapta.refuzuri.test.ts', 'test/unit/incrustatieDreapta.dop.test.ts', 'test/unit/incrustatieDreapta.potrivire.test.ts'],
}
E2E = ['test/e2e/export.incrucisari.spec.ts']
