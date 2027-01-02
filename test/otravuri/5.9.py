# Lista de otrăvuri a feliei 5.9↑ (ordinea de mână a operațiilor, ADR 0133), 03.11.2026, alese de autor: ordinea lucrării
# (rangurile ignorate, cele fără rang întâi, egalitățile inversate, rangul pierdut pe tăietură), locul piesei la rol, rolul
# personalizat, ușa v19 și migrarea, logica ferestrei (ordinea de la deschidere, mutarea, legăturile, riscurile, cuprinderea)
# și, prin e2e, legătura ferestrei cu documentul (rangurile scrise și scoase, ordinea automată, riscul, bifa, tragerea).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă în afara Drive-ului, după commit; cele „e2e” cer
# build-ul (vite și Playwright prin `node`, cu `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LU = 'src/model/lume.ts'
# 28.9↑g-7 (27.12): ordinea tăieturilor s-a mutat din `lume.ts` în modulul ei (pornirea nu aduce cuprinderea găurilor).
OT = 'src/model/ordineTaieturi.ts'
OR = 'src/model/ordine.ts'
RP = 'src/model/rolPersonal.ts'
MG = 'src/model/migrari.ts'
SD = 'src/model/schemaDocument.ts'
OE = 'src/ui/ordineExport.ts'
EC = 'src/app/ExportConectat.tsx'
DE = 'src/ui/DialogExport.tsx'

# Ordinea lucrării (ADR 0133 §2).
o('R01', OT, '  if (!automata.some((t) => t.rang !== undefined)) return automata;', '  if (true) return automata;', 'ordine',
  'rangurile ignorate: mereu ordinea automată')
o('R02', OT, 'const loc = (t: Taietura): number => t.rang ?? Number.POSITIVE_INFINITY;', 'const loc = (t: Taietura): number => t.rang ?? -1;',
  'ordine', 'operațiile fără rang vin întâi, nu la capăt')
o('R03', OT, '.sort((a, b) => (loc(a.t) === loc(b.t) ? a.i - b.i :', '.sort((a, b) => (loc(a.t) === loc(b.t) ? b.i - a.i :', 'ordine',
  'pe ranguri egale, ordinea automată inversată')
# 3.Bs (23.12): mutată pe codul de azi (d40ad48d8: decalarea a intrat pe același rând, după rang).
o('R04', LU, '...(o.rang !== undefined ? { rang: o.rang } : {}), ', '', 'ordine', 'tăietura nu primește rangul operației')
# Locul piesei la rol (ADR 0133 §4) și rolul personalizat.
o('R05', OR, 'const minim = ranguri.reduce((a, b) => Math.min(a, b));', 'const minim = ranguri.reduce((a, b) => Math.max(a, b));', 'ordine',
  'operația nouă primește cel mai mare rang al piesei')
o('R06', OR, 'rang: dupaId.get(o.id) ?? minim', 'rang: minim', 'ordine', 'operația cu același id nu-și păstrează rangul')
o('R07', OR, 'if (ranguri.length === 0) return [...noi];', 'if (ranguri.length === 0) return noi.map((o) => ({ ...o, rang: 0 }));', 'ordine',
  'piesa fără rang primește ranguri (foaia trece pe ordinea de mână)')
# 3.Bs (23.12): mutată pe codul de azi (73d824d34: și zona se scoate din operația-model, lângă rang); cu `void _r` scos odată
# cu el, ca mutația să țină rangul, nu să cadă pe un nume nedeclarat.
o('R08', RP, '  const { despartire: _d, rang: _r, zona: _z, ...v } = o;\n  void _d; void _r; void _z;',
  '  const { despartire: _d, zona: _z, ...v } = o;\n  void _d; void _z;', 'ordine', 'rolul personalizat ține rangul')
# Ușa v19 și migrarea (ADR 0133 §1).
o('D01', MG, "if (typeof o === 'object' && o !== null && Object.hasOwn(o, 'rang')) {", 'if (false) {', 'document',
  'un v18 cu `rang` propriu trece de migrare')
o('D02', SD, 'v.minValue(0), v.maxValue(PLAFON.operatii))),', 'v.minValue(0))),', 'document', 'rangul fără plafon')
o('D03', SD, 'rang: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0),', 'rang: v.optional(v.pipe(v.number(), v.minValue(0),', 'document',
  'rangul neîntreg primit')
o('D04', SD, 'rang: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0),', 'rang: v.optional(v.pipe(v.number(), v.integer(), v.minValue(-1),',
  'document', 'rangul −1 primit')
# Logica ferestrei (ADR 0133 §3), pură.
o('X01', OE, '  return [...rez, ...chei.filter((c) => !puse.has(c))];', '  return rez;', 'ordine', 'rândurile fără tăieturi pe foaie dispar')
o('X02', OE, '  if (ranguri.size === 0) return null;', '  if (ranguri.size === 0) return [...automata];', 'ordine',
  'fără ranguri, fereastra pornește în ordinea de mână')
o('X03', OE, '  rez.splice(la, 0, x as string);', '  rez.splice(de, 0, x as string);', 'ordine', 'mutarea pune rândul înapoi pe locul lui')
o('X04', OE, '    const k = `${r.piesa}\\n${r.vcarve}`;', '    const k = r.vcarve;', 'ordine', 'V-carve-uri legate peste piese')
o('X05', OE, '    if (p === undefined) primul.set(k, i + 1);', '    if (p === undefined) primul.set(k, i);', 'ordine', '„cu N” cu locul greșit')
o('X06', OE, '    if (despartire !== null && !r.despartire) {', '    if (false) {', 'ordine', 'despărțirea întâi nu e un risc')
# 28.9↑g-8 (02.01): X07, X08, X10, X11 mutate pe codul de azi (insulele, aceeași instanță în cuprinderi, punctul fiecărui contur).
o('X07', OE, '      if (!insule.has(c) && !exterior.has(r.piesa)) exterior.set(r.piesa, loc);\n', '', 'ordine', 'exteriorul aceleiași piese nu e un risc')
o('X08', OE, '      for (const k of r.inauntru ?? []) cuprinsDe.set(k, [...(cuprinsDe.get(k) ?? []), { piesa: cine, loc }]);\n', '', 'ordine',
  'exteriorul altei piese, care cuprinde rândul, nu e un risc')
o('X09', OE, '      if (j !== undefined) { inca(j, loc); continue; }\n', '', 'ordine', 'mai multe riscuri pe aceeași piesă')
o('X10', OR, 'y.piesa === r.piesa && (r.instanta === undefined || y.instanta === undefined)) continue;', 'false) continue;', 'ordine', 'cuprinderea numără și aceeași piesă')
o('X11', OR, '        if (!inRegiune(x.p, [c])) continue;', '        if (!inRegiune(x.p, r.contururi)) continue;', 'ordine',
  'cuprinderea par-impar: ce stă într-o gaură nu e cuprins')
o('X12', OR, '        if (!x || x.p.x > k.maxX) break;', '        if (!x || x.p.x > k.minX) break;', 'ordine', 'fâșia cutiei tăiată la stânga')
# 28.9↑g-7 (27.12): mutată pe codul de azi (depășirea bugetului se spune, `laDepasire`).
o('X13', OR, '        if (ramas < 0) { laDepasire?.(); return rez; }\n', '', 'ordine', 'bugetul cuprinderii ignorat')
# Legătura ferestrei cu documentul, prin e2e.
o('E01', EC, '        return r !== undefined ? { ...faraRang, rang: r } : faraRang;', '        return faraRang;', 'e2e', 'Exportă nu scrie rangurile')
o('E02', EC, 'const loc = c.ordine ? new Map(c.ordine.map((k, i) => [k, i])) : null;',
  'const loc = c.ordine ? new Map([...c.ordine].reverse().map((k, i) => [k, i])) : null;', 'e2e', 'rangurile scrise în ordinea inversă')
# Mutată pe codul din 18.1↑c (25.11: argumentul `reliefuri`, ordinea cu finisările, bila); aceeași greșeală.
o('E03', EC, '        const { rang: _rang, ...faraRang } = operatieDinDialog(o, v, v?.scula ?? sculaRand(o.scula));\n        void _rang;\n', '        const faraRang = operatieDinDialog(o, v, v?.scula ?? sculaRand(o.scula));\n', 'e2e',
  'Automată nu scoate rangurile vechi')
# Mutată pe codul din 18.1↑c (25.11: argumentul `reliefuri`, ordinea cu finisările, bila); aceeași greșeală.
# 28.9↑g-9 (02.01): mutată pe codul de azi (ordinea automată spune și ea bugetul terminat).
o('E04', EC, 'automata: [...new Set(ordinePasi(faraRanguri(doc), 0, () => { cuprindereIncompleta = true; }).map(cheiePas))],', 'automata: [],', 'e2e',
  'ordinea automată arătată e cea a listei, nu a lucrării')
o('E05', EC, '      ...(cuprinseOp ? { inauntru: cuprinseOp } : {}),\n      ', '', 'e2e', 'cuprinderea nu ajunge în fereastră')
# 28.9↑g (26.12): mutată pe codul de azi (bifa ține riscurile văzute, `setRiscuriVazute`).
o('E06', DE, '    setRiscuriVazute(null);\n    setOrdineMea(muta(ordineMea, de, la));', '    setOrdineMea(muta(ordineMea, de, la));', 'e2e',
  'mutarea nu șterge bifa riscului')
# 3.Bs (23.12): mutată pe codul de azi (9d9b67733 și următoarele: plăcuțele, coliziunile și turația s-au adăugat în condiția
# butonului, iar `data-buton` a trecut pe rândul următor); tot doar condiția `disabled`, garda din clic rămâne.
# 28.9↑g (26.12): mutată pe codul de azi (condiția bifei e `riscOprit`).
# 28.9↑g-2 (26.12): mutată din nou pe codul de azi (Exportă e oprit și cât se calculează, și pe o foaie activă goală).
o('E07', DE, ' || riscOprit || placuteOprite || turatieOprita || seCalculeaza || foaieGoala}\n            data-buton="exporta"',
  ' || placuteOprite || turatieOprita || seCalculeaza || foaieGoala}\n            data-buton="exporta"', 'e2e', 'Exportă nu cere bifa riscului')
o('E08', DE, "latura: profil ? p.latura : 'interior'", 'latura: p.latura', 'e2e', 'V-carve-ul pe un rând de exterior rămâne exterior')
o('E09', DE, 'mutaRand(ordine.indexOf(tras), loc); setTras(null);', 'setTras(null);', 'e2e', 'lăsarea rândului tras nu mută nimic')
# 3.Bs (23.12): mutată pe codul de azi (d1acd1827: cu „Toate foile”, ordinea foii active stă în `ordineFoaie`).
o('E10', DE, 'const [ordineFoaie, setOrdineFoaie] = useState<string[] | null>(dinRanguri);',
  'const [ordineFoaie, setOrdineFoaie] = useState<string[] | null>(null);', 'e2e', 'fereastra redeschisă nu arată ordinea scrisă')
# 28.9↑g-6 (27.12): E11 și E12 mutate pe codul de azi („A mea” pornește, cu „Toate foile”, din ordinea globală; „cu N” pe ordinea reală).
o('E11', DE, '(dateToate ? pornireToate(dateToate) : [...automata])', '(dateToate ? pornireToate(dateToate) : [...automata].reverse())', 'e2e',
  '„A mea” nu pornește din ordinea automată')
# 3.Bs (23.12): mutată pe codul de azi (d1acd1827: rândurile legate se socotesc pe fiecare foaie, `grupe`).
o('E12', DE, '    if (!reala) return [...legaturi(g, randAfisat(g))];', '    if (!reala) return [];',
  'e2e', '„cu N” lipsește')


SETURI = {
    'ordine': ['test/unit/ordine.test.ts', 'test/unit/ordineExport.test.ts'],
    'ordine2': ['test/unit/ordine.test.ts', 'test/unit/ordineExport.test.ts', 'test/unit/rol.test.ts', 'test/unit/rolPersonal.test.ts'],
    # 3.Bs (23.12): proba v19 a urcat cu schema, până la `document.v22.oracol.test.ts` (c527bc309 și următoarele), cu rangul în ea.
    'document': ['test/unit/document.v22.oracol.test.ts'],
    'document2': ['test/unit/document.v22.oracol.test.ts', 'test/unit/documente.aur.test.ts', 'test/unit/document.oracol.test.ts'],
}
E2E = ['test/e2e/export.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): E05.
