# Lista de otrăvuri a feliei 28.9↑g-5 (recenziile lui g-1…g-3: piesele comune în „Toate foile”, riscul cu fiecare rând pus în
# pericol, ieșirea din „Toate foile”, urechile pe fiecare foaie, regula marginii dopului în lucrare și în panou, foaia goală, Mașina
# la o foaie identică, vectorii de pe o foaie goală), aleasă de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


OE = 'src/ui/ordineExport.ts'
DE = 'src/ui/DialogExport.tsx'
EC = 'src/app/ExportConectat.tsx'
CA = 'src/ui/actiuniExportCalcul.ts'
AE = 'src/ui/actiuniExport.ts'
ER = 'src/ui/exportRand.ts'
DOP = 'src/cam/dopDrept.ts'
FV = 'src/app/FisaVectori.tsx'
PP = 'src/app/PanouProprietati.tsx'

# Partea pură (unitară).
o('U01', OE, "      if ((gramada[p] as number) <= (gramada[i] as number)) break;", "      if ((gramada[p] as number) >= (gramada[i] as number)) break;", 'unit',
  'între rândurile libere, nu cel apărut primul: fără piese comune, listele nu mai stau cap la cap')
o('U02', OE, "  foi.forEach((f, k) => { if (f.some((c, i) => i > 0 && (loc.get(c) as number) < (loc.get(f[i - 1] as string) as number))) conflicte.add(k); });",
  "  void foi;", 'unit', 'foaia care nu-și poate urma lista nu spune conflictul')
o('U03', OE, "    for (const r of riscuri(reala, randuri(k))) {", "    for (const r of riscuri(reala, randuri(0))) {", 'unit',
  'riscul fiecărei foi, cu rândurile (și ce stă în interior) primei foi')
o('U04', OE, "    const reala = [...f].sort((x, y) => (loc.get(x) as number) - (loc.get(y) as number));", "    const reala = [...f];", 'unit',
  'riscul pe lista arătată, nu pe ordinea reală de tăiere (la un conflict, alt risc decât cel tăiat)')
o('U05', OE, "    if (r && r.b !== loc && !r.alte.includes(loc)) r.alte.push(loc);", "    void r;", 'unit',
  'al doilea rând pus în pericol de același exterior nu intră în risc (bifa rămâne pusă)')
o('U06', OE, "  return i < 0 ? c : c.slice(0, i);", "  return c;", 'unit', 'cheia unui rând comun nu duce la operația lui')
o('U07', ER, "  return m ? String(Math.ceil(m.inTrepte ? m.minim - 1e-9 : m.minim)) : null;", "  return m ? String(Math.ceil(m.minim - 1e-9)) : null;", 'unit',
  'marginea propusă la un diametru abia peste milimetru, refuzată de lucrare')
o('U08', DOP, "  if (margineDopPreaMica(m, freze.map((f) => f.scula.diametru), false)) {", "  if (margineDopPreaMica(m, freze.map((f) => f.scula.diametru), true)) {", 'unit',
  'lucrarea judecă dopul decupat simplu ca pe cel în trepte (cere prima freză plus 0,5)')
o('U09', DOP, "  if (margineDopPreaMica(k.m, freze.map((f) => f.scula.diametru), true)) {", "  if (margineDopPreaMica(k.m, freze.map((f) => f.scula.diametru), false)) {", 'unit',
  'lucrarea judecă dopul decupat în trepte ca pe cel simplu (cea mai mică freză)')
o('U10', CA, "if (activa) laMasina = prim.r.fisiere.map((x, i) => ({ ...x, nume: fisiere[i] ?? x.nume }));",
  "if (activa) laMasina = (activ?.r ?? prim.r).fisiere.map((x, i) => ({ ...x, nume: fisiere[i] ?? x.nume }));", 'unit',
  'foaia activă identică cu una de dinainte: Mașina primește alți octeți decât cei din arhivă')
o('U11', ER, "    if (vazute.has(f.grosime)) continue;", "    continue;", 'unit', 'urechile unei piese comune, judecate doar pe foaia ei de început')
# 28.9↑g-6 (27.12): U12, E07 și E13 mutate pe codul de azi (urechile prea scurte, o dată, fără foaie; rândurile puse în pericol, sortate;
# intrarea în „Toate foile” cu `proprie`).
o('U12', ER, "      else scurte ??= g;", "      else rez.push({ foaie: f.foaie, g });", 'unit', 'urechile prea scurte, spuse o dată pe fiecare foaie')
o('U13', AE, "  const m = judecate.get(doc) ?? new Map<number, boolean>(), c = 2 * k + Number(taiere);", "  const m = judecate.get(doc) ?? new Map<number, boolean>(), c = k;", 'unit',
  'judecata foii „cu forme” și cea „cu tăieturi” ținute pe aceeași cheie')
o('U14', AE, "(t ? t.foi.some((_, k) => areFoaia(t, k, taiere)) : areFoaia(ctx.document(), 0, taiere))", "areFoaia(ctx.document(), 0, taiere)", 'unit',
  'verdictul nu mai caută celelalte foi: „Exportă” oprit pe o foaie activă goală')

# Fereastra (e2e).
o('E01', DE, "    ordine: toateOrdine ? toateOrdine.ordine : ordineMea, ...(toate ? { toateFoile: true } : {}),", "    ordine: ordineMea, ...(toate ? { toateFoile: true } : {}),", 'e2e',
  'rangurile scrise foaie după foaie: pe foaia 2, piesa comună se taie înaintea cercului din ea')
o('E02', EC, "          randuri: toateCheile.map((c) => (proprii.has(alPiesei(c)) ? c : cheieComuna(c, g.k))),", "          randuri: toateCheile.filter((c) => proprii.has(alPiesei(c))),", 'e2e',
  'rândul piesei comune lipsește de pe foile de după cea de început')
# 28.9↑g-8 (02.01): mutată pe codul de azi (insulele rândului, lângă ce stă în interior).
o('E03', DE, "(r) => (r ? [[c, { ...r, inauntru: dateToate.foi[k]?.inauntru.get(c) ?? [], insule: dateToate.foi[k]?.insule?.get(c) ?? [] }] as const] : [])", "(r) => (r ? [[c, r] as const] : [])", 'e2e',
  'ce stă în interior, socotit pe foaia de început: cercul din piesa comună, doar pe foaia 2, nu e un risc')
o('E04', DE, "{...(conflicte.has(k) ? { 'data-conflict': '' } : {})}", "{...{}}", 'e2e', 'conflictul nespus pe capul foii')
o('E05', DE, "iesireToate(o == null ? null : activaDin(o, d), automataFoii);", "iesireToate(o == null ? null : o.map(cheieDeBaza), automataFoii);", 'e2e',
  'la ieșire, foaia activă își ia rândurile din toată lista: piesele comune trec primele')
o('E06', DE, "        if (acum === null ? intrare !== null : acum.join('\\n') !== (intrare ?? automataFoii).join('\\n')) setOrdineFoaie(acum);",
  "        if (ordineToate !== intrareInToate.current) setOrdineFoaie(acum);", 'e2e',
  'o mutare pe altă foaie trece foaia activă de pe Automată pe „A mea”')
o('E07', DE, "      { a: r.a, b: locuri([r.b, ...(r.alte ?? [])].sort((x, y) => x - y)) }));", "      { a: r.a, b: locuri([r.b]) }));", 'e2e',
  'riscul nu numește celelalte rânduri puse în pericol')
o('E08', FV, "data-vectori=\"exporta\" disabled={goala}", "data-vectori=\"exporta\" disabled={false}", 'e2e',
  'pe o foaie activă goală, vectorii se scriu (un fișier gol, cu chenarul foii)')
o('E09', PP, "      {margineMica && (", "      {margineMica && margineMica.margine < 0 && (", 'e2e', 'panoul nu spune marginea dopului decupat prea mică')
o('E10', DE, "(o && p ? urechiGresitePeFoi(p, o) : [])", "(o && p ? urechiGresitePeFoi(p, { ...o, alteFoi: [] }) : [])", 'e2e',
  'fereastra judecă urechile piesei comune doar pe foaia ei de început')
o('E11', EC, "foi, operatii: operatii.map((o) => ((a) => (a ? { ...o, alteFoi: a } : o))(alteFoi.get(alPiesei(o.cheie)))), finisari,",
  "foi, operatii, finisari,", 'e2e', 'rândurile pieselor comune fără celelalte foi (urechile, nejudecate acolo)')
o('E12', EC, "      activaGoala={!areFoaia(doc, 0, true)}", "      activaGoala={false}", 'e2e',
  'fereastra nu știe că foaia activă e goală: nu pornește pe „Toate foile”')
# 28.9↑g-7 (27.12): mutată pe codul de azi (foaia activă automată intră aliniată pe ordinea globală, `activaDin(pornire, date)`).
o('E13', DE, "ordineFoaie === null ? null : laAfisate(ordineFoaie, date), laAfisate(activaDin(pornire, date), date), foaieDeIn(date));",
  "ordineFoaie, activaDin(pornire, date), foaieDeIn(date));", 'e2e',
  'la intrare, piesa comună a foii active se mută pe foaia ei de început, nu pe foaia activă')

SETURI = {'unit': ['test/unit/ordineExport.comune.test.ts', 'test/unit/ordineExport.test.ts', 'test/unit/ordineExport.foi.test.ts',
                   'test/unit/export.greseliInainte.test.ts', 'test/unit/dopDrept.margine.octeti.test.ts', 'test/unit/export.foi.test.ts',
                   'test/unit/actiuni.export.test.ts', 'test/unit/export.foaieGoala.test.ts']}
E2E = ['test/e2e/export.comune.spec.ts', 'test/e2e/export.toateFoile.spec.ts', 'test/e2e/export.ordine.foi.spec.ts',
       'test/e2e/export.calcul.spec.ts', 'test/e2e/export.greseliInainte.spec.ts']
