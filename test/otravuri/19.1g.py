# Lista de otrăvuri a feliei 19.1↑g (netezirea și offsetul pe strat; ADR 0325 §4), 29.11.2026, alese de autor: nucleul gaussian
# și exp-ul propriu, oglinda, umplutul golului, șirurile de celule pline, discul și √ al offsetului, conturul care crește sau
# scade, refuzurile cu calculul (`src/relief/vecinatate.ts`), trimiterea din `operatii.ts`, judecata cu grila din worker
# (`src/jobs/calculRelief.ts`) și alegerea din panou (`src/app/OperatiiRelief.tsx`). Prinse de `relief.netezire.test.ts` și, în
# aplicația construită, de `relief.netezire.spec.ts`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md),
# dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/relief/vecinatate.ts'
R = 'src/relief/operatii.ts'
C = 'src/jobs/calculRelief.ts'
P = 'src/app/OperatiiRelief.tsx'

o('G00', V, "/** De câte ori se poate netezi, cel mult. */", "/** De câte ori se poate netezi, cel mult.  */", 'unit', 'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('G01', V, "  for (let k = 0; k < 4; k++) t *= t;", "  for (let k = 0; k < 3; k++) t *= t;", 'unit', 'exp-ul ridicat la pătrat de trei ori, nu de patru')
o('G02', V, "  return Math.floor(raza / celula + 1e-9);", "  return Math.floor(raza / celula);", 'unit', 'raza în celule fără toleranța rotunjirii (1,2 / 0,4 dă 2)')
o('G03', V, "  const R = celuleRaza(raza, celula), s = raza / 3, w = new Float64Array(2 * R + 1);",
  "  const R = celuleRaza(raza, celula), s = raza / 2, w = new Float64Array(2 * R + 1);", 'unit', 'σ = r / 2, nu r / 3')
o('G04', V, "  for (let k = 0; k < w.length; k++) w[k] = w[k]! / t;\n", "", 'unit', 'ponderile neîmpărțite la sumă')
o('G05', V, "  return t < L ? t : p - 1 - t;", "  return t < L ? t : p - t;", 'unit', 'oglinda mutată cu o celulă')
o('G07', V, "            p2[baza + d * pas] = f > 0 ? 1 : 0;", "            p2[baza + d * pas] = 1;", 'unit', 'golul umplut pe toată linia, nu doar la R celule')
o('G08', V, "            if (d - R >= 0) f -= p[baza + (d - R) * pas]!;", "            if (d - R > 0) f -= p[baza + (d - R) * pas]!;", 'unit',
  'fereastra umplutului scoate prea târziu o celulă')
o('G09', V, "            while (e < L && p[baza + e * pas]) { seg[e - d] = z[baza + e * pas]!; e++; }",
  "            while (e < L) { seg[e - d] = z[baza + e * pas]!; e++; }", 'unit', '„rămâne gol”: șirul trece peste gol')
o('G10', V, "      [p, p2] = [p2, p];\n", "", 'unit', 'celulele pline nu trec de la o trecere la alta')
o('G12', V, "B = Math.ceil(a / celula) + 1,", "B = Math.ceil(a / celula) - 2,", 'unit', 'discul offsetului tăiat pe dy')
o('G13', V, "    for (let x = -m; x <= m; x++) rand[x + m] = Math.sqrt(r2 - (x * x + y * y) * celula * celula);",
  "    for (let x = -m; x <= m; x++) rand[x + m] = a;", 'unit', 'un cilindru în locul sferei')
o('G14', V, "lo = i - m < 0 ? -i : -m, hi = i + m >= nx ? nx - 1 - i : m, q0 = rq + i;\n        let b = best[p]!;\n        if (gros) {",
  "lo = -m, hi = i + m >= nx ? nx - 1 - i : m, q0 = rq + i;\n        let b = best[p]!;\n        if (gros) {", 'unit', 'discul trece pe rândul de dinainte la marginea din stânga')
o('G15', V, "            if (zq !== zq) { gol[p] = 1; break; }", "            if (zq !== zq) continue;", 'unit', 'subțierea nu micșorează conturul')
o('G17', V, "out[k] = gros ? (best[k]! > -Infinity ? best[k]! : NaN)", "out[k] = gros ? best[k]!", 'unit', 'îngroșarea pune −∞ în loc de gol')
o('G18', R, "  if (o.fel === 'offset') return offsetStrat(valori, g, o.r);", "  if (o.fel === 'offset') return offsetStrat(valori, g, -o.r);", 'unit',
  'sensul offsetului întors')
o('G19', V, "  if (n * celuleDisc(r, g.celula) <= LUCRU_MAXIM) return null;", "  return null;", 'unit', 'offsetul fără plafonul de calcul')
o('G20', V, "  if (R < 1) return `raza netezirii e mai mică decât o celulă a reliefului (${mm(g.celula)} mm)`;\n", "", 'unit',
  'o rază sub o celulă primită')
o('G21', V, "LUCRU_MAXIM / (ori * 2 * n) - 1", "LUCRU_MAXIM / (ori * n) - 1", 'unit', 'raza cea mai mare spusă e prea mare')
o('G22', V, "ori >= 1 && ori <= ORI_MAXIM", "ori >= 1 && ori <= ORI_MAXIM + 1", 'unit', '21 de treceri primite')
o('G23', C, "  const motiv = motivOperatie(c.operatie, g);", "  const motiv = motivOperatie(c.operatie);", 'unit', 'workerul nu judecă raza față de celulă')
o('G24', P, "(mod === 'aduna' || mod === 'scade' ? 'umple' : 'ramane')", "('umple')", 'e2e', 'golul implicit nu ține de modul stratului')
o('G25', P, "fel: 'netezire', raza, ori, umple: (c.gol ?? golImplicit(mod)) === 'umple' }", "fel: 'netezire', raza, ori, umple: (c.gol ?? golImplicit(mod)) === 'ramane' }", 'e2e', 'golul ales, întors')
o('G26', P, "      return { fel: 'offset', r: c.sens === 'ingroasa' ? d : -d };", "      return { fel: 'offset', r: d };", 'e2e', 'subțierea trimisă ca îngroșare')
o('G27', P, "      if (ori === null || !Number.isInteger(ori) || ori < 1 || ori > ORI_MAXIM) return { camp: t('prop.relief.op.ori'), motiv: 'prop.relief.op.ori.motiv' };\n",
  "", 'e2e', 'de câte ori 0, trimis la calcul')
o('G28', P, "    const o = alegere(c, strat.mod);", "    const o = alegere(c, undefined);", 'e2e', 'golul implicit, fără modul stratului')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.netezire.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.netezire.spec.ts']
