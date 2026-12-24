# Lista de otrăvuri a feliei 16.B↑a (roundover cu decalare; ADR 0306 §5, cu precizarea din 29.11), aleasă de autor: raza
# drumului cu decalarea, refuzurile lucrării (spre piesă sub r(0), spre deșeu sub retragerea muchiei la adâncime, pe alte
# operații), trecerea câmpului în lume și în schemă, regula ferestrei (unde se aplică, semnul, limita spre deșeu, ce scrie
# Exportă), rândul „pe hârtie” (retragerea, umărul) și, în fereastră, câmpul, nota, refuzul și citirea înapoi din document.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`
# în clonă).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


JB = 'src/cam/job.ts'
LU = 'src/model/lume.ts'
SC = 'src/model/schemaDocument.ts'
ER = 'src/ui/exportRand.ts'
EG = 'src/ui/exportGrupuri.ts'
VO = 'src/app/valoriOperatii.ts'
HE = 'src/app/hartieExport.ts'
EC = 'src/app/ExportConectat.tsx'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# ── Lucrarea ─────────────────────────────────────────────────────────────────────────────────────────────────────────
o('A01', JB, "fundProfil(t.scula.forma.puncte) + (t.decalare ?? 0) : t.scula.diametru / 2);", "fundProfil(t.scula.forma.puncte) : t.scula.diametru / 2);", 'm',
  'drumul fără decalare: marginea de azi, oricare ar fi câmpul')
o('A02', JB, "fundProfil(t.scula.forma.puncte) + (t.decalare ?? 0) : t.scula.diametru / 2);", "fundProfil(t.scula.forma.puncte) - (t.decalare ?? 0) : t.scula.diametru / 2);", 'm',
  'semnul decalării întors: umărul ar ieși spre deșeu')
o('A03', JB, "        if (dec <= -r0) {", "        if (dec < -r0 - 1) {", 'm', 'spre piesă, decalarea cât fundul plat (și peste) lăsată: centrul frezei pe desen')
o('A04', JB, "        const peste = retragereMuchie(pf.puncte, o.adancime);", "        const peste = o.scula.diametru / 2 - r0;", 'm',
  'spre deșeu, limita înălțimii pline la orice adâncime: freza poate rămâne toată în deșeu')
o('A05', JB, "        if (dec >= peste) {", "        if (dec > peste) {", 'm', 'spre deșeu, decalarea chiar cât retragerea lăsată (freza doar atinge muchia)')
o('A06', JB, "      if (o.decalare !== undefined && !(pf?.tip === 'profil' && o.tip === 'profil' && o.latura !== 'pe-linie')) {",
  "      if (false && o.decalare !== undefined) {", 'm', 'decalarea lăsată pe linie, pe bilă, pe buzunar (ignorată pe tăcute)')
o('A07', LU, "...(o.decalare !== undefined ? { decalare: o.decalare } : {}),", '', 'm', 'decalarea nu ajunge la tăietură: marginea de azi')
o('A08', SC, "  decalare: v.optional(v.pipe(finit, v.minValue(-PLAFON.diametruScula / 2), v.maxValue(PLAFON.diametruScula / 2))),\n", '', 'm',
  'schema nu judecă decalarea: un text sau NaN trec ușa')
# ── Fereastra (partea pură) ──────────────────────────────────────────────────────────────────────────────────────────
o('A09', ER, "  return p.tip === 'profil' && p.latura !== 'pe-linie' && p.formaScula === 'profil';", "  return p.tip === 'profil' && p.formaScula === 'profil';", 'm',
  'câmpul decalării și pe canelură (pe linie)')
o('A10', ER, "  const d = citesteNumar(text, true);\n  if (d === null) return 'numar';", "  const d = citesteNumar(text);\n  if (d === null) return 'numar';", 'm',
  'semnul nu se citește: decalarea spre piesă refuzată ca „nu e număr”')
o('A11', ER, "  if (d !== null) return retragereProfilRand(puncte, d);\n", '', 'm', 'fereastra lasă spre deșeu limita înălțimii pline la orice adâncime')
o('A12', ER, "  const d = citesteNumar((p.decalare ?? '').trim(), true);\n  return d !== null && d !== 0 ? d : undefined;",
  "  const d = citesteNumar((p.decalare ?? '').trim(), true);\n  return d ?? undefined;", 'm', 'Exportă scrie decalarea 0 (o comandă fără schimbare)')
o('A13', ER, "    if (hb >= d) return (ha >= d ? ra : ra + ((rb - ra) * (d - ha)) / (hb - ha)) - r0;\n  }\n  return (puncte[puncte.length - 1]?.[0] ?? 0) - r0;",
  "    if (hb >= d) return rb - r0;\n  }\n  return (puncte[puncte.length - 1]?.[0] ?? 0) - r0;", 'm', 'retragerea pe rând fără interpolare: limita spre deșeu greșită')
o('A14', EG, "  adancime: 'adancime', pas: 'adancime', decalare: 'adancime',", "  adancime: 'adancime', pas: 'adancime', decalare: 'freza',", 'm',
  'greșeala decalării în grupul frezei, departe de câmp')
o('A15', VO, "      ...faraDecalare, tip, pasLateral, latura: 'interior'", "      ...rest, tip, pasLateral, latura: 'interior'", 'm',
  'buzunarul păstrează o decalare rămasă (refuzată apoi de lucrare)')
o('A16', VO, "  const decalare = v === undefined ? o.decalare : v.decalare;", "  const decalare = o.decalare;", 'm',
  'Exportă nu scrie decalarea din fereastră')
o('A17', HE, "umar: dec < 0 ? -dec : 0 }", "umar: 0 }", 'm', 'nota nu spune umărul spre piesă')
o('A18', HE, "retragere: retragereMuchie(f.puncte, adancime) - dec,", "retragere: retragereMuchie(f.puncte, adancime),", 'm',
  'nota spune retragerea fără decalare')
# ── Fereastra (e2e) ──────────────────────────────────────────────────────────────────────────────────────────────────
o('A19', FO, "        {decalareAplicabila(p) && (", "        {false && decalareAplicabila(p) && (", 'e2e', 'fișa n-are câmpul decalării')
o('A20', DE, "    const decalare = dec !== undefined ? { decalare: dec } : {};", "    const decalare = {};", 'e2e',
  'Exportă nu duce decalarea în valorile operației')
# 3.Bs (23.12): mutată pe codul de azi (8fbf38ba3 și după: între decalări și supracursă au intrat canelurile, încrucișările și restul)
o('A21', DE, "    && decalariBune && canelurileBune", "    && canelurileBune", 'e2e', 'exportul pornește cu o decalare în afara limitelor')
o('A22', DE, "      decalare: text(o.valori.decalare ?? 0),", "      decalare: '0',", 'e2e', 'fereastra redeschisă nu citește decalarea din document')
o('A23', EC, "        ...(o.tip === 'profil' && o.decalare !== undefined ? { decalare: o.decalare } : {}),", '', 'e2e',
  'rândul din document fără decalare: un Exportă fără schimbare ar șterge-o')
o('A24', FO, "            : (decalareDinRand(p) ?? 0) > 0", "            : (decalareDinRand(p) ?? 0) > 9", 'e2e', 'nota spre deșeu spune marginea de azi')

SETURI = {
    'm': ['test/unit/profil.decalare.test.ts', 'test/unit/export.decalare.test.ts', 'test/unit/profil.margine.test.ts', 'test/unit/export.profil.test.ts'],
}
E2E = ['test/e2e/export.decalare.spec.ts']
