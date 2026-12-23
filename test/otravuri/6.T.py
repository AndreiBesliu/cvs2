# Lista de otrăvuri a feliei 6.T↑ (gruparea, ADR 0130), 02.11.2026, alese de autor: modelul (V-carve-urile, locul comun,
# originea, id-urile redenumite, operațiile pe nodurile lor, amprenta textului, ordinea, numele), comanda din jurnal (locurile
# la degrupare, partea la locul ei, locurile repetate sau în afara listei, amestecul), calculul acțiunii (ordinea foii, piesa
# împărțită, numărul, schema), garda din registru și cheia V-carve-ului; plus cinci de interfață, prin e2e (rândul din meniu și
# ordinea lui, butonul, Ctrl+G, selecția de după).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), din worktree-ul feliei (în afara Drive-ului), după commit; cele
# „e2e” cer build-ul, deci, cu npm stricat pe mașină, trec prin bucla din raportul feliei (vite și Playwright prin `node`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


GR = 'src/model/grupare.ts'
JU = 'src/model/jurnal.ts'
CA = 'src/ui/actiuniDocumentCalcul.ts'
AD = 'src/ui/actiuniDocument.ts'
LU = 'src/model/lume.ts'
ED = 'src/app/Editare.tsx'
SC = 'src/ui/scurtaturi.ts'

# ---- Modelul ----
o('G01', GR, "  if (vcarveSeAmesteca(parti)) return 'vcarve';", "  if (false) return 'vcarve';", 'grupare',
  'V-carve-urile care se ating sau se suprapun nu mai sunt refuzate')
# Garda V-carve-ului (decizia owner-ului din 02.11: grupate doar cât regiunile nu se ating).
o('V01', GR, 'if (aproape.some((c) => distantaLaContur(x, c) <= PRAG_ATINGERE)) return true;', 'if (false) return true;', 'grupare',
  'atingerea nu se mai caută (doar incluziunea)')
o('V02', GR, '  return B.some((c) => inCealalta(c, A)) || A.some((c) => inCealalta(c, B));', '  return false;', 'grupare',
  'incluziunea fără atingere nu se mai caută')
o('V03', GR, '  return B.some((c) => inCealalta(c, A)) || A.some((c) => inCealalta(c, B));', '  return B.some((c) => inCealalta(c, A));', 'grupare',
  'incluziunea doar într-o direcție')
o('V04', GR, 'a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;', 'a.minX > b.maxX;', 'grupare',
  'cutiile despart greșit contururile apropiate')
o('V05', GR, '      const v = valoriVcarve(o);\n      const l = aici.get(v) ?? [];', "      const v = '';\n      const l = aici.get(v) ?? [];", 'grupare',
  'V-carve-urile cu valori diferite judecate ca aceeași regiune')
o('V06', GR, '      for (let b = a + 1; b < grupe.length; b++)', '      for (let b = a + 2; b < grupe.length; b++)', 'grupare',
  'părțile vecine nu se mai compară')
o('V07', GR, 'const PRAG_ATINGERE = 0.05;', 'const PRAG_ATINGERE = 0.2;', 'grupare', 'pragul atingerii prea larg (refuză alăturatele la 0,1 mm)')
o('G02', GR, 'i.x === p0.x && i.y === p0.y && i.rotire === p0.rotire);', 'i.x === p0.x && i.y === p0.y);', 'grupare',
  'locul comun ignoră rotirea')
o('G03', GR, '  const acelasiLoc = parti.every(', '  const acelasiLoc = false && parti.every(', 'grupare',
  'grupul stă mereu în origine (degrupare → grupare nu mai dă piesa de dinainte)')
o('G04', GR, '  for (let n = 2; folosite.has(nou); n++) {', '  for (let n = 2; false; n++) {', 'grupare', 'id-urile care s-ar repeta nu se mai schimbă')
# 3.Bs (23.12): mutată pe codul de azi (63a1eca07: nodurile operației trec prin `cuNoduri`, ca locurile urechilor să le urmeze).
o('G05', GR, 'o.noduri.map((n) => redenumite.get(n) ?? n), redenumite)', 'o.noduri, redenumite)', 'grupare',
  'operațiile nu-și urmează nodurile redenumite')
o('G06', GR, "  return blocText(n) ? { ...nou, text: { ...(n['text'] as Record<string, unknown>), amprenta: amprentaContururi(copii) } } : nou;",
  '  return nou;', 'grupare', 'blocul textului păstrează amprenta veche')
# 3.Bs (23.12): mutată pe codul de azi (63a1eca07 și 20.1↑f: operația trece prin `cuNoduri` și prin `operatiePrin`, ca `m`).
o('G07', GR, '{ ...m, id: idLiber(o.id, idOperatii) }', '{ ...m, id: o.id }', 'grupare', 'id-urile operațiilor nu se mai schimbă')
o('G08', GR, '    copii.push(cuIdLiber(radacina, noduri, redenumite));', '    copii.unshift(cuIdLiber(radacina, noduri, redenumite));', 'grupare',
  'copiii în ordinea inversă a foii')
o('G09', GR, '  const comun = parti.every((x) => x.piesa.nume === nume) ? nume : undefined;', '  const comun = nume;', 'grupare',
  'grupul ia numele primei piese, și când diferă')
o('G10', GR, "radacina: { tip: 'grup', id: idLiber('g', noduri),", "radacina: { tip: 'grup', id: 'g',", 'grupare',
  'rădăcina ia `g` și când e al unui copil')
o('G11', GR, ': { ...r, matrice: compune(matriceInstanta(instanta), r.matrice) };', ': { ...r, matrice: compune(r.matrice, matriceInstanta(instanta)) };',
  'grupare', 'locul instanței compus în ordinea greșită')

# ---- Jurnalul ----
o('J01', 'src/model/jurnalDegrupare.ts', "  if (cuLocuri > 0 && c.tip === 'degrupeaza') {", "  if (cuLocuri < 0 && c.tip === 'degrupeaza') {", 'grupare',
  'degruparea cu locuri pune părțile una după alta (anularea pierde ordinea)')
o('J02', 'src/model/jurnalDegrupare.ts', '    for (const [k, x] of locInstante) if (foaie.instante[k]?.id !== x.id)', '    for (const [k, x] of locInstante) if (false)', 'grupare',
  'regruparea nu mai cere partea la locul scris')
o('J03', 'src/model/jurnalDegrupare.ts', '        if (locInstante.has(li)) throw', '        if (false) throw', 'grupare', 'un loc repetat trece')
o('J04', 'src/model/jurnalDegrupare.ts', '  if (cuLocuri > 0 && cuLocuri < c.degrupate.length) throw', '  if (false) throw', 'grupare', 'locurile doar la unele instanțe trec')
o('J05', 'src/model/jurnalDegrupare.ts', '!(Number.isInteger(k) && k >= 0 && k < n)', '!(Number.isInteger(k) && k >= 0 && k <= n)', 'grupare', 'un loc chiar după capătul listei trece')

# ---- Calculul acțiunii și registrul ----
o('A01', CA, '  for (const [k, i] of foaie.instante.entries()) {\n    const x = alese.has(i.id) ? piese.get(i.piesa) : undefined;',
  '  for (const [k, i] of [...foaie.instante].reverse().entries()) {\n    const x = alese.has(i.id) ? piese.get(i.piesa) : undefined;', 'grupare',
  'părțile în ordinea inversă a foii')
# 3.Bs (23.12): mutată pe codul de azi (cb7efecd8: piesa pusă de mai multe ori nu se mai refuză, ci întreabă, prin `cuSurori`).
o('A02', CA, '  const cuSurori = parti.filter((x) => (folosiri.get(x.piesa.id) ?? 0) > 1);',
  '  const cuSurori = parti.filter((x) => (folosiri.get(x.piesa.id) ?? 0) > 2);', 'grupare',
  'piesa folosită de două instanțe nu mai e tratată ca împărțită (fără întrebare)')
o('A03', CA, "  if (parti.length < 2) return { ok: false, motiv: 'motiv.grupare-doua' };\n  const folosiri",
  '  const folosiri', 'grupare', 'o singură formă împărțită își spune întâi împărțirea')
# 3.Bs (23.12): mutată pe codul de azi (c2784f29e: schema documentului de după se judecă în `motivDupa`).
o('A04', CA, "  const comanda: Comanda = { tip: 'regrupeaza', foaie: foaie.id, degrupate: [{ ...g, parti, locuri }] };\n  const dupa = executa(istoricDin(doc), comanda).doc;\n  const motiv = motivDupa(dupa, 'motiv.plafon');",
  "  const comanda: Comanda = { tip: 'regrupeaza', foaie: foaie.id, degrupate: [{ ...g, parti, locuri }] };\n  const dupa = executa(istoricDin(doc), comanda).doc;\n  const motiv = null;",
  'grupare', 'documentul de după nu mai trece prin schemă (nivelurile)')
o('R01', AD, "    : ctx.selectie().length < 2 ? 'motiv.grupare-doua' : calcul === null", "    : calcul === null", 'grupare',
  'garda din registru nu mai cere două forme')
o('L01', LU, '    scula: { numar: o.scula.numar, diametru: o.scula.diametru, forma: o.scula.forma ?? null }, adancime: o.adancime, pas: o.pas, sens: o.sens,',
  '    scula: { numar: o.scula.numar, diametru: o.scula.diametru, forma: o.scula.forma ?? null }, pas: o.pas, sens: o.sens,', 'grupare',
  'cheia V-carve-ului fără adâncime')

# ---- Interfața (e2e) ----
# 3.Bs (23.12): mutată pe codul de azi (cb7efecd8: rândul Grupează stă în lista `grupare`, cu rândurile surorilor alături).
o('E01', ED, "activ: selectie.length >= 2 && poate, ruleaza: () => { facut(grupeaza()); } }]", "activ: selectie.length >= 1 && poate, ruleaza: () => { facut(grupeaza()); } }]",
  'e2e', 'rândul Grupează activ cu o singură formă')
o('E02', ED, 'disabled={selectie.length < 2 || p.doarCitire} title={t(\'editare.grupeaza\')}', 'disabled={selectie.length < 1 || p.doarCitire} title={t(\'editare.grupeaza\')}',
  'e2e', 'butonul Grupează activ cu o singură formă')
o('E03', SC, "  ['Ctrl+G', 'document.grupeaza'],", "  ['Ctrl+Alt+G', 'document.grupeaza'],", 'e2e', 'Ctrl+G nu mai grupează')
# 3.Bs (23.12): mutată pe codul de azi (cb7efecd8: rândul Grupează vine din lista `grupare`, pusă înaintea lui Degrupează).
o('E04', ED, """      ...grupare,
      { id: 'degrupeaza', eticheta: t('actiune.degrupeaza'), tasta: tastaActiunii('document.degrupeaza'), activ: grupAles && poate, ruleaza: () => { facut(degrupeaza()); } },
""",
  """      { id: 'degrupeaza', eticheta: t('actiune.degrupeaza'), tasta: tastaActiunii('document.degrupeaza'), activ: grupAles && poate, ruleaza: () => { facut(degrupeaza()); } },
      ...grupare,
""",
  'e2e', 'Grupează după Degrupează în meniu')
# 3.Bs (23.12): mutată pe codul de azi (87a75379d, cb7efecd8: comanda primește foaia activă și alegerea surorilor).
o('E05', CA, '      const r = comandaGrupare(h.doc, ctx.selectie(), ctx.foaie?.(), ctx.grupareSurori?.() ?? alegereTinuta());\n      if (!r.ok) return;\n      ctx.scrie(executa(h, r.comanda));\n      ctx.selecteaza([r.id]);',
  '      const r = comandaGrupare(h.doc, ctx.selectie(), ctx.foaie?.(), ctx.grupareSurori?.() ?? alegereTinuta());\n      if (!r.ok) return;\n      ctx.scrie(executa(h, r.comanda));\n      ctx.selecteaza([]);', 'e2e',
  'după grupare, nimic ales')


# ---- Seturile ----
def u(*nume):
    return ['test/unit/%s.test.ts' % n for n in nume]


SETURI = {
    'grupare': u('grupare', 'degrupare', 'actiuni.calcul'),
    'grupare2': u('grupare', 'degrupare', 'actiuni.calcul', 'actiuni.calcul.paritate', 'text.piesa', 'manual', 'documente.aur'),
}
E2E = ['test/e2e/import.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): J01, J02, J03, J04, J05.
