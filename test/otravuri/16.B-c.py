# Lista de otrăvuri a feliei 16.B↑c (încrucișările împletite; ADR 0306 §2 și precizările din 29.11), aleasă de autor:
# încrucișările exacte și refuzurile lor (tangenta, unghiul, tripla, capătul, cele prea apropiate, bucățile comune),
# alternarea, inversările, lățimea la față, intervalul oprit (raza, bucata de deasupra, unirea, peste primul vârf), traseul
# (rampa înapoi, forma ei, coardele, minimul cu capetele de la §1, pasul, nodurile dintre intervale), lucrarea (refuzurile cu
# rampa intrării și despărțirea, Direcția, coardele pentru V), inversările în lume (`lume.ts`), fereastra (unde se aplică,
# refuzul, ce scrie Exportă, inversările păstrate, grupul) și, în e2e, câmpurile, scrierea și citirea înapoi.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`
# în clonă).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


IN = 'src/cam/incrucisari.ts'
JB = 'src/cam/job.ts'
LU = 'src/model/lume.ts'
ER = 'src/ui/exportRand.ts'
EG = 'src/ui/exportGrupuri.ts'
VO = 'src/app/valoriOperatii.ts'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# ── Încrucișările și refuzurile ──────────────────────────────────────────────────────────────────────────────────────
o('I01', IN, "    if (cruce(tA, dif(b0, u.x)) * cruce(tA, dif(b1, u.x)) >= 0) {", "    if (false) {", 'm',
  'o atingere fără tăiere (tangenta) luată drept încrucișare')
o('I02', IN, "    if (unghi < UNGHI_MINIM_INCRUCISARE - (1e-9 * Math.PI) / 180) {", "    if (unghi < 0) {", 'm', 'căile care se taie sub 10° primite')
o('I03', IN, "    if (unghi < UNGHI_MINIM_INCRUCISARE - (1e-9 * Math.PI) / 180) {", "    if (unghi < UNGHI_MINIM_INCRUCISARE + 1e-6) {", 'm',
  'exact 10° refuzat')
o('I04', IN, "      if (dist((unice[a] as Bruta).x, (unice[b] as Bruta).x) <= EPS) {", "      if (false) {", 'm', 'încrucișarea triplă primită')
o('I05', IN, "      if (!c.inchis && (s < LANGA_CAPAT || s > c.P - LANGA_CAPAT)) {", "      if (false) {", 'm',
  'o încrucișare lângă capătul unei căi deschise primită')
o('I06', IN, "            if (h === 'suprapuse') return", "            if (h === 'suprapuse') continue; if (false) return", 'm',
  'două căi cu o bucată comună primite pe tăcute')
o('I07', IN, "      if (!(inauntru(o.s) || (c.inchis && (inauntru(o.s + c.P) || inauntru(o.s - c.P))))) continue;", "      continue;", 'm',
  'încrucișările prea apropiate (și bucla prea mică) primite: trecerea de deasupra nu mai e neschimbată')
# ── Alternarea și inversările ────────────────────────────────────────────────────────────────────────────────────────
o('A01', IN, "      deasupra = sus[k] !== t;", "      deasupra = true;", 'm', 'fără alternare: fiecare cale ia mereu „deasupra”')
o('A02', IN, "    let deasupra = true;", "    let deasupra = false;", 'm', 'fiecare cale începe dedesubt')
o('A03', IN, "    if (best >= 0 && bd <= RAZA_INVERSARE + 1e-12) sus[best]", "    if (best >= 0 && bd <= 5) sus[best]", 'm',
  'o inversare întoarce o încrucișare de la 5 mm')
o('A04', IN, "sus[best] = (1 - (sus[best] as 0 | 1)) as 0 | 1;", "sus[best] = 0;", 'm', 'inversarea pune mereu prima trecere deasupra (nu întoarce)')
# ── Lățimea și intervalul oprit ──────────────────────────────────────────────────────────────────────────────────────
o('L01', IN, "  const R = w / 2 + param.joc + rd;", "  const R = w / 2 + rd;", 'm', 'jocul ignorat: freza de dedesubt taie lângă banda de deasupra')
o('L02', IN, "  const R = w / 2 + param.joc + rd;", "  const R = w / 2 + param.joc;", 'm', 'fără raza frezei de dedesubt: ea intră în bandă')
o('L03', IN, "  const h = R / Math.sin(UNGHI_MINIM_INCRUCISARE);", "  const h = R / 4;", 'm',
  'bucata de deasupra prea scurtă: la unghiuri ascuțite, intervalul oprit se termină prea devreme')
o('L04', IN, "  if (f.tip === 'v') return Math.min(s.diametru, (f.varf ?? 0) + 2 * D * Math.tan(((f.unghi * Math.PI) / 180) / 2));",
  "  if (f.tip === 'v') return Math.min(s.diametru, 2 * D * Math.tan(((f.unghi * Math.PI) / 180) / 2));", 'm', 'vârful plat al V-ului uitat în lățime')
o('L05', IN, "  if (f.tip === 'bila') return D >= R ? s.diametru : 2 * Math.sqrt(D * (2 * R - D));", "  if (f.tip === 'bila') return D;", 'm',
  'lățimea bilei greșită')
o('L06', IN, "    if (u && x.a <= u.b + 1e-9) u.b = Math.max(u.b, x.b);", "    if (false) u.b = Math.max(u.b, x.b);", 'm',
  'intervalele care se suprapun nu se unesc')
o('L07', IN, "    if (ultim.b >= prim.a + c.P - 1e-9) { ultim.b = Math.max(ultim.b, prim.b + c.P); rez.shift(); }", "    if (false) { rez.shift(); }", 'm',
  'pe o cale închisă, intervalele de peste primul vârf nu se unesc')
# ── Traseul ──────────────────────────────────────────────────────────────────────────────────────────────────────────
o('T01', IN, "    return m >= L ? D : D * rampa(m / L, forma);", "    return D;", 'm', 'fără rampă înapoi: coboară drept la marginea intervalului')
o('T02', IN, "const rampa = (t: number, forma: FormaRampa): number => (forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t);",
  "const rampa = (t: number, forma: FormaRampa): number => (forma === 'lin' ? t : t);", 'm', 'rampa lină a încrucișărilor tot liniară')
o('T03', IN, "  if (forma === 'lin') {\n    for (const iv of copii)", "  if (false) {\n    for (const iv of copii)", 'm',
  'rampa lină dintr-o singură coardă: fundul mult deasupra sinusului')
o('T04', IN, "  const d = (s: number): number => Math.min(d1(s), d2(s));", "  const d = (s: number): number => d2(s);", 'm',
  'capetele de la §1 uitate pe o cale cu treceri de dedesubt')
o('T05', IN, "      const ds = d(s), z = ds >= aLa - 1e-9 ? -aLa : ds <= aDe + 1e-9 ? -aDe : -ds;", "      const ds = d(s), z = -ds;", 'm',
  'fiecare trecere până la fundul canelurii: mai adânc decât pasul')
o('T06', IN, "    if (urm) fixe.push((iv.b + urm.a) / 2);", "", 'm', 'fără nodul dintre două intervale apropiate: fundul taie peste rampă')
o('T07', IN, "    const inauntru = (s: number): boolean => d(s) > aDe + 1e-9;", "    const inauntru = (s: number): boolean => d(s) > -1;", 'm',
  'trecerile taie și pe intervalul oprit (la cota trecerii dinainte)')
# ── Lucrarea (job.ts) ────────────────────────────────────────────────────────────────────────────────────────────────
o('J01', JB, "        if (o.rampa) return `${unde}: încrucișările împletite nu merg cu rampa intrării: trecerile coboară singure`;\n", '', 'm',
  'rampa intrării lăsată peste încrucișări')
o('J02', JB, "        if (o.despartire === true) return `${unde}: încrucișările împletite nu merg cu despărțirea foii`;\n", '', 'm',
  'despărțirea foii lăsată cu treceri care nu taie toată adâncimea')
o('J03', JB, "      const iv = inversat ? intervaleInversate(opr, lungimeBucla(c), c.inchis) : opr;", "      const iv = opr;", 'm',
  'pe calea inversată de Direcție, intervalele oprite rămân în pozițiile drumului desenat')
o('J04', JB, "      idx.forEach((iu, j) => { const l = plan.intervale[j] ?? []; if (l.length > 0) opriri.set(iu, l); });", "", 'm',
  'planul nu ajunge la tăieturi: căile se taie una peste alta')
o('J05', JB, "        if (!(o.tip === 'profil' && o.latura === 'pe-linie')) return `${unde}: încrucișările împletite sunt doar ale profilului pe linie`;\n", '', 'm',
  'încrucișările primite pe altă latură')
# ── Inversările în lume (lume.ts) ────────────────────────────────────────────────────────────────────────────────────
o('W01', LU, "inversate: c.inversate.map((q) => ({ p: aplica(m, { x: q.x, y: q.y }), eticheta:", "inversate: c.inversate.map((q) => ({ p: { x: q.x, y: q.y }, eticheta:", 'm',
  'inversările rămân în coordonatele piesei: cu instanța mutată, întorc altă încrucișare')
o('W02', LU, "          ...(o.incrucisari !== undefined ? { incrucisari: incrucisariInLume(o.incrucisari, matriceInstanta(i)) } : {}),\n", '', 'm',
  'câmpul nu ajunge la tăietură')
# ── Documentul (v35) ─────────────────────────────────────────────────────────────────────────────────────────────
o('D01', 'src/model/schemaDocument.ts', "    joc: v.pipe(finit, v.minValue(0), v.maxValue(JOC_INCRUCISARI_MAXIM)),", "    joc: v.number(),", 'd',
  'ușa primește un joc negativ, peste 50 sau NaN')
o('D02', 'src/model/schemaDocument.ts', "    lungimeRampa: pozitiv(PLAFON.latura),\n    forma: v.optional(v.picklist(['liniar', 'lin'])),\n    inversate:",
  "    lungimeRampa: v.optional(v.number()),\n    forma: v.optional(v.picklist(['liniar', 'lin'])),\n    inversate:", 'd',
  'ușa primește încrucișările fără rampa înapoi, sau cu una de 0, negativă, NaN')
o('D03', 'src/model/schemaDocument.ts', "    inversate: v.optional(v.pipe(v.array(v.looseObject({ x: finit, y: finit })), v.maxLength(INVERSARI_MAXIME))),",
  "    inversate: v.optional(v.array(v.unknown())),", 'd', 'ușa primește inversări care nu sunt puncte, sau peste 10 000')
o('D04', 'src/model/migrari.ts', "      if (ob(o) && Object.hasOwn(o, 'incrucisari')) {", "      if (false) {", 'd',
  'un v34 cu `incrucisari` migrat pe tăcute la v35')
o('D05', 'src/model/migrari.ts', "  34: v34v35,\n", '', 'd', 'fără migrarea v34 → v35: documentele de ieri nu se mai deschid')
# ── Fereastra (partea pură) ──────────────────────────────────────────────────────────────────────────────────────────
o('F01', ER, "  return p.tip === 'profil' && p.latura === 'pe-linie';\n}", "  return p.tip === 'profil';\n}", 'm', 'încrucișările oferite și pe o parte')
# 3.Bs (23.12): mutată pe codul de azi (743aafdaa: fără semn, un joc negativ nu se citește; rămâne doar marginea de sus)
o('F02', ER, "  if (joc === null || joc > MARGINI_OPERATIE.jocIncrucisari) return 'joc';",
  "  if (joc === null) return 'joc';", 'm', 'un joc peste 50 mm lăsat')
# F03 (un joc negativ lăsat) era practic echivalentă: `citesteNumar` fără semn nu citește un număr negativ; scoasă cu codul ei.
o('F04', ER, "  if (p.rampa) return 'rampa';\n  if (p.despartire) return 'despartire';\n  if (p.urechi) return 'urechi';\n  return null;\n}\n\n/** Încrucișările pe care",
  "  if (p.despartire) return 'despartire';\n  if (p.urechi) return 'urechi';\n  return null;\n}\n\n/** Încrucișările pe care", 'm', 'fereastra lasă rampa intrării cu încrucișări')
o('F05', ER, "  return { joc, lungimeRampa: L, ...(p.formaIncrucisari === 'lin' ? { forma: 'lin' as const } : {}) };",
  "  return { joc, lungimeRampa: L };", 'm', 'forma lină nu se scrie: rampa iese liniară')
o('F06', VO, "  const r = { ...(vechi ?? {}), ...nou } as Record<string, unknown>;\n  if (nou.forma === undefined && vechi?.forma !== 'liniar') delete r['forma'];\n  return r as IncrucisariDoc;",
  "  const r = { ...nou } as Record<string, unknown>;\n  return r as IncrucisariDoc;", 'm', 'Exportă pierde inversările din document')
o('F07', EG, "    const inc: GrupExport[] = f.incrucisari === true ? ['incrucisari'] : [];", "    const inc: GrupExport[] = [];", 'm',
  'grupul încrucișărilor nu apare')
o('F08', EG, "canelura: 'capete', incrucisari: 'incrucisari',", "canelura: 'capete', incrucisari: 'adancime',", 'm',
  'greșeala încrucișărilor în grupul adâncimii, departe de câmp')
# ── Fereastra (e2e) ──────────────────────────────────────────────────────────────────────────────────────────────────
# 3.Bs (23.12): mutată pe codul de azi (36ffa406c: între încrucișări și supracursă au intrat pereții și restul)
o('E01', DE, "&& incrucisarileBune && peretiiBuni", "&& peretiiBuni", 'e2e',
  'exportul pornește cu un joc greșit')
o('E02', DE, "      incrucisari: o.valori.incrucisari !== undefined, jocIncrucisari:", "      incrucisari: false, jocIncrucisari:", 'e2e',
  'fereastra redeschisă nu citește încrucișările din document')
o('E03', DE, "    const incrucisari = inc !== undefined ? { incrucisari: inc } : {};", "    const incrucisari = {};", 'e2e',
  'Exportă nu duce încrucișările în valorile operației')

SETURI = {
    'm': ['test/unit/incrucisari.test.ts', 'test/unit/incrucisari.lucrare.oracol.test.ts', 'test/unit/export.incrucisari.test.ts', 'test/unit/export.grupuri.test.ts'],
    'd': ['test/unit/document.v35.oracol.test.ts', 'test/unit/documente.aur.test.ts'],
}
E2E = ['test/e2e/export.incrucisari.spec.ts']
