# Lista de otrăvuri a feliei 28.9↑g-8 (dubla recenzie a lui 28.9↑g-7: nivelul cuibăririi pe tăietură, nu pe instanță, în cod,
# în fereastră și în oracol; insula din gaura aceleiași piese; gruparea pe freză pe clasă și nivel; bugetul spus la export;
# pragul „prin foaie” al postului; ceDifera pe o ordine identică), aleasă de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'src/model/pieseInGauri.ts'
PF = 'src/model/pragPrinFoaie.ts'
OT = 'src/model/ordineTaieturi.ts'
UF = 'src/model/unireFreza.ts'
OR = 'src/model/ordine.ts'
CF = 'src/model/cuprinseFoaie.ts'
OE = 'src/ui/ordineExport.ts'
JO = 'src/cam/job.ts'
DE = 'src/ui/DialogExport.tsx'
EC = 'src/app/ExportConectat.tsx'
GA = 'test/oracles/gauri.ts'

# Ordinea lucrării (programul): nivelul pe tăietură.
o('P01', PG, "      if (g.t.idLume === t.idLume || p.x < g.cutie.minX", "      if (g.t.instanta === t.instanta || p.x < g.cutie.minX", 'g8',
  'gaura aceleiași instanțe nu cuprinde nimic: insula din gaura piesei se taie după gaură')
o('P02', PG, "    if (p) puncte.push({ t, p });", "    if (p && !puncte.some((x) => x.t.instanta === t.instanta)) puncte.push({ t, p });", 'g8',
  'un singur punct pe instanță (ca 28.9↑g-7): elementul din gaură al unei piese cu mai multe elemente rămâne după gaură')
o('P03', PG, "  return taieturi.map((t, i) => (t.tip !== 'profil' ? maxim.get(cheie(t)) ?? 0 : nivel[i] ?? 0));", "  return nivel;", 'g8',
  'buzunarul rupt în două: doar tăietura din gaură urcă, restul rămâne după gaură')
o('P04', OT, "  const loc = (i: number): string => `${clasaTaieturii(taieturi[i] as Taietura)}\\u0000${niveluri?.[i] ?? 0}`;",
  "  const loc = (i: number): string => `${clasaTaieturii(taieturi[i] as Taietura)}`;", 'g8',
  'gruparea pe freză trece granița nivelurilor: fereastra din gaura ramei, după gaura ramei')
o('P05', PG, "export const BUGET_CUPRINDERI = 50_000_000;", "export const BUGET_CUPRINDERI = 5_000_000;", 'g8',
  'bugetul de dinainte: o gaură de 25 000 de vârfuri cu 300 de piese lasă piese după gaură')
o('P06', JO, "  if (gauriIncomplete) {", "  if (false) {", 'g8', 'bugetul terminat nu se spune la export')
o('P07', PG, "  if (!complet) laDepasire?.();\n", "", 'g8', 'nivelurile nu spun bugetul terminat')
o('P08', OT, "  const { taieturi: automata, nivel } = automateCuNiveluri(doc, indexFoaie, laDepasire);", "  const { taieturi: automata, nivel } = automateCuNiveluri(doc, indexFoaie);", 'g8',
  'ordinea programului nu dă mai departe depășirea: exportul tace')
o('P09', PF, "export const prinFoaie = (adancime: number, grosime: number): boolean => adancime >= grosime - PRAG_PRIN_FOAIE;",
  "export const prinFoaie = (adancime: number, grosime: number): boolean => adancime >= grosime - 1e-9;", 'g8',
  'pragul de dinainte: 17,9996 (scris Z-18.000) nu e gaură, piesa din ea se taie după')
o('P10', PF, "export const PRAG_PRIN_FOAIE = 5e-4;", "export const PRAG_PRIN_FOAIE = 1e-3;", 'g8',
  'pragul prea larg: 17,9994 (scris Z-17.999) socotit gaură, ordinea schimbată fără motiv')
o('P11', PG, "  const nivel = (t: X, i: number): number => (laUrma(t) ? Number.NEGATIVE_INFINITY : n[i] ?? 0);\n  if (n.every((x) => x === 0))",
  "  const nivel = (t: X, i: number): number => (laUrma(t) ? Number.NEGATIVE_INFINITY : n[i] ?? 0);\n  if (n.some((x) => x === 0))", 'gauri',
  'lista nesortată cât o tăietură e la nivelul 0: piesa din gaură rămâne după gaură')

# „Unește cu freza lui”: încălcarea e a perechii tăietură – gaură.
o('W03', UF, "      for (const [t, gauri] of cuprinse) {\n        const k = cheieOperatie(t.piesa, t.operatie);",
  "      for (const [t, gauri] of cuprinse) {\n        const k = cheieOperatie(t.piesa, gauri[0]?.operatie ?? t.operatie);", 'g8',
  'încălcarea pusă pe operația găurii: unirea taie elementul din gaură după gaură')

# Oracolul (poarta 15 și §8 amendat), pe tăietură.
o('O04', GA, "    const aici = gauri.filter((g) => g.idLume !== idLume && g.contur.contine(p));",
  "    const aici = gauri.filter((g) => g.instanta !== instantaDe(idLume) && g.contur.contine(p));", 'g8',
  'oracolul pe instanță: insula din gaura aceleiași piese, tăiată după gaură, trece de poartă')
o('O05', GA, "const TOL_GROSIME = 5e-4;", "const TOL_GROSIME = 1e-6;", 'g8',
  'pragul de dinainte al porții: gaura scrisă Z-18.000 din 17,9996 nu e judecată')
o('O06', GA, "  for (const [idLume, t] of reg.taieturi) if (t.contur) rez.set(idLume, t.contur.punct);",
  "  for (const [idLume, t] of reg.taieturi) if (t.contur && ![...rez.keys()].some((k) => instantaDe(k) === instantaDe(idLume))) rez.set(idLume, t.contur.punct);", 'g8',
  'oracolul cu un singur punct pe instanță: elementul din gaură al unei piese cu mai multe elemente nu e judecat')
o('O07', GA, "-(cuprind.get(t.idLume)?.length ?? 0)", "-(cuprind.get(t.instanta)?.length ?? 0)", 'gauri',
  '§8 pe instanță: programul corect (piesa din gaură întâi) judecat greșit pe o foaie cu o cale deschisă')

# Fereastra, partea pură.
o('F01', OR, "    const proprii: P[] = r.elemente\n",
  "    const proprii: P[] = false\n", 'g8',
  'un singur punct pe operație: piesa cu mai multe elemente nu e în gaură prin al doilea')
o('F02', OR, "        if (instanta ? x.element !== undefined && x.element === el : ", "        if (instanta ? true : ", 'g8',
  'aceeași instanță nu intră în cuprinderi: gaura înaintea insulei aceleiași piese nu e un risc')
o('F03', OR, "      for (const [yi, n] of aceeasi) if (n === cate[yi])", "      for (const [yi, n] of aceeasi) if (n > 0)", 'g8',
  'operația amestecată (rama și insula) luată drept insulă: exteriorul ei nu mai e un risc')
o('F04', OE, "      if (!insule.has(c) && !exterior.has(r.piesa)) exterior.set(r.piesa, loc);", "      if (!exterior.has(r.piesa)) exterior.set(r.piesa, loc);", 'g8',
  'insula luată drept exteriorul piesei: ordinea automată arată un risc fals')
o('F05', CF, "  return cuprinse(forme, buget, laDepasire, insule);", "  return cuprinse(forme, buget, laDepasire);", 'g8',
  'insulele nu ajung la fereastră: ordinea automată arată un risc fals')
o('D02', OE, "  if (i === reala.length) return { de: 0, pana: 0, ordine: [] };\n", "", 'g8',
  'ceDifera pe o ordine identică dă bucata de la n + 1 la n')

# Fereastra (e2e): insulele și pragul ajung la rândurile ei.
o('E01', EC, "      ...(insuleOp ? { insule: insuleOp } : {}),", "      ...{},", 'e2e',
  'rândul nu primește insulele: „A mea” nemutată arată un risc fals pe insula din gaura piesei')
o('E02', DE, "...(o.insule ? { insule: o.insule } : {}), ", "", 'e2e',
  'rândul ordinii nu primește insulele: „A mea” nemutată arată un risc fals')
o('E03', DE, "adancime !== null && adancimePrinFoaie(adancime, g);", "adancime !== null && adancime >= g - 1e-9;", 'e2e',
  'gaura de 17,9996 nu e „prin” în fereastră: riscul ei nu se spune')

SETURI = {
    'g8': ['test/unit/pieseInGauri.g8.test.ts'],
    'g82': ['test/unit/pieseInGauri.g8.test.ts', 'test/unit/pieseInGauri.test.ts', 'test/unit/ordine.test.ts', 'test/unit/cuprinseFoaie.test.ts'],
    'gauri': ['test/unit/pieseInGauri.test.ts', 'test/unit/pieseInGauri.g8.test.ts'],
}
E2E = ['test/e2e/export.gaura.g8.spec.ts', 'test/e2e/export.gaura.spec.ts']
