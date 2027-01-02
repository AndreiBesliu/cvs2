# Lista de otrăvuri a feliei 28.9↑s-1 (ADR 0297, S1: piesele fiecărei operații, pe drumul cel mai scurt): partea pură
# (`drumScurt.ts`), lucrarea (`job.ts`: piesele ținute deoparte, rândurile care nu se reordonează, locul după o schimbare de freză,
# „Direcție: cel mai scurt drum” pe ordinea desenului, programul în ordinea desenului păstrat când nu e mai lung), cererea
# exportului, fereastra, „Mașina mea”, Setări și poarta (ordinea de la ADR 0037 §8 cu `drumScurt`), aleasă de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


DS = 'src/cam/drumScurt.ts'
JOB = 'src/cam/job.ts'
CC = 'src/jobs/calculCam.ts'
DE = 'src/ui/DialogExport.tsx'
EC = 'src/app/ExportConectat.tsx'
MM = 'src/app/masinaMea.ts'
ST = 'src/app/Setari.tsx'
DO = 'test/oracles/deschise.ts'

# Partea pură.
o('U01', DS, "      if (v < bd) { bd = v; best = i; }", "      if (v > bd || best < 0) { bd = v; best = i; }", 'unit',
  '„cel mai apropiat” ia cea mai depărtată piesă')
o('U02', DS, "  return lungimeDrum(piese, o, de) < lungimeDrum(piese, desen, de) - PRAG ? o : desen;", "  return o;", 'unit',
  'o ordine care nu e mai scurtă decât a desenului o înlocuiește (programul nu mai e octet cu octet)')
o('U03', DS, "  if (aici === null) { rez.push(0); luat[0] = 1; aici = (piese[0] as PiesaDrum).capat; }",
  "  if (aici === null) { rez.push(n - 1); luat[n - 1] = 1; aici = (piese[n - 1] as PiesaDrum).capat; }", 'unit',
  'fără loc știut (începutul, după o schimbare de freză), prima piesă a desenului nu mai rămâne prima')
# 28.9↑s-6 (27.12): U04–U07 pe setul `pur` (doar `drumScurt.test.ts`): sub ele, probele pe program ies din termen (2-opt fără
# îmbunătățire reală se învârte), deci setul `unit` le spunea „expirate”, nu prinse.
o('U04', DS, "dist(a, c) + dist(b, q(j + 1)) - ab - dist(c, q(j + 1));", "dist(a, c) + dist(c, q(j + 1)) - ab - dist(b, q(j + 1));", 'pur',
  '2-opt cu câștigul socotit greșit')
o('U05', DS, "          o.splice(j < i ? j + 1 : j, 0, m as number);", "          o.splice(j + 1, 0, m as number);", 'pur',
  'Or-opt pune piesa alături de locul socotit')
o('U06', DS, "  return Math.sqrt(dx * dx + dy * dy);", "  return Math.sqrt(dx * dx);", 'pur', 'distanța doar pe X')
o('U07', DS, "export const PASI_DRUM = 24_000_000;", "export const PASI_DRUM = 0;", 'pur',
  'fără îmbunătățire: doar „cel mai apropiat”')

# Lucrarea.
o('J01', JOB, "t.despartire !== true && t.incrucisari === undefined && operatieDe(t)?.directie !== 'scurt'",
  "t.incrucisari === undefined && operatieDe(t)?.directie !== 'scurt'", 'unit', 'despărțirile marcate se reordonează')
o('J02', JOB, "t.despartire !== true && t.incrucisari === undefined && operatieDe(t)?.directie !== 'scurt'",
  "t.despartire !== true && t.incrucisari === undefined", 'unit', 'căile pe „cel mai scurt drum” se reordonează')
o('J03', JOB, "    if (!(rapideInPlan(miscari) < rapideInPlan(desen) - 1e-9)) { miscari.length = 0; for (const m of desen) miscari.push(m); }",
  "    void desen;", 'unit', 'programul în ordinea desenului nu mai rămâne când drumul scurt nu scurtează rapidele')
o('J04', JOB, "aici = regim.drumScurt === true ? pozDesen() : ultimaPozitie(miscari);", "aici = ultimaPozitie(miscari);", 'unit',
  '„Direcție: cel mai scurt drum” pe locul din programul reordonat (piesele ei ies altfel decât fără S1)')
o('J05', JOB, "    if (m.tip === 'schimba-scula') return null;", "    if (m.tip === 'schimba-scula') continue;", 'unit',
  'după o schimbare de freză, drumul pornește din locul de dinainte (poziția nu se mai știe)')
o('J06', JOB, "    if (regim.drumScurt !== true || laBanca.has(it)) return null;", "    if (laBanca.has(it)) return null;", 'unit',
  'drumul scurt și fără bifă (programul de azi se schimbă)')
# J07, practic echivalentă (28.9↑s-6): o piesă care începe cu o schimbare de freză n-are un început știut (`capeteBucata`
# întoarce null), deci se scrie pe loc, înaintea celorlalte, ca orice bucată fără pornire: schimbarea rămâne înaintea pieselor.
o('J07', JOB, "    while (e < miscari.length && miscari[e]?.tip === 'schimba-scula') e++;", "    void e;", 'unit',
  'schimbarea frezei pleacă odată cu prima piesă a rândului')
o('J08', JOB, "    if (m.tip === 'rapida' && m.la.X !== undefined && m.la.Y !== undefined) { start = { x: m.la.X, y: m.la.Y }; break; }",
  "    if (m.tip === 'rapida' && m.la.X !== undefined && m.la.Y !== undefined) { start = { x: m.la.Y, y: m.la.X }; break; }", 'unit',
  'pornirea piesei citită cu X și Y inversate')

# Cererea, fereastra, „Mașina mea”, Setări.
# 28.9↑s-6 (27.12): C01 și E01 mutate pe codul de azi (bifa merge în lucrare doar pe un post cu comentarii).
o('C01', CC, "    ...(p.drumScurt === true && contract.comentariu !== null ? { drumScurt: true } : {}),\n  };", "  };", 'unit',
  'cererea exportului nu duce bifa în lucrare')
o('M01', MM, "prinFoaie: true, setari: '', drumScurt: true,", "prinFoaie: true, setari: '', drumScurt: false,", 'unit',
  'bifa oprită implicit')
# 28.9↑s-3 (02.01): mutată pe codul de azi (după bifa drumului scurt, cererea primește proba în aer).
o('E01', DE, "    ...(drumScurt && postAles?.comentarii !== false ? { drumScurt: true } : {}),\n    // Proba în aer", "    // Proba în aer", 'e2e', 'fereastra nu pune bifa în cerere')
o('E02', EC, "      drumScurt={masina.drumScurt}\n", "      drumScurt={false}\n", 'e2e', 'fereastra nu citește bifa din „Mașina mea”')
o('E03', EC, "      onDrumScurt={(bifata: boolean) => { schimbaMasinaMea({ drumScurt: bifata }); }}",
  "      onDrumScurt={(bifata: boolean) => { void bifata; }}", 'e2e', 'bifa din fereastră nu se ține')
o('E04', ST, "          la={(v) => { schimba({ drumScurt: v }); }} />", "          la={(v) => { schimba({ prinFoaie: v }); }} />", 'e2e',
  'bifa din Setări scrie altă valoare')

# Poarta (oracolul): ordinea de la §8.
o('O01', DO, "    if (maxim && loc(j) < loc(maxim.j)) {", "    if (maxim && j < maxim.j) {", 'unit',
  'poarta nu primește nodurile reordonate cu `drumScurt`')
o('O02', DO, "    if (!drumScurt) return j;\n", "", 'unit', 'poarta primește nodurile reordonate și fără `drumScurt`')

SETURI = {'unit': ['test/unit/drumScurt.test.ts', 'test/unit/drumScurt.program.test.ts', 'test/unit/masinaMea.test.ts'],
          'pur': ['test/unit/drumScurt.test.ts']}
E2E = ['test/e2e/export.drumScurt.spec.ts']
