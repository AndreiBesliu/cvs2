# Lista de otrăvuri a feliei 28.9↑g-7 (dubla recenzie a lui 28.9↑g-6: piesa pusă în gaura altei piese, întâi, pe oricâte
# niveluri; riscul ei pe „A mea”; „A mea” nemutată fără risc adus de ruptură; foile stricate, exact cele mai puține până la 8;
# conflictul spune doar ce diferă; bugetul cuprinderilor spus; foaia activă automată intră aliniată în „Toate foile”), aleasă
# de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'src/model/pieseInGauri.ts'
OT = 'src/model/ordineTaieturi.ts'
UF = 'src/model/unireFreza.ts'
OR = 'src/model/ordine.ts'
OE = 'src/ui/ordineExport.ts'
DE = 'src/ui/DialogExport.tsx'
GA = 'test/oracles/gauri.ts'

# Ordinea lucrării (programul): piesele din găuri, întâi.
# 28.9↑g-8 (02.01): S01–S05, S07 și W02, mutate pe codul de azi (nivelul pe tăietură, pragul postului, gruparea pe niveluri).
o('S01', OT, "  return grupeazaPeScula(taieturi, niveluri);\n}", "  return grupeazaPeScula(taieturiFoaie(doc, indexFoaie));\n}",
  'gauri', 'ordinea de dinainte: gaura ramei înaintea piesei din ea')
o('S02', PG, ".sort((a, b) => b.k - a.k || a.i - b.i);", ".sort((a, b) => a.k - b.k || a.i - b.i);", 'gauri',
  'cuibăririle sortate invers: piesele din găuri, la urmă')
o('S03', PG, "t.latura === 'interior' && prinFoaie(t.adancime, grosime)) gauri.push(",
  "t.latura === 'interior' && t.adancime > grosime + 1e-9) gauri.push(", 'gauri',
  'o gaură cât foaia nu mai e „prin foaie”')
o('S04', PG, "t.tip === 'profil' && t.latura === 'interior' && prinFoaie(t.adancime, grosime)) gauri.push(",
  "t.tip === 'profil' && prinFoaie(t.adancime, grosime)) gauri.push(", 'gauri',
  'și exteriorul unei piese e socotit gaură: piesa de lângă rama ei e mutată înaintea ei')
# 28.9↑g-9 (02.01): S05, S06, S08, W01 și W02, mutate pe codul de azi (cuprinderile baleiate după x, unirea judecată pe tăieturi).
o('S05', PG, "      if (g.t.idLume === t.idLume || p.y < g.cutie.minY", "      if (p.y < g.cutie.minY", 'gauri',
  'o gaură e socotită în ea însăși: nivelul ei crește cu unu, ca al piesei din ea')
o('S06', PG, "      if (g.cutie.maxX < p.x) continue;", "      if (g.cutie.minX < p.x) continue;", 'gauri', 'cutia găurii tăiată la stânga: nicio piesă găsită în ea')
o('S07', PG, "(laUrma(t) ? Number.NEGATIVE_INFINITY : n[i] ?? 0)", "(n[i] ?? 0)", 'gauri',
  'despărțirile foii mutate și ele după cuibărire')
o('S08', PG, "      if (++cost > buget) return gata(false);", "      if (++cost > buget) return gata(true);", 'gauri',
  'bugetul depășit, spus „complet”')
o('W01', UF, "      if (dupa(noua2) && !dupa(acum)) return { ok: false, motiv: 'unire-gaura' };\n", "", 'gauri',
  '„Unește cu freza lui” taie piesa din gaură după gaura ei')
o('W02', UF, "(l.ultim[it] as number) > (l.prim[ig] as number)", "(l.ultim[it] as number) < (l.prim[ig] as number)", 'gauri',
  'încălcarea socotită invers: unirea refuzată pe rama ei')

# Oracolul (poarta 15 și §8 amendat).
o('O01', GA, "    if (adancimi.some((d) => d >= grosime - TOL_GROSIME)) rez.push(", "    if (adancimi.some((d) => d > grosime + TOL_GROSIME)) rez.push(", 'gauri',
  'oracolul nu vede o gaură cât foaia')
o('O02', GA, "!taiata.has(et.idLume)) taiata.set(et.idLume, e.linia);", "!taiata.has(et.idLume)) void 0;", 'gauri',
  'poarta 15 nu ține minte gaura tăiată: martorul trece')
o('O03', GA, "  const cuprind = gauriCareCuprindO(reg, grosime);\n  if (cuprind.size === 0) return [...ord];", "  return [...ord];", 'gauri',
  '§8 neamendat: programul corect (piesa din gaură întâi) e judecat greșit pe o foaie cu o cale deschisă')

# Riscul pe „A mea” (fereastra, partea pură).
o('G01', OE, "    if (r.prin) {", "    if (false) {", 'pur', 'gaura pusă înaintea piesei din ea nu e un risc')
o('G02', OE, "      rez.push({ fel: 'gaura', a: s.loc, b: loc, alte: [] });", "      rez.push({ fel: 'gaura', a: loc, b: s.loc, alte: [] });", 'pur',
  'riscul găurii cu rândurile inversate')
o('G03', OE, "      if (g !== undefined) { inca(g, loc); continue; }\n", "", 'pur', 'un risc nou pentru fiecare rând din aceeași gaură')
o('C01', OR, "        if (ramas < 0) { laDepasire?.(); return rez; }", "        if (ramas < 0) { return rez; }", 'pur',
  'bugetul cuprinderilor se termină tăcut')

# Ordinea globală: exact cele mai puține foi stricate, componenta ruptă terminată, memoria.
o('M01', OE, "    ? foiMinime(chei.length, [...implicate].sort((x, y) => x - y), muchii) : null;", "    ? null : null;", 'pur',
  'fără căutarea exactă: regula lacomă strică mai multe foi decât trebuie')
o('M02', OE, "        activa = r.comp;", "        activa = null;", 'pur',
  'după ruptură, alt rând liber taie componenta: „A mea” nemutată aduce un risc pe care „Automată” nu-l are')
o('M03', OE, "  if (ultima?.cheie === cheie) return { ordine: [...ultima.ordine], conflicte: new Set(ultima.conflicte) };",
  "  if (ultima?.cheie === cheie) return { ordine: ultima.ordine as string[], conflicte: ultima.conflicte };", 'pur',
  'memoria dă chiar listele ei: o schimbare a celui care le primește strică următorul răspuns')
o('M04', OE, "  const cheie = `${String(limitaExacta)}\\u0002${foi.map((f) => f.join('\\u0001')).join('\\u0002')}`;",
  "  const cheie = `\\u0002${foi.map((f) => f.join('\\u0001')).join('\\u0002')}`;", 'pur',
  'memoria nu știe limita căutării exacte: regula lacomă primește răspunsul celei exacte')
o('M05', OE, "    if (celMai !== null && !maiBun(sub, celMai)) continue;\n", "", 'pur',
  'la egalitate, mulțimea minimă e ultima găsită, nu cea cu foile mai jos')
o('M06', OE, "(afara === afaraAles && permise === null && maiBun(cost, costAles))", "(afara === afaraAles && maiBun(cost, costAles))", 'pur',
  'în mulțimea minimă, ruptura aleasă după cost, nu după prima apariție: ciclurile independente se taie altfel')
o('D01', OE, "  while (j > i && reala[j] === j + 1) j--;\n", "", 'pur', 'conflictul spune toată coada foii, nu doar ce diferă')

# Fereastra (e2e).
o('E01', DE, "adancime !== null && adancimePrinFoaie(adancime, g);", "adancime !== null && adancime > g;", 'e2e',
  'o gaură cât foaia nu e marcată „prin”: riscul ei nu se spune')
o('E02', DE, "laAfisate(activaDin(pornire, date), date), foaieDeIn(date));", "laAfisate(automataFoii, date), foaieDeIn(date));", 'e2e',
  'foaia activă pe „Automată” intră în „Toate foile” cu ordinea ei singure: conflict fără nicio mutare')
o('E03', DE, ": r.fel === 'gaura' ? (r.alte ? 'export.ordine.risc.gaura.multe' : 'export.ordine.risc.gaura')",
  ": r.fel === 'gaura' ? (r.alte ? 'export.ordine.risc.exterior.multe' : 'export.ordine.risc.exterior')", 'e2e',
  'riscul găurii spus ca al unui exterior')

SETURI = {
    'gauri': ['test/unit/pieseInGauri.test.ts'],
    'gauri2': ['test/unit/pieseInGauri.test.ts', 'test/unit/poarta-cale.octeti.oracol.test.ts', 'test/unit/finisare.program.test.ts'],
    'pur': ['test/unit/ordineExport.gaura.test.ts', 'test/unit/ordineExport.minim.test.ts', 'test/unit/ordine.test.ts',
            'test/unit/ordineExport.test.ts', 'test/unit/ordineExport.ciclu.test.ts', 'test/unit/ordineExport.aliniere.test.ts',
            'test/unit/ordineExport.comune.test.ts', 'test/unit/ordineExport.foi.test.ts'],
}
E2E = ['test/e2e/export.gaura.spec.ts', 'test/e2e/export.comune.spec.ts']
