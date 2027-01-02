# Sabotajele feliei 4.A↑ „calculul CAM în bazinul de workere” (ADR 0109), 30.10.2026: fiecare mecanism al codecului IR, al
# bazinului CAM, al calculului mutat și al legăturii din interfață, stricat o dată; proba care îl apără trebuie să pice.
# Alese de autorul feliei (plasa autorului, nu runda independentă din `PLAN.md` §4.3).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă în afara Drive-ului.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
#
# Rezultatul (30.10, worktree de la 2d0af31, apoi e970c85). Bazele verzi: cam 10, cam2 42.
# - Prima rundă: 22 / 25 prinse.
#   - C07 (secundele prin float32) a scăpat: programul sintetic avea doar pauze întregi; proba nouă are o pauză de 2,001 s.
#   - K01 și K02 (supracursa la traseu și la vederea 3D) au scăpat: corpusul n-avea nicio tăietură sub foaie; caz nou,
#     „sub-foaie”.
#   - M03 a fost prinsă după 184 s: a picat și o probă imediată, dar workerul tăcut ținea procesul până la termen.
# - A doua rundă, pe cele trei: prinse.
# - E2E (M04, M05), de mână: `npx` lipsește local, deci build-ul și spec-ul au rulat cu `node` direct. Ambele prinse; controlul
#   e2e e verde înainte și după.
# - Total: 27 / 27.
# - 15.12.2026 (din `main` `41cb4215`, după 18.1↑h-11…h-18 și 21.D↑): C04, B05, B06, K01–K05 și M02–M04 ieșeau VOID; mutate pe
#   codul de acum, toate prinse (unitare 10 / 10, în browser M04). M05, practic echivalentă, scoasă (motivul, la locul ei). B08,
#   mutată în unirea 254.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


IMP = 'src/jobs/impachetare.ts'
BAZ = 'src/jobs/bazinCam.ts'
CAL = 'src/jobs/calculCam.ts'
LUC = 'src/jobs/lucratorCam.ts'
EXP = 'src/ui/actiuniExportCalcul.ts'
APP = 'src/app/App.tsx'

E2E = ['test/e2e/cam-bazin.spec.ts']

SETURI = {
    'cam': ['test/unit/cam.bazin.test.ts'],
    'cam2': ['test/unit/cam.bazin.test.ts', 'test/unit/export.calcul.test.ts', 'test/unit/rezumat.test.ts', 'test/unit/placa02.test.ts',
             'test/unit/simulare.export.test.ts', 'test/unit/animatie.timp.test.ts'],
}

# ---- codecul IR ----
o('C01', IMP, "sens: masca & ORAR ? 'orar' : 'trigonometric'", "sens: masca & ORAR ? 'trigonometric' : 'orar'", 'cam', 'sensul arcelor inversat')
o('C02', IMP, "const AXE: readonly Axa[] = ['X', 'Y', 'Z', 'A'];", "const AXE: readonly Axa[] = ['Y', 'X', 'Z', 'A'];", 'cam',
  'axele în altă ordine (simetric la împachetare: doar ordinea câmpurilor o vede)')
o('C03', IMP, 'const element = masca & ELEMENT ? text() : undefined, operatie = masca & OPERATIE ? text() : undefined;',
  'const operatie = masca & OPERATIE ? text() : undefined, element = masca & ELEMENT ? text() : undefined;', 'cam',
  'elementul și operația etichetei citite în altă ordine')
# C04, mutată la 15.12.2026 pe codul lui 18.1↑h-11 (blocurile de tăieri numărate și ele); aceeași greșeală.
o('C04', IMP, "  if (k !== numere.length || t !== texte.length || s !== scule.length || b !== blocuri.length) throw new Error('programul împachetat are date în plus');\n", '', 'cam',
  'datele în plus trec')
o('C05', IMP, "        const la = tinta(masca), x = ia(), y = ia();", "        const la = tinta(masca), y = ia(), x = ia();", 'cam', 'centrul arcului cu X și Y schimbate')
o('C06', IMP, "scula: scule[s++] as Scula", "scula: scule[s] as Scula", 'cam', 'toate schimbările primesc prima sculă')
o('C07', IMP, "      case 'pauza': pune(m.secunde); break;", "      case 'pauza': pune(Math.fround(m.secunde)); break;", 'cam', 'secundele trec prin float32')
o('C08', IMP, "      default: throw new Error(`programul împachetat are o mișcare de fel necunoscut (${String(feluri[i])}) la ${i}`);", '      default: break;',
  'cam', 'un fel necunoscut e sărit în tăcere')

# ---- bazinul CAM ----
o('B01', BAZ, '      w.terminate();\n    }\n    function cade', '    }\n    function cade', 'cam', 'workerul nu se oprește la capăt')
o('B02', BAZ, "    semnal?.addEventListener('abort', anuleaza);\n", '', 'cam', 'anularea nu oprește workerul')
o('B03', BAZ, '      if (e.data.ok) rezolva(e.data.raspuns);\n      else respinge(new Error(e.data.motiv));', '      rezolva(e.data.raspuns);', 'cam',
  'o excepție a calculului trece drept răspuns')
# 3.Bs (23.12): mutată pe codul de azi (5c29822c9: căderea spune și dacă workerul primise cererea, `primit ? 'calcul' : 'cazut'`)
o('B04', BAZ, "    w.onerror = (e) => { e.preventDefault(); cade(new LucratorCazut(`workerul CAM a căzut: ${e.message || 'fără mesaj'}`, primit ? 'calcul' : 'cazut')); };",
  "    w.onerror = (e) => { e.preventDefault(); cade(new CalculAnulat()); };", 'cam', 'workerul căzut trece drept anulare (nu ajunge în jurnal)')
# B05 și B06, mutate la 15.12.2026 pe `calculeaza` de acum (utilizarea aplicației, A.8d: ramura e un ternar); aceleași greșeli.
o('B05', BAZ, "    const r = typeof __CNCVS2_CONSTRUIT__ === 'undefined' && typeof Worker === 'undefined'\n",
  "    const r = typeof __CNCVS2_CONSTRUIT__ === 'undefined'\n", 'cam', 'workerul nu se folosește niciodată în afara build-ului')
o('B06', BAZ, '  if (o.semnal?.aborted) throw new CalculAnulat();\n  // Utilizarea aplicației', '  // Utilizarea aplicației', 'cam', 'o cerere deja anulată pornește calculul')
o('B07', BAZ, "    const termen = setTimeout(() => { cade(new LucratorCazut(`calculul CAM n-a răspuns în ${Math.round(termenMs / 1000)} s`, 'termen')); }, termenMs);",
  "    const termen = setTimeout(() => { cade(new Error(`calculul CAM n-a răspuns în ${Math.round(termenMs / 1000)} s`)); }, termenMs);", 'cam',
  'termenul trece drept refuz, nu drept defecțiune')
o('B08', BAZ, "  return calculeaza({ fel: 'timp', program, foaie, setari }, transferabileImpachetare(program), o) as Promise<RezumatJob>;",
  "  return calculeaza({ fel: 'timp', program, foaie, setari }, [], o) as Promise<RezumatJob>;", 'cam', 'programul timpului copiat, nu transferat')

# ---- calculul mutat și workerul ----
# K01–K05, mutate la 15.12.2026 pe `programFoii` (urechile „unde ține”, 11.3↑e), pe exportul cu dopuri (12.1↑) și pe rezumatul cu
# banca (17.C↑); aceleași greșeli.
o('K01', CAL, '  const r = programFoii(doc, REGIM_IMPLICIT, 0, false, reliefuri, cote);\n  return r.ok', '  const r = programFoii(doc, REGIM_IMPLICIT, 1, false, reliefuri, cote);\n  return r.ok', 'cam',
  'traseul cu supracursă (alt program decât al documentului)')
# K02 reorientată la 12.1↑e (19.11): simularea foii e acum ramura fără dop a lui `calculeazaSimularea` (ADR 0178), indentată.
o('K02', CAL, '    const job = programFoii(doc, REGIM_IMPLICIT, 0, false, reliefuri, cote);\n    if (!job.ok) return { ok: false, motiv: job.motiv };\n    const p = pregatesteProgram',
  '    const job = programFoii(doc, REGIM_IMPLICIT, 1, false, reliefuri, cote);\n    if (!job.ok) return { ok: false, motiv: job.motiv };\n    const p = pregatesteProgram', 'cam',
  'vederea 3D cu supracursă')
o('K03', CAL, "      return { raspuns: r, transfer: r.ok ? deTransferat([r.program.octeti, ...r.fisiere.map((f) => f.octeti), ...r.dopuri.flatMap((d) => [d.program.octeti, ...d.fisiere.map((f) => f.octeti)]), ...vederiSimulare(r.simulare)]) : [] };",
  "      return { raspuns: r, transfer: [] };", 'cam', 'octeții și mutările exportului copiate, nu transferate')
o('K04', CAL, "    simulare, foaie: { latime, inaltime, grosime }, desprinse: desprinseFoii(doc, simulare, reliefuri),",
  "    simulare, foaie: { latime, inaltime, grosime: grosime + 1 }, desprinse: desprinseFoii(doc, simulare, reliefuri),", 'cam2', 'simularea exportului pe o foaie mai groasă')
# K05 mutată la 28.9↑h (rezumatul primește contractul postului); aceeași greșeală.
o('K05', CAL, "      ? unesteRezumate(e.fisiere.map((f) => rezumatJob(f, f.scula ? [f.scula] : sculeProgram(program), p.setariMasina, coduriBanca(program), contract)))",
  "      ? rezumatJob(e.exportat, sculeProgram(program), p.setariMasina, coduriBanca(program), contract)", 'cam2', 'fișierele separate: rezumatul doar al primului')
o('K06', LUC, '    lucrator.postMessage({ id, ok: true, raspuns }, transfer);', '    lucrator.postMessage({ id, ok: true, raspuns });', 'cam',
  'workerul nu transferă răspunsul')

# ---- firul principal ----
o('M01', EXP, '  return r.ok ? { ...r, traseu: { program, foaie, setari } } : r;\n}', '  return r;\n}', 'cam',
  'timpul de lângă traseu fără programul lui (animația n-ar mai porni)')
# M02–M05, mutate la 15.12.2026 pe exportul de acum (inceputurile, programul ocolit) și pe efectul traseului din `App.tsx` (ADR 0112
# §8: traseul arătat se calculează din nou singur); aceleași greșeli.
o('M02', EXP, '    simulare: (s) => simuleazaExport(simulare, foaie, s), ...(ocolit ? { ocolit } : {}),',
  "    simulare: (s) => simuleazaExport({ ok: false, motiv: 'x', miscare: -1 }, foaie, s), ...(ocolit ? { ocolit } : {}),", 'cam', 'exportul fără simulare')
# Mutată pe codul din 18.1↑c (25.11: argumentul `reliefuri`, ordinea cu finisările, bila); aceeași greșeală.
o('M03', EXP, '  const r = await exportInBazin(doc, p, semnal ? { semnal } : {}, await resurse(doc, semnal));', '  const r = await exportInBazin(doc, p, {}, await resurse(doc, semnal));', 'cam',
  'exportul nu mai poate fi anulat')
o('M04', APP, '      c.ac.abort();\n      traseuInCurs.current = null;', '      traseuInCurs.current = null;', 'e2e',
  'un document schimbat nu oprește workerul traseului')
# M05 („un document schimbat nu scoate calculul vechi din pânză”) scoasă la 15.12.2026: practic echivalentă de la ADR 0112 §8.
# Ramura pe care o strica (`setTraseu` cât traseul e ascuns) nu mai are ce face: traseul trece „în calcul” doar cât e arătat,
# iar singurul drum care îl ascunde (`comutaTraseu`) cere starea „gata” sau „refuz”. Mutată pe codul de acum, a scăpat (4 / 4).
# Calculul vechi oprit la o schimbare a documentului rămâne apărat de M04.
