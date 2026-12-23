# Lista de otrăvuri a feliei 16.B↑b (canelura cu capetele în rampă; ADR 0306 §1, răspunsul 2a), aleasă de autor: adâncimea pe
# hârtie (liniar, lin, fiecare fel de capete), trecerile (pasul, intervalul, coardele rampei line), refuzurile lucrării (calea
# închisă, rampele care nu încap, rampa intrării, despărțirea foii), coardele arcelor pentru freza în V și cea profilată, drumul
# capetelor drepte, trecerea câmpului în lume; în fereastră, regula (unde se aplică, refuzul pe rând, ce scrie Exportă, îmbinarea
# cu documentul), rândul „pe hârtie”, grupul și, în e2e, câmpurile, refuzul, scrierea și citirea înapoi.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`
# în clonă).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CA = 'src/cam/caneluraAdancime.ts'
CN = 'src/cam/canelura.ts'
JB = 'src/cam/job.ts'
LU = 'src/model/lume.ts'
ER = 'src/ui/exportRand.ts'
EG = 'src/ui/exportGrupuri.ts'
VO = 'src/app/valoriOperatii.ts'
HE = 'src/app/hartieExport.ts'
EC = 'src/app/ExportConectat.tsx'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# ── Lucrarea ─────────────────────────────────────────────────────────────────────────────────────────────────────────
o('B01', CA, "(forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t);", "(forma === 'lin' ? Math.sin((Math.PI / 2) * t) : 1);", 'm',
  'rampa liniară cade drept la adâncime (capete drepte pe tăcute)')
o('B02', CA, "(forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t);", "(forma === 'lin' ? t : t);", 'm', 'rampa lină e tot liniară')
o('B03', CA, "    case 'sfarsit': return { inceput: 0, sfarsit: L };", "    case 'sfarsit': return { inceput: L, sfarsit: 0 };", 'm',
  'rampa „la sfârșit” pusă la început')
o('B04', CA, "    case 'fus': return { inceput: P / 2, sfarsit: P / 2 };", "    case 'fus': return { inceput: L, sfarsit: L };", 'm',
  'fusul cu lungimea rampei (lipsă) în loc de jumătatea căii')
o('B05', CA, "Math.max(-adancimeCanelura(c, D, P, s), -aLa);", "-adancimeCanelura(c, D, P, s);", 'm',
  'fiecare trecere până la fundul canelurii: mai adânc decât pasul')
o('B06', CA, "  const sA = r.inceput > 0 && aDe > 0 ? inversa(aDe / D, forma) * r.inceput : 0;", "  const sA = 0;", 'm',
  'trecerile încep de la capăt, prin aerul tăiat de trecerea dinainte')
o('B07', CA, "      const n = Math.max(1, Math.ceil((Math.PI / 2) * Math.sqrt(D / (8 * TOL_CANELURA))));", "      const n = 1;", 'm',
  'rampa lină dintr-o singură coardă: fundul mult deasupra sinusului')
o('B08', CA, "    if (c.capete === 'amandoua' && 2 * L > P + EPS_CANELURA) {", "    if (c.capete === 'amandoua' && L > P + EPS_CANELURA) {", 'm',
  'două rampe care nu încap pe cale, lăsate')
o('B09', CA, "  if (inchis) return 'capetele canelurii cer o cale deschisă: o buclă închisă n-are capete';\n", '', 'm',
  'capetele pe o buclă închisă (unde n-are capete) lăsate')
o('B10', JB, "        if (o.rampa) return `${unde}: canelura cu capetele în rampă nu merge cu rampa intrării: capetele coboară singure`;\n", '', 'm',
  'rampa intrării lăsată peste capetele în rampă')
o('B11', JB, "        if (o.despartire === true) return `${unde}: canelura cu capetele în rampă nu merge cu despărțirea foii`;\n", '', 'm',
  'despărțirea foii lăsată cu capete care nu trec toată adâncimea')
o('B12', JB, "      const f = t.scula.forma?.tip;\n      tr = traseuCanelura(f === 'v' || f === 'profil' ? cuCoarde(cale) : cale", '      const f = t.scula.forma?.tip;\n      tr = traseuCanelura(cale', 'm', 'freza în V pe arc, cu Z schimbat pe arc: o elice pe care simularea nu o judecă')
o('B13', CN, "    const pas = raza > tol ? 2 * Math.acos(1 - tol / raza) : Math.PI;", "    const pas = raza > tol ? 4 * Math.acos(1 - tol / raza) : Math.PI;", 'm',
  'coardele arcelor cu săgeata peste toleranță')
o('B14', JB, " if (can !== undefined && can.capete !== 'drept' && latura === 'pe-linie') {", " if (can !== undefined && latura === 'pe-linie') {", 'm',
  'capetele drepte trec prin drumul canelurii: alt program decât cel de azi')
o('B15', LU, "          ...(o.canelura !== undefined ? { canelura: o.canelura } : {}),\n", '', 'm', 'capetele nu ajung la tăietură: canelura dreaptă')
# ── Documentul (v34) ─────────────────────────────────────────────────────────────────────────────────────────────
o('D01', 'src/model/schemaDocument.ts', "    capete: v.picklist(['drept', 'inceput', 'sfarsit', 'amandoua', 'fus']),", "    capete: v.string(),", 'd',
  'ușa primește orice text drept capete')
o('D02', 'src/model/schemaDocument.ts', "    lungimeRampa: v.optional(pozitiv(PLAFON.latura)),", "    lungimeRampa: v.optional(v.number()),", 'd',
  'ușa primește o lungime a rampei de 0, negativă sau NaN')
o('D03', 'src/model/migrari.ts', "      if (ob(o) && Object.hasOwn(o, 'canelura')) {", "      if (false) {", 'd',
  'un v33 cu `canelura` migrat pe tăcute la v34')
o('D04', 'src/model/migrari.ts', "  33: v33v34,\n", '', 'd', 'fără migrarea v33 → v34: documentele de ieri nu se mai deschid')
# ── Fereastra (partea pură) ──────────────────────────────────────────────────────────────────────────────────────────
o('C01', ER, "  return p.tip === 'profil' && p.latura === 'pe-linie' && p.caiDeschise === true;", "  return p.tip === 'profil' && p.latura === 'pe-linie';", 'm',
  'capetele oferite și pe o buclă închisă')
o('C02', ER, "  if (capete !== 'fus' && !inMargini(p.lungimeCanelura ?? '', MARGINI_OPERATIE.lungimeRampa)) return 'lungime';\n", '', 'm',
  'lungimea rampei de necitit sau zero, lăsată')
o('C03', ER, "  if (capete !== 'fus' && !inMargini(p.lungimeCanelura ?? '', MARGINI_OPERATIE.lungimeRampa)) return 'lungime';\n  if (p.despartire) return 'despartire';\n", "  if (capete !== 'fus' && !inMargini(p.lungimeCanelura ?? '', MARGINI_OPERATIE.lungimeRampa)) return 'lungime';\n", 'm', 'fereastra lasă despărțirea foii cu capete în rampă')
o('C04', ER, "motivCanelura(c, p.lungimeCale, false) !== null) return 'cale';", "motivCanelura(c, p.lungimeCale * 2, false) !== null) return 'cale';", 'm',
  'rampele judecate pe o cale de două ori mai lungă')
o('C05', ER, "  const L = capete === 'fus' ? null : citesteNumar((p.lungimeCanelura ?? '').trim());", "  const L = citesteNumar((p.lungimeCanelura ?? '').trim());", 'm',
  'la fus, Exportă scrie o lungime nefolosită')
o('C06', ER, "...(p.formaCanelura === 'lin' ? { forma: 'lin' as const } : {})", "...{}", 'm', 'forma lină nu se scrie: rampa iese liniară')
o('C07', VO, "  if (nou.lungimeRampa === undefined) delete r['lungimeRampa'];\n  if (nou.forma === undefined && vechi?.forma !== 'liniar') delete r['forma'];", "  if (nou.lungimeRampa === undefined) delete r['lungimeRampa'];\n  if (nou.forma === undefined) delete r['forma'];", 'm',
  'un Exportă fără schimbare șterge forma liniară scrisă în document')
o('C08', VO, "caneluraScrisa(o.canelura, v.canelura)", "o.canelura", 'm', 'Exportă nu scrie capetele din fereastră')
o('C09', HE, "  const P = lungime ?? Math.max(100, 4 * (c.lungimeRampa ?? 0));", "  const P = Math.max(100, 4 * (c.lungimeRampa ?? 0));", 'm',
  'desenul pe o cale de schiță, nu pe a rândului')
o('C10', EG, "decalare: 'adancime', canelura: 'capete',", "decalare: 'adancime', canelura: 'adancime',", 'm', 'greșeala capetelor în grupul adâncimii, departe de câmp')
# 3.Bs (23.12): mutată pe codul de azi (5c3c8b1c2: grupul capetelor stă acum între cele comune și încrucișări)
o('C11', EG, "[...comune, ...(f.capete === true ? ['capete' as const] : []), ...inc]", "[...comune, ...inc]", 'm', 'grupul capetelor nu apare')
# ── Fereastra (e2e) ──────────────────────────────────────────────────────────────────────────────────────────────────
o('E01', FO, "        {(p.capete ?? 'drept') !== 'drept' && p.capete !== 'fus' && (", "        {false && p.capete !== 'fus' && (", 'e2e',
  'fișa n-are câmpul lungimii rampei')
# 3.Bs (23.12): mutată pe codul de azi (5c3c8b1c2 și după: între caneluri și supracursă au intrat încrucișările și restul)
o('E02', DE, "&& canelurileBune && incrucisarileBune", "&& incrucisarileBune", 'e2e',
  'exportul pornește cu rampe care nu încap')
o('E03', DE, "    const canelura = can !== undefined ? { canelura: can } : {};", "    const canelura = {};", 'e2e',
  'Exportă nu duce capetele în valorile operației')
o('E04', DE, "      capete: o.valori.canelura?.capete ?? 'drept',", "      capete: 'drept',", 'e2e', 'fereastra redeschisă nu citește capetele din document')
o('E05', EC, "      ...((l) => (l !== undefined ? { lungimeCale: l } : {}))(lungimeCaiDeschise(o.noduri.map((n) => dupaIdLume.get(`${inst}/${n}`)))),\n", '', 'e2e',
  'rândul fără lungimea căii: rampele care nu încap trec de fereastră')

SETURI = {
    'd': ['test/unit/document.v34.oracol.test.ts', 'test/unit/documente.aur.test.ts'],
    'm': ['test/unit/canelura.rampa.test.ts', 'test/unit/export.canelura.test.ts', 'test/unit/export.grupuri.test.ts'],
}
E2E = ['test/e2e/export.canelura.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): B12, B14, C03, C07.
